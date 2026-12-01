import { chromium } from "playwright";
const nav = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--allow-file-access-from-files"] });
const p = await nav.newPage();
for (const [arq, tam, nome] of [["favicon.svg", 16, "fav16"], ["favicon.svg", 32, "fav32"], ["logo-icon.svg", 16, "icon16"], ["logo-icon.svg", 32, "icon32"]] as const) {
  await p.setViewportSize({ width: tam, height: tam });
  await p.goto("file:///home/claude/v22/marca/previa.html");
  await p.setContent(`<html><body style="margin:0;background:#0B0D1A"><img src="file:///home/claude/v22/marca/saida/${arq}" width="${tam}" height="${tam}" style="display:block"></body></html>`);
  await p.waitForTimeout(100);
  await p.screenshot({ path: `/home/claude/v22/marca/${nome}.png`, omitBackground: true });
}
await p.setViewportSize({ width: 1500, height: 900 });
await p.goto("file:///home/claude/v22/marca/previa.html");
await p.waitForTimeout(300);
await p.screenshot({ path: "/tmp/v23/marca-previa.png", fullPage: true });
await nav.close();
