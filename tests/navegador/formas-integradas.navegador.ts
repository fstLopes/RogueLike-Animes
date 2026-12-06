// Transformações integradas ao corpo do herói (Playwright + Chromium).
//
// 1. Em todas as formas, cada traço visível está dentro do grupo da parte do corpo
//    onde nasce, encosta nessa parte e mantém a mesma posição relativa a ela quando o
//    herói avança, esquiva, golpeia e recua de dano (nada desliza nem fica para trás).
// 2. Em turnos reais (ativação, golpe, dano recebido e fim da forma), quadro a quadro,
//    os traços não somem, não piscam e acompanham a parte do corpo. Inclui uma
//    combinação de duas formas ativas ao mesmo tempo.
//
//   npx vite --port 4173   (num terminal)
//   CHROME_PATH=/caminho/do/chromium npm run test:formas-integradas
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { catalogo } from "../../src/dados/catalogo.ts";
import type { EstadoDaPartida } from "../../src/dominio/tipos.ts";
import { combinarFormas, visualDaForma } from "../../src/interface/visual-das-formas.ts";
import { acoesDisponiveis } from "../../src/motor/combate.ts";
import { atributos } from "../../src/motor/consultas.ts";
import { cenario, idDoItem, type ItemDoCenario } from "../ajudantes/cenario.ts";

const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4173/";
const CAPTURAS = fileURLToPath(new URL("./capturas/formas-integradas/", import.meta.url));
mkdirSync(CAPTURAS, { recursive: true });

/** Grupo do esqueleto que contém cada traço e a parte do corpo em que ele encosta. */
const PRESO_A: Record<string, { grupo: string; parte: string }> = {
  "cabelo-dourado": { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  "cabelo-erguido": { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  "cabelo-nuvem": { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  orelhas: { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  chifre: { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  sabio: { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  sobrancelhas: { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  bigodes: { grupo: "h-cabeca-g", parte: ".h-cabeca" },
  marcas: { grupo: "h-tronco-g", parte: ".h-tronco" },
  manchas: { grupo: "h-tronco-g", parte: ".h-tronco" },
  "punho-gigante": { grupo: "h-braco-g", parte: ".h-braco" },
  garras: { grupo: "h-braco-g", parte: ".h-braco" },
  asa: { grupo: "h-costas", parte: ".h-tronco" },
  kagune: { grupo: "h-costas", parte: ".h-tronco" },
  caudas: { grupo: "h-costas", parte: ".h-tronco" },
  chamas: { grupo: "h-corpo", parte: ".h-tronco" },
  serra: { grupo: "h-corpo", parte: ".h-tronco" },
  vapor: { grupo: "h-entorno", parte: ".h-tronco" },
  "vapor-ombros": { grupo: "h-entorno", parte: ".h-tronco" },
  faiscas: { grupo: "h-entorno", parte: ".h-tronco" },
  nuvens: { grupo: "h-entorno", parte: ".h-tronco" },
  espiral: { grupo: "h-entorno-tras", parte: ".h-tronco" },
  tambores: { grupo: "h-entorno-tras", parte: ".h-tronco" },
};

function todasAsFormas(): { id: string; chave: string; exige?: string }[] {
  const lista: { id: string; chave: string; exige?: string }[] = [];
  for (const item of Object.values(catalogo)) {
    for (const f of item.efeitos.formas ?? []) lista.push({ id: f.id, chave: item.chave, exige: item.efeitos.exige });
  }
  return lista;
}

async function carregar(p: Page, estado: EstadoDaPartida): Promise<void> {
  await p.evaluate((e) => {
    const t = (globalThis as any).torre;
    t.estado = e;
    t.ui.mochila = t.ui.perfil = t.ui.conta = t.ui.noMenu = false;
    t.ui.menuDeCombate = "principal";
    t.desenhar();
  }, estado);
}

/**
 * Parte 1, dentro do navegador: estrutura e posição relativa de cada traço visível,
 * parado e no meio de um avanço, de uma esquiva, de um golpe e de um recuo de dano.
 */
async function conferirEsqueleto(p: Page, presoA: typeof PRESO_A): Promise<string[]> {
  return p.evaluate(async (presoA) => {
    const falhas: string[] = [];
    const h = document.querySelector<HTMLElement>("[data-heroi]")!;
    const camadas = (h.dataset.camadas ?? "").split(" ").filter(Boolean);
    const congelar = () => {
      for (const a of document.getAnimations()) {
        if ("transitionProperty" in a) a.finish();
        else a.pause();
      }
    };
    const relativo = (el: SVGGraphicsElement, parte: SVGGraphicsElement) => {
      const a = parte.getScreenCTM()!.inverse().multiply(el.getScreenCTM()!);
      return [a.a, a.b, a.c, a.d, a.e, a.f];
    };
    congelar();
    const pegar = () =>
      camadas.flatMap((camada) =>
        [...h.querySelectorAll<SVGGraphicsElement>(".acc-" + camada)].map((el) => ({
          camada,
          el,
          // A parte de referência é a do grupo onde o traço está (cabeça, braço ou tronco).
          parte: h.querySelector<SVGGraphicsElement>(
            el.closest(".h-cabeca-g") ? ".h-cabeca" : el.closest(".h-braco-g") ? ".h-braco" : el.closest(".h-tronco-g") ? ".h-tronco" : presoA[camada]!.parte,
          )!,
        })),
      );
    const tracos = pegar();
    const antes = tracos.map((t) => relativo(t.el, t.parte));
    for (const { camada, el, parte } of tracos) {
      const regra = presoA[camada];
      if (!regra) {
        falhas.push(`${camada}: sem regra de fixação`);
        continue;
      }
      if (!el.closest("." + regra.grupo)) falhas.push(`${camada}: fora do grupo ${regra.grupo}`);
      if (!el.closest(".h-pose")) falhas.push(`${camada}: fora do corpo (h-pose)`);
      if (getComputedStyle(el).display === "none") falhas.push(`${camada}: ligado mas invisível`);
      // Encosta na parte do corpo: as caixas se tocam (com 8 px de folga para vapor e faíscas).
      const r = el.getBoundingClientRect();
      const q = parte.getBoundingClientRect();
      const folga = 8;
      const toca = r.left <= q.right + folga && r.right >= q.left - folga && r.top <= q.bottom + folga && r.bottom >= q.top - folga;
      if (r.width === 0 && r.height === 0) falhas.push(`${camada}: sem tamanho`);
      else if (!toca) falhas.push(`${camada}: solto do corpo`);
    }
    // Movimentos do herói (mesmos tipos dos golpes, esquivas e reações de dano).
    const movimentos: [string, Keyframe[], string][] = [
      ["avanço", [{ transform: "translate(0,0)" }, { transform: "translate(180px,-30px) rotate(-4deg)" }], ""],
      ["esquiva", [{ transform: "translate(0,0)", opacity: 1 }, { transform: "translate(-26px,-10px)", opacity: 0.4 }], ""],
      ["golpe", [{ transform: "translate(0,0)" }, { transform: "translate(60px,4px) scale(1.04)" }], "em-acao"],
      ["dano", [{ transform: "translate(0,0)" }, { transform: "translate(-9px,2px) rotate(-5deg)" }], "atingido"],
    ];
    for (const [nome, quadros, classe] of movimentos) {
      if (classe) h.classList.add(classe);
      const anim = h.animate(quadros, { duration: 1000, fill: "both" });
      anim.pause();
      anim.currentTime = 1000;
      congelar();
      tracos.forEach((t, i) => {
        const depois = relativo(t.el, t.parte);
        const desvio = Math.max(...depois.map((v, k) => Math.abs(v - antes[i]![k]!)));
        // A pose muda junto com a parte (cabeça, braço): a posição relativa só pode
        // mudar para traços cuja parte de referência está em outro grupo que gira.
        const mesmoGrupo = t.el.closest(".h-cabeca-g, .h-braco-g, .h-tronco-g") === t.parte.closest(".h-cabeca-g, .h-braco-g, .h-tronco-g");
        if (mesmoGrupo && desvio > 0.01) falhas.push(`${t.camada}: deslizou ${desvio.toFixed(2)} no ${nome}`);
      });
      anim.cancel();
      if (classe) h.classList.remove(classe);
      congelar();
    }
    return falhas;
  }, presoA);
}

/** Liga a amostragem quadro a quadro dentro da página. */
async function iniciarAmostras(p: Page): Promise<void> {
  await p.evaluate(() => {
    const w = globalThis as any;
    w.__amostras = [];
    w.__amostrando = true;
    const doScript = (a: Animation) => !("animationName" in a) && !("transitionProperty" in a) && a.playState === "running";
    const amostrar = () => {
      const h = document.querySelector<HTMLElement>("[data-heroi]");
      if (h) {
        const camadas = (h.dataset.camadas ?? "").split(" ").filter(Boolean);
        const tronco = h.querySelector(".h-tronco")!.getBoundingClientRect();
        const cabeca = h.querySelector(".h-cabeca")!.getBoundingClientRect();
        const braco = h.querySelector(".h-braco")!.getBoundingClientRect();
        const heroi = h.getBoundingClientRect();
        const tracos: Record<string, { dx: number; dy: number; visivel: boolean; animando: boolean }> = {};
        for (const camada of camadas) {
          const el = h.querySelector<SVGGraphicsElement>(".acc-" + camada);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          const base = el.closest(".h-cabeca-g") ? cabeca : el.closest(".h-braco-g") ? braco : tronco;
          const estilo = getComputedStyle(el);
          tracos[camada] = {
            dx: r.left + r.width / 2 - (base.left + base.width / 2),
            dy: r.top + r.height / 2 - (base.top + base.height / 2),
            visivel: estilo.display !== "none" && r.width > 0,
            animando: el.getAnimations().some(doScript),
          };
        }
        w.__amostras.push({
          t: performance.now(),
          forma: h.dataset.forma ?? "",
          camadas: camadas.join(" "),
          atingido: h.classList.contains("atingido"),
          emAcao: h.classList.contains("em-acao"),
          x: heroi.left,
          tracos,
        });
      }
      if (w.__amostrando) requestAnimationFrame(amostrar);
    };
    requestAnimationFrame(amostrar);
  });
}

interface Amostra {
  t: number;
  forma: string;
  camadas: string;
  atingido: boolean;
  emAcao: boolean;
  x: number;
  tracos: Record<string, { dx: number; dy: number; visivel: boolean; animando: boolean }>;
}

async function pararAmostras(p: Page): Promise<Amostra[]> {
  return p.evaluate(() => {
    const w = globalThis as any;
    w.__amostrando = false;
    return w.__amostras as Amostra[];
  });
}

async function turno(p: Page, acaoId: string, captura?: [number, string]): Promise<void> {
  await p.evaluate((id) => {
    const w = globalThis as any;
    w.__fim = false;
    w.torre.comandar({ tipo: "turno", acaoId: id }).then(() => (w.__fim = true));
  }, acaoId);
  if (captura) {
    await p.waitForTimeout(captura[0]);
    await p.locator(".arena").screenshot({ path: CAPTURAS + captura[1] });
  }
  await p.waitForFunction(() => (globalThis as any).__fim === true, null, { timeout: 20_000 });
}

/** Quanto cada traço oscilou em relação à parte do corpo enquanto o herói se movia. */
function oscilacao(amostras: Amostra[], camadasEsperadas: string): { maior: number; camada: string; quadros: number; deslocamento: number } {
  let maior = 0;
  let camada = "";
  const vistos = amostras.filter((a) => a.camadas === camadasEsperadas);
  const xs = vistos.map((a) => a.x);
  for (const nome of camadasEsperadas.split(" ")) {
    // O vapor sobe e se desfaz de propósito: não é preso a um ponto.
    if (!nome || nome === "vapor") continue;
    const pontos = vistos.map((a) => a.tracos[nome]).filter((t) => t && !t.animando);
    if (pontos.length < 2) continue;
    const dx = Math.max(...pontos.map((t) => t!.dx)) - Math.min(...pontos.map((t) => t!.dx));
    const dy = Math.max(...pontos.map((t) => t!.dy)) - Math.min(...pontos.map((t) => t!.dy));
    if (Math.max(dx, dy) > maior) {
      maior = Math.max(dx, dy);
      camada = nome;
    }
  }
  return { maior, camada, quadros: vistos.length, deslocamento: xs.length ? Math.max(...xs) - Math.min(...xs) : 0 };
}

async function principal(): Promise<void> {
  const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
  const contexto = await nav.newContext({ viewport: { width: 1180, height: 820 } });
  await contexto.addInitScript("globalThis.__name = (f) => f;");
  await contexto.addInitScript(() => localStorage.setItem("torre-do-eclipse:preferencias", JSON.stringify({ animacoes: "completas" })));
  const p = await contexto.newPage();
  const erros: string[] = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(URL_DO_JOGO);
  await p.waitForFunction(() => !!(globalThis as any).torre);

  // ---- 1. Todas as formas: esqueleto e posição relativa durante movimentos ----
  const formas = todasAsFormas();
  const falhas: string[] = [];
  for (const f of formas) {
    assert.ok(visualDaForma(f.id), "sem visual: " + f.id);
    const e = cenario({ andar: 3, nivel: 30, itens: [] });
    e.batalha!.formas = [{ id: f.id, nome: f.id, atk: 1, def: 0, turnos: 3, itemId: 900 }];
    await carregar(p, e);
    assert.equal(await p.getAttribute("[data-heroi]", "data-forma"), f.id);
    for (const falha of await conferirEsqueleto(p, PRESO_A)) falhas.push(`${f.id} → ${falha}`);
  }
  assert.deepEqual(falhas, []);
  console.log(`ok  ${formas.length} formas: cada traço preso à sua parte do corpo e sem deslizar em avanço, esquiva, golpe e dano`);

  // Combinações: cada par de formas do catálogo forma um corpo só, sem traços soltos.
  const pares: [string, string][] = [
    ["forma:manto-da-kurama", "forma:super-saiyajin"],
    ["forma:super-saiyajin", "forma:manto-da-kurama"],
    ["forma:gear-5", "forma:leopardo-hibrido"],
    ["forma:black-asta", "forma:kagune-rinkaku"],
    ["forma:tita-colossal", "forma:kaioken-x20"],
    ["forma:modo-sabio", "forma:amaru"],
  ];
  for (const [a, b] of pares) {
    const e = cenario({ andar: 3, nivel: 30, itens: [] });
    e.batalha!.formas = [a, b].map((id, i) => ({ id, nome: id, atk: 1, def: 0, turnos: 3, itemId: 900 + i }));
    await carregar(p, e);
    const comb = combinarFormas([a, b])!;
    assert.equal(await p.getAttribute("[data-heroi]", "data-forma"), b, "a mais recente define a silhueta");
    assert.equal(await p.getAttribute("[data-heroi]", "data-segunda-forma"), a);
    assert.equal(await p.getAttribute("[data-heroi]", "data-camadas"), comb.camadas.join(" "));
    const f2 = await conferirEsqueleto(p, PRESO_A);
    assert.deepEqual(f2, [], `${a} + ${b}`);
    await p.locator("[data-heroi]").screenshot({ path: CAPTURAS + `combinada-${a.slice(6)}+${b.slice(6)}.png` });
  }
  console.log(`ok  ${pares.length} combinações de duas formas no mesmo corpo`);

  // ---- 2. Turnos reais, quadro a quadro ----
  const casos: { rotulo: string; itens: ItemDoCenario[]; formas: string[] }[] = [
    { rotulo: "manto-da-kurama", itens: [{ chave: "kurama", xp: 15 }], formas: ["forma:manto-da-kurama"] },
    { rotulo: "super-saiyajin", itens: [{ chave: "ki", xp: 15 }, { chave: "super", xp: 15 }], formas: ["forma:super-saiyajin"] },
    { rotulo: "gear-5", itens: [{ chave: "gum", xp: 15 }], formas: ["forma:gear-5"] },
    { rotulo: "gear-4", itens: [{ chave: "gum", xp: 15 }], formas: ["forma:gear-4"] },
    { rotulo: "amaru", itens: [{ chave: "goro", xp: 15 }], formas: ["forma:amaru"] },
    { rotulo: "leopardo", itens: [{ chave: "leopard", xp: 15 }], formas: ["forma:leopardo-hibrido"] },
    { rotulo: "black-asta", itens: [{ chave: "grimoire", xp: 15 }], formas: ["forma:black-asta"] },
    {
      rotulo: "kurama+super-saiyajin",
      itens: [{ chave: "kurama", xp: 15 }, { chave: "ki", xp: 15 }, { chave: "super", xp: 15 }],
      formas: ["forma:manto-da-kurama", "forma:super-saiyajin"],
    },
  ];
  for (const caso of casos) {
    const e = cenario({ andar: 3, nivel: 30, itens: caso.itens });
    e.batalha!.energia = atributos(e).energia;
    e.batalha!.pv = 9999;
    e.batalha!.pvInimigo = 99999;
    await carregar(p, e);
    await iniciarAmostras(p);
    // Ativação (uma forma por turno).
    for (const id of caso.formas) {
      const estado = await p.evaluate(() => (globalThis as any).torre.estado);
      estado.batalha.energia = 999;
      const acao = acoesDisponiveis(estado).find((a) => a.animacaoId === id);
      assert.ok(acao && !acao.desativada, `${caso.rotulo}: ${id} indisponível`);
      await p.evaluate(() => { const b = (globalThis as any).torre.estado.batalha; b.energia = 999; });
      await turno(p, acao.id);
      // A forma dura enquanto o teste precisa.
      await p.evaluate(() => { for (const f of (globalThis as any).torre.estado.batalha.formas) f.turnos = 9; (globalThis as any).torre.desenhar(); });
    }
    const esperadas = combinarFormas(caso.formas)!.camadas.join(" ");
    assert.equal(await p.getAttribute("[data-heroi]", "data-camadas"), esperadas, caso.rotulo + ": camadas depois de ativar");
    const ativacao = await pararAmostras(p);
    assert.ok(ativacao.some((a) => a.camadas === esperadas), caso.rotulo + ": a forma não apareceu na ativação");

    // Golpe e dano recebido: três turnos com golpes e um defendendo.
    await iniciarAmostras(p);
    const soco = acoesDisponiveis(await p.evaluate(() => (globalThis as any).torre.estado)).find((a) => a.animacaoId === "basico:soco")!;
    await turno(p, soco.id, [480, `${caso.rotulo}-golpe.png`]);
    await turno(p, soco.id);
    await turno(p, "defender");
    const combate = await pararAmostras(p);
    const durante = combate.filter((a) => a.forma);
    assert.ok(durante.length > 20, caso.rotulo + ": poucas amostras");
    assert.ok(durante.every((a) => a.camadas === esperadas), caso.rotulo + ": traços mudaram no meio do combate (piscou)");
    for (const a of durante) for (const [nome, t] of Object.entries(a.tracos)) assert.ok(t.visivel, `${caso.rotulo}: ${nome} sumiu num quadro`);
    assert.ok(durante.some((a) => a.emAcao), caso.rotulo + ": o golpe não esticou o braço");
    const osc = oscilacao(durante, esperadas);
    assert.ok(osc.deslocamento > 40, `${caso.rotulo}: o herói quase não se moveu (${osc.deslocamento.toFixed(0)} px)`);
    assert.ok(osc.maior < 16, `${caso.rotulo}: ${osc.camada} oscilou ${osc.maior.toFixed(1)} px em relação ao corpo`);
    const atingido = durante.some((a) => a.atingido);

    // Fim da forma: as formas acabam no próximo turno.
    await p.evaluate(() => { for (const f of (globalThis as any).torre.estado.batalha.formas) f.turnos = 1; });
    await iniciarAmostras(p);
    await turno(p, "defender");
    const fim = await pararAmostras(p);
    assert.equal(await p.getAttribute("[data-heroi]", "data-forma"), "", caso.rotulo + ": a forma não terminou");
    assert.equal(await p.getAttribute("[data-heroi]", "data-camadas"), null);
    assert.ok(fim.some((a) => a.camadas === esperadas) && fim.at(-1)!.camadas === "", caso.rotulo + ": saída sem transição");
    console.log(
      `ok  ${caso.rotulo}: ativação, golpe (${osc.quadros} quadros, herói deslocou ${osc.deslocamento.toFixed(0)} px, traço mais solto oscilou ${osc.maior.toFixed(1)} px)${atingido ? ", dano recebido" : ""} e fim da forma`,
    );
  }
  assert.deepEqual(erros, []);
  console.log("ok  sem erros de JavaScript");
  await nav.close();
}

await principal();
