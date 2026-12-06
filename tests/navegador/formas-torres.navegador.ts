// Toda transformação nova das torres de anime entra, fica visível entre os turnos
// (visual gerado pelos dados, vestido no corpo) e sai sem erro de JavaScript.
//   URL_DO_JOGO=http://localhost:4173/ npm run test:formas
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { itensDoArsenal } from "../../src/dados/arsenal/index.ts";
import { acoesDisponiveis } from "../../src/motor/combate.ts";
import { atributos } from "../../src/motor/consultas.ts";
import { cenario, idDoItem } from "../ajudantes/cenario.ts";
const nav = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
const p = await nav.newPage();
const URL_DO_JOGO = process.env.URL_DO_JOGO ?? "http://localhost:4173/";
const erros: string[] = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.goto(URL_DO_JOGO);
await p.waitForFunction(() => !!(globalThis as any).torre);
let n = 0;
for (const item of itensDoArsenal) {
  for (const f of item.efeitos.formas ?? []) {
    const itens = item.efeitos.exige ? [{ chave: item.efeitos.exige, xp: 15 }, { chave: item.chave, xp: 15 }] : [{ chave: item.chave, xp: 15 }];
    const e = cenario({ andar: 3, nivel: 30, itens });
    e.torre = "one-piece";
    e.batalha!.energia = atributos(e).energia;
    e.batalha!.pv = 999;
    const acao = acoesDisponiveis(e).find((a) => a.id === `forma:${idDoItem(e, item.chave)}:${f.id}`);
    assert.ok(acao && !acao.desativada, f.id);
    await p.evaluate((est) => { const t = (globalThis as any).torre; t.estado = est; t.ui.noMenu = false; t.desenhar(); }, e);
    await p.evaluate((id) => (globalThis as any).torre.comandar({ tipo: "turno", acaoId: id }), acao.id);
    await p.waitForFunction(() => !(globalThis as any).torre.ocupado);
    assert.equal(await p.getAttribute("[data-heroi]", "data-forma"), f.id);
    assert.ok(((await p.getAttribute("[data-heroi]", "data-formas")) ?? "").includes(f.id), f.id + " sem visual no corpo");
    assert.ok(await p.getAttribute("[data-heroi]", "data-contorno"), f.id + " sem aura no contorno");
    // gasta os turnos até a forma acabar
    for (let i = 0; i < 8; i++) {
      const ativa = await p.evaluate(() => (globalThis as any).torre.estado.batalha?.formas.length);
      if (!ativa) break;
      await p.evaluate(() => { const b = (globalThis as any).torre.estado.batalha; b.pv = 999; b.pvInimigo = 99999; });
      await p.evaluate(() => (globalThis as any).torre.comandar({ tipo: "turno", acaoId: "defender" }));
      await p.waitForFunction(() => !(globalThis as any).torre.ocupado);
    }
    assert.equal(await p.getAttribute("[data-heroi]", "data-forma"), "");
    assert.equal(await p.getAttribute("[data-heroi]", "data-camadas"), null);
    n++;
  }
}
assert.deepEqual(erros, []);
console.log(`ok  ${n} formas novas entram, ficam visíveis e saem sem erro`);
await nav.close();
