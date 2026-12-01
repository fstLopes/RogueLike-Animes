// Captura os quadros de mangá (crítico, transformação, K.O.) e a revelação em etapas.
import { chromium } from "playwright";
const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4176/";
const pasta = process.argv[2] ?? "/tmp/astral";
const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
const ctx = await navegador.newContext({ viewport: { width: 1100, height: 900 } });
await ctx.addInitScript(() => localStorage.setItem("torre-do-eclipse:preferencias", JSON.stringify({ animacoes: "completas" })));
const p = await ctx.newPage();
const erros: string[] = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.goto(URL_DO_JOGO);
await p.waitForFunction(() => !!(globalThis as any).torre);
await p.click('[data-acao="iniciar"][data-arg="one-piece"]');
await p.waitForSelector("[data-arena]");
// K.O.: deixa o inimigo com 1 PV e ataca.
await p.evaluate(() => {
  const app = (globalThis as any).torre;
  app.estado.batalha.pvInimigo = 1;
  app.desenhar();
});
await p.click('[data-acao="menu-combate"][data-arg="atacar"]');
await p.locator('.submenu [data-acao="turno"]:not(:disabled)').first().click();
const painel = p.locator(".fx-painel");
await painel.waitFor({ state: "attached", timeout: 5000 });
for (let i = 0; i < 6; i++) {
  const op = await painel.evaluate((el) => getComputedStyle(el).opacity).catch(() => "removido");
  await p.screenshot({ path: `${pasta}/painel-ko-${i}.png`, clip: { x: 0, y: 80, width: 800, height: 520 }, animations: "allow" });
  console.log(i, op);
  await p.waitForTimeout(90);
}
// Revelação em etapas na tela de recompensa
await p.waitForSelector(".carta-item", { timeout: 15000 });
await p.evaluate(() => {
  const app = (globalThis as any).torre;
  app.estado.andar += 1; // andar novo: a revelação toca de novo
  app.estado.sala.itens = ["shadow", "nt_kubikiribocho", app.estado.sala.itens[0]];
  app.desenhar();
});
const revelando = await p.locator(".revelando").count();
await p.waitForTimeout(350);
await p.screenshot({ path: `${pasta}/revelacao-0.png`, clip: { x: 0, y: 300, width: 800, height: 520 } });
await p.waitForTimeout(450);
await p.screenshot({ path: `${pasta}/revelacao-1.png`, clip: { x: 0, y: 300, width: 800, height: 520 } });
await p.click(".pular-revelacao");
const depois = await p.evaluate(() => ({ revelando: document.querySelectorAll(".revelando").length, revelados: document.querySelectorAll(".revelado").length, botao: !!document.querySelector(".pular-revelacao") }));
console.log("revelação: em etapas", revelando, "depois de pular", depois);
if (!revelando || depois.revelando || depois.botao) throw new Error("revelação/pular falhou");
// Escolher a carta funciona logo depois
await p.locator(".carta-item").first().click();
console.log("paineis ok", erros.length ? erros : "");
await navegador.close();
