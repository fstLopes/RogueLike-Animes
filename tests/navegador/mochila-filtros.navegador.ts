// Os filtros do índice de itens não podem esconder os itens da mochila.
//   URL_DO_JOGO=http://localhost:4173/ tsx tests/navegador/mochila-filtros.navegador.ts
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";

const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4173/";
const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });

async function filtrarIndice(p: Page) {
  await p.click('.barra-lateral [data-acao="indice"]');
  await p.selectOption('[data-acao="filtro-obra"]', "Solo Leveling");
  await p.selectOption('[data-acao="filtro-raridade"]', "4");
  const noIndice = await p.locator(".carta-indice").count();
  assert.ok(noIndice > 0 && noIndice < 10, "o índice aplica os próprios filtros");
  await p.click('[data-acao="fechar-indice"]');
  await p.waitForSelector(".carta-torre");
}

async function ganharItem(p: Page) {
  for (let i = 0; i < 80; i++) {
    const tela = await p.evaluate(() => (globalThis as any).torre.estado.tela);
    if (tela === "recompensa") {
      await p.locator(".carta-item").first().click();
      return;
    }
    if (tela === "combate") {
      if (await p.locator(".pular-animacao").isVisible().catch(() => false)) await p.click(".pular-animacao").catch(() => {});
      else {
        if (!(await p.locator(".submenu").count())) await p.click('[data-acao="menu-combate"][data-arg="atacar"]', { timeout: 2000 }).catch(() => {});
        await p.locator('.submenu [data-acao="turno"]:not(:disabled)').first().click({ timeout: 3000 }).catch(() => {});
      }
    }
    await p.waitForTimeout(250);
  }
  throw new Error("não chegou à recompensa");
}

for (const largura of [1440, 390]) {
  const ctx = await navegador.newContext({ viewport: { width: largura, height: 900 }, reducedMotion: "reduce" });
  await ctx.addInitScript("globalThis.__name = (f) => f;");
  const p = await ctx.newPage();
  await p.goto(URL_DO_JOGO);
  await p.waitForSelector(".carta-torre");
  await filtrarIndice(p);
  await p.click('[data-acao="iniciar"][data-arg="naruto"]');
  await ganharItem(p);
  // Volta ao menu, filtra o índice de novo e continua a mesma jornada.
  await p.click("#menu");
  await filtrarIndice(p);
  await p.click('[data-acao="continuar-jornada"]');
  await p.click("#bag");
  await p.waitForSelector(".bag-grid .loot", { timeout: 4000 });
  const itens = await p.evaluate(() => (globalThis as any).torre.estado.itens.length);
  assert.equal(await p.locator(".bag-grid .loot").count(), itens, "a mochila mostra todos os itens");
  assert.equal(await p.locator('[data-acao="filtro-raridade"]').inputValue(), "todas", "a mochila não herda o filtro do índice");
  // E o índice mantém os filtros dele.
  await p.click("#bag");
  await p.click("#menu");
  await p.click('.barra-lateral [data-acao="indice"]');
  assert.equal(await p.locator('[data-acao="filtro-raridade"]').inputValue(), "4", "o índice lembra os próprios filtros");
  console.log(`ok  ${largura}px: filtros do índice não escondem os ${itens} itens da mochila`);
  await ctx.close();
}
await navegador.close();
