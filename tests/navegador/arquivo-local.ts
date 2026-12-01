// Uso: tsx tests/navegador/arquivo-local.ts "/caminho/Torre do Eclipse.html"
// Abre o HTML extraído por file:// e verifica marca, fontes, ícones e retratos.
import { chromium } from "playwright";
const caminho = process.argv[2]!;
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox"] });
for (const largura of [1440, 390]) {
  const ctx = await b.newContext({ viewport: { width: largura, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.addInitScript("globalThis.__name = (f) => f;");
  const erros: string[] = [];
  p.on("pageerror", (e) => erros.push(e.message));
  p.on("requestfailed", (r) => erros.push("falhou " + r.url()));
  await p.goto("file://" + caminho);
  await p.waitForSelector(".carta-torre");
  await p.evaluate(() => document.fonts.ready);
  const t = await p.evaluate(() => ({
    fontes: [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family + " " + f.weight),
    imagens: [...document.images].map((i) => [i.getAttribute("src"), i.naturalWidth]),
    favicon: document.querySelector<HTMLLinkElement>("link[rel=icon]")?.href,
  }));
  await p.click('[data-acao="iniciar"][data-arg="demon-slayer"]');
  await p.waitForSelector(".retrato-inimigo");
  await p.waitForFunction(() => (document.querySelector(".retrato-inimigo") as HTMLImageElement).naturalWidth > 0);
  await p.screenshot({ path: `/tmp/astral/arquivo-combate-${largura}.png` });
  const rolagem = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  console.log(largura, JSON.stringify({ fontes: [...new Set(t.fontes)], quebradas: t.imagens.filter(([, w]) => !w), total: t.imagens.length, rolagem, erros }));
  await ctx.close();
}
await b.close();
