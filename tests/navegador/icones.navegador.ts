// Ícones ilustrados no navegador, em 1440 px e 390 px:
// recompensa → aba certa da mochila → ficha → equipar → perfil com a mesma arte;
// retratos das quatro torres (chefe e inimigo comum que reaparece) e da clássica;
// nenhuma imagem quebrada e o nome do inimigo sem cobrir o retrato.
//   URL_DO_JOGO=http://localhost:4173/ npm run test:icones
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
import { catalogo } from "../../src/dados/catalogo.ts";
import { iconeIlustradoDoItem, retratoDoAndar } from "../../src/dados/icones-ilustrados.ts";
import type { IdDaTorre } from "../../src/dominio/tipos.ts";
import { aleatorioComSemente } from "../../src/motor/aleatorio.ts";
import { aplicarComando, estadoInicial } from "../../src/motor/jornada.ts";

const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4173/";

const quebradas = (p: Page) =>
  p.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.getAttribute("src")));

async function caminhoDoItem(p: Page, largura: number) {
  await p.goto(URL_DO_JOGO);
  await p.getByRole("button", { name: "Torre de One Piece: iniciar jornada" }).click();
  await p.evaluate(() => ((globalThis as any).torre.estado.batalha.pvInimigo = 1));
  await p.locator('[data-acao="menu-combate"][data-arg="atacar"]').click();
  await p.locator('[data-acao="turno"][data-arg="soco"]').click();
  await p.getByRole("heading", { name: "Vitória" }).waitFor();
  // Escolhe a primeira recompensa com arte ilustrada.
  const ofertas = await p.locator('[data-acao="pegar"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-arg")!));
  const chave =
    ofertas.find((c) => iconeIlustradoDoItem(c) && catalogo[c]!.slot !== "consumivel") ?? ofertas.find((c) => iconeIlustradoDoItem(c)) ?? ofertas[0]!;
  const arte = iconeIlustradoDoItem(chave);
  if (arte) assert.equal(await p.locator(`[data-acao="pegar"][data-arg="${chave}"] img`).getAttribute("src"), arte);
  await p.locator(`[data-acao="pegar"][data-arg="${chave}"]`).click();

  await p.getByRole("button", { name: "Mochila" }).click();
  const slot = catalogo[chave]!.slot;
  await p.locator(`[data-acao="aba-mochila"][data-arg="${slot}"]`).click();
  const cartao = p.locator(".loot", { hasText: catalogo[chave]!.nome });
  if (arte) assert.equal(await cartao.locator("img").getAttribute("src"), arte, "arte na mochila");
  await cartao.locator('[data-acao="inspecionar"]').click();
  if (arte) assert.equal(await p.locator(".sheet-top img").getAttribute("src"), arte, "arte na ficha");
  if (slot !== "consumivel") {
    const equipar = p.locator('[data-acao="equipar"]', { hasText: /^Equipar/ }).first();
    if (await equipar.count()) await equipar.click();
    await p.getByRole("button", { name: /Perfil/ }).click();
    const peca = p.locator(".peca", { hasText: catalogo[chave]!.nome });
    assert.ok(await peca.count(), "item equipado aparece no perfil");
    if (arte) assert.equal(await peca.locator("img").getAttribute("src"), arte, "mesma arte no perfil");
  }
  assert.deepEqual(await quebradas(p), []);
  console.log(`ok  ${largura}px: ${catalogo[chave]!.nome} (${slot}) da recompensa à mochila, ficha e perfil`);
}

async function retratos(p: Page, largura: number) {
  const casos: [IdDaTorre, number][] = [
    ["one-piece", 3], ["one-piece", 8], ["one-piece", 20],
    ["naruto", 4], ["naruto", 9], ["naruto", 50],
    ["demon-slayer", 12], ["demon-slayer", 17], ["demon-slayer", 45],
    ["dragon-ball", 14], ["dragon-ball", 19], ["dragon-ball", 30],
    ["classica", 20],
  ];
  for (const [torre, andar] of casos) {
    const e = estadoInicial(torre);
    aplicarComando(e, { tipo: "iniciar", torre }, aleatorioComSemente(1), []);
    e.andar = andar - 1;
    e.tela = "rota";
    e.batalha = null;
    aplicarComando(e, { tipo: "rota", destino: andar % 5 === 0 ? "chefe" : "combate" }, aleatorioComSemente(2), []);
    await p.evaluate((est) => {
      const t = (globalThis as any).torre;
      t.estado = est;
      Object.assign(t.ui, { noMenu: false, mochila: false, perfil: false, conta: false, inspecionado: null });
      t.desenhar();
    }, e);
    const img = p.locator(".retrato-inimigo");
    await img.evaluate((i: HTMLImageElement) => (i.complete ? null : new Promise((r) => (i.onload = r))));
    assert.equal(await img.getAttribute("src"), retratoDoAndar(torre, andar));
    assert.ok(await img.evaluate((i: HTMLImageElement) => i.naturalWidth > 0), `${torre} ${andar}: retrato carregado`);
    const sobrepoe = await p.evaluate(() => {
      const a = document.querySelector(".arena h2")!.getBoundingClientRect();
      const b = document.querySelector(".enemy-symbol")!.getBoundingClientRect();
      return !(a.right <= b.left || a.bottom <= b.top || a.top >= b.bottom);
    });
    assert.ok(!sobrepoe, `${torre} ${andar}: nome sobre o retrato`);
  }
  // Ícones nas ações do combate.
  const e = estadoInicial("naruto");
  aplicarComando(e, { tipo: "iniciar", torre: "naruto" }, aleatorioComSemente(1), []);
  await p.evaluate((est) => {
    const t = (globalThis as any).torre;
    t.estado = est;
    t.desenhar();
  }, e);
  assert.deepEqual(await quebradas(p), []);
  console.log(`ok  ${largura}px: retratos das quatro torres e da clássica, chefes e inimigos que reaparecem`);
}

const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
for (const largura of [1440, 390]) {
  const ctx = await navegador.newContext({ viewport: { width: largura, height: largura < 500 ? 844 : 900 } });
  await ctx.addInitScript(() => localStorage.setItem("torre-do-eclipse:preferencias", JSON.stringify({ animacoes: "desligadas" })));
  const p = await ctx.newPage();
  const erros: string[] = [];
  p.on("pageerror", (e) => erros.push(e.message));
  await caminhoDoItem(p, largura);
  await retratos(p, largura);
  assert.deepEqual(erros, []);
  await ctx.close();
}
await navegador.close();
