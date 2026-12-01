// Capturas da direção de arte "Eclipse Astral": título, combate, rota, recompensa
// lendária/mítica, mochila e ficha, em desktop e celular. Também checa rolagem horizontal.
//   URL_DO_JOGO=http://localhost:4176/ tsx tests/navegador/capturar-astral.ts <pasta> [larguras]
import { mkdirSync } from "node:fs";
import { chromium, type Page } from "playwright";
import { catalogo } from "../../src/dados/catalogo.ts";
import type { EstadoDaPartida, IdDaTorre } from "../../src/dominio/tipos.ts";
import { aleatorioComSemente } from "../../src/motor/aleatorio.ts";
import { adicionarItem } from "../../src/motor/inventario.ts";
import { aplicarComando, estadoInicial } from "../../src/motor/jornada.ts";
import { proximoComando } from "../ajudantes/jogador.ts";

const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4176/";
const pasta = process.argv[2] ?? "/tmp/astral";
const larguras = (process.argv[3] ?? "1440,390").split(",").map(Number);
mkdirSync(pasta, { recursive: true });

function jogarAte(torre: IdDaTorre, alvo: (e: EstadoDaPartida) => boolean): EstadoDaPartida {
  for (let semente = 1; semente < 60; semente++) {
    const achado = tentar(torre, alvo, semente);
    if (achado) return achado;
  }
  throw new Error("cenário não encontrado: " + torre);
}

function tentar(torre: IdDaTorre, alvo: (e: EstadoDaPartida) => boolean, semente: number): EstadoDaPartida | null {
  const rng = aleatorioComSemente(semente);
  const decisao = aleatorioComSemente(semente * 7 + 3);
  const e = estadoInicial();
  aplicarComando(e, { tipo: "iniciar", torre }, rng, []);
  for (let i = 0; i < 4000; i++) {
    if (alvo(e)) return structuredClone(e);
    const c = proximoComando(e, decisao);
    if (c.tipo === "iniciar" || e.tela === "derrota") break;
    aplicarComando(e, c, rng, []);
  }
  return null;
}

const combate = jogarAte("one-piece", (e) => e.tela === "combate" && e.andar >= 4 && (e.batalha?.turno ?? 0) >= 2);
const combateDs = jogarAte("demon-slayer", (e) => e.tela === "combate" && e.andar >= 3 && (e.batalha?.turno ?? 0) >= 2);
const rota = jogarAte("naruto", (e) => e.tela === "rota" && e.andar >= 3);
const recompensa = jogarAte("dragon-ball", (e) => e.tela === "recompensa" && (e.sala.itens?.length ?? 0) >= 3);
const lendarias = Object.entries(catalogo).filter(([, i]) => i.raridade >= 3);
recompensa.sala.itens = [lendarias.find(([, i]) => i.raridade === 4)?.[0] ?? "", lendarias[0]?.[0] ?? "", recompensa.sala.itens?.[0] ?? ""];
const mochila = structuredClone(combate);
mochila.tela = "rota";
mochila.batalha = null;
for (const chave of ["gum", "shadow", "ration", "senzu", lendarias[1]?.[0] ?? "gum", lendarias.find(([, i]) => i.raridade === 4)?.[0] ?? "gum"]) adicionarItem(mochila, chave);
// Um segundo item para um espaço já ocupado, para a ficha mostrar a comparação.
const ocupado = mochila.itens.find((i) => i.slot !== "consumivel" && i.slot !== "poder" && i.slot !== "passiva" && (mochila.equipados[i.slot] ?? []).includes(i.id));
const rival = ocupado && Object.entries(catalogo).find(([k, d]) => d.slot === ocupado.slot && k !== ocupado.chave && d.raridade >= 2)?.[0];
if (rival) adicionarItem(mochila, rival);
const naoEquipado = rival ? mochila.itens.find((i) => i.chave === rival) : mochila.itens.find((i) => i.slot !== "consumivel" && !(mochila.equipados[i.slot] ?? []).includes(i.id) && (mochila.equipados[i.slot] ?? []).length);
const qualquer = mochila.itens.find((i) => i.slot !== "consumivel");

const telas: [string, EstadoDaPartida | null, Record<string, unknown>][] = [
  ["titulo", null, { noMenu: true }],
  ["combate-op", combate, {}],
  ["combate-ds", combateDs, {}],
  ["combate-forma", combate, { menuDeCombate: "forma" }],
  ["combate-atacar", combate, { menuDeCombate: "atacar" }],
  ["rota", rota, {}],
  ["recompensa", recompensa, {}],
  ["mochila", mochila, { mochila: true }],
  ["ficha", mochila, { mochila: true, inspecionado: (naoEquipado ?? qualquer)?.id }],
];

async function mostrar(p: Page, estado: EstadoDaPartida | null, ui: Record<string, unknown>) {
  await p.evaluate(
    ([e, u]) => {
      const app = (globalThis as any).torre;
      if (e) app.estado = e;
      Object.assign(app.ui, { mochila: false, perfil: false, conta: false, inspecionado: null, noMenu: false, indice: false, menuDeCombate: "principal" }, u);
      app.desenhar();
    },
    [estado, ui] as const,
  );
  await p.waitForTimeout(400);
}

const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
const problemas: string[] = [];
for (const largura of larguras) {
  const ctx = await navegador.newContext({ viewport: { width: largura, height: largura < 500 ? 844 : 900 }, reducedMotion: "reduce" });
  await ctx.addInitScript("globalThis.__name = (f) => f;");
  const p = await ctx.newPage();
  const falhas: string[] = [];
  p.on("requestfailed", (r) => falhas.push(r.url()));
  p.on("pageerror", (e) => problemas.push(`${largura}: erro ${e.message}`));
  await p.goto(URL_DO_JOGO);
  await p.waitForFunction(() => !!(globalThis as any).torre);
  for (const [nome, estado, ui] of telas) {
    await mostrar(p, estado, ui);
    await p.screenshot({ path: `${pasta}/${nome}-${largura}.png`, fullPage: true });
    const r = await p.evaluate(() => ({
      rolagem: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      imagensQuebradas: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("loading") !== "lazy").map((i) => i.src),
      fontes: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family),
    }));
    if (r.rolagem) problemas.push(`${nome}-${largura}: rolagem horizontal`);
    if (r.imagensQuebradas.length) problemas.push(`${nome}-${largura}: imagens quebradas ${r.imagensQuebradas.join(", ")}`);
    if (nome === "titulo") console.log(largura, "fontes carregadas:", [...new Set(r.fontes)].join(", "));
  }
  if (falhas.length) problemas.push(`${largura}: requisições falharam ${falhas.join(", ")}`);
  await ctx.close();
}
await navegador.close();
console.log(problemas.length ? problemas.join("\n") : "sem problemas");
