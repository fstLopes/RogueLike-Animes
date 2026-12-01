// Ajustes de equilíbrio: torre clássica reforçada aos poucos e curva das torres de anime.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { ESCALA, atributosDoInimigo, inimigoDaPartida, torres } from "../src/dados/torres.ts";
import { REGRAS_ATUAIS, REGRAS_ORIGINAIS, usarRegras } from "../src/motor/regras.ts";

describe("torre clássica", () => {
  test("o 1º andar fica igual ao original e o último recebe a força inteira", () => {
    const original = torres.classica.andares;
    const primeiro = inimigoDaPartida({ torre: "classica", andar: 1 });
    assert.equal(primeiro.pv, original[0]!.inimigo.pv);
    assert.equal(primeiro.ataque, original[0]!.inimigo.ataque);
    const ultimo = inimigoDaPartida({ torre: "classica", andar: 20 });
    const base = original[19]!.inimigo;
    assert.equal(ultimo.pv, Math.round(base.pv * REGRAS_ATUAIS.forcaDaTorreClassica.pv));
    assert.equal(ultimo.ataque, Math.round(base.ataque * REGRAS_ATUAIS.forcaDaTorreClassica.ataque));
  });

  test("a força cresce a cada andar", () => {
    for (let andar = 2; andar <= 20; andar++) {
      const antes = inimigoDaPartida({ torre: "classica", andar: andar - 1 });
      const base = torres.classica.andares[andar - 1]!.inimigo;
      const agora = inimigoDaPartida({ torre: "classica", andar });
      assert.ok(agora.pv / base.pv >= antes.pv / torres.classica.andares[andar - 2]!.inimigo.pv - 0.02, `andar ${andar}`);
    }
  });

  test("com as regras originais os inimigos não mudam", () => {
    const anteriores = usarRegras(REGRAS_ORIGINAIS);
    try {
      for (const andar of torres.classica.andares) assert.equal(inimigoDaPartida({ torre: "classica", andar: andar.numero }), andar.inimigo);
    } finally {
      usarRegras(anteriores);
    }
  });

  test("as torres de anime não usam o reforço da clássica", () => {
    for (const andar of torres.naruto.andares) assert.equal(inimigoDaPartida({ torre: "naruto", andar: andar.numero }), andar.inimigo);
  });
});

describe("torres de anime", () => {
  test("chefes dos arcos têm bônus maior que o chefe do último andar", () => {
    assert.ok(ESCALA.papel.chefe.pv > ESCALA.final.pv);
    assert.ok(ESCALA.papel.chefe.ataque > ESCALA.final.ataque);
    const final = atributosDoInimigo(50, "chefe", true);
    const arco = atributosDoInimigo(40, "chefe");
    assert.ok(final.pv > arco.pv && final.ataque > arco.ataque, "o último chefe continua o mais forte");
  });

  test("lutando em todo andar, dá para chegar perto do nível 30", () => {
    const torre = torres["one-piece"];
    const xpTotal = 40 * torre.xpPorVitoria[0] + 10 * torre.xpPorVitoria[1];
    let nivel = 1;
    let xp = xpTotal;
    while (nivel < torre.nivelMaximo && xp >= torre.xpParaSubir(nivel)) xp -= torre.xpParaSubir(nivel++);
    assert.ok(nivel >= 24, `nível ${nivel}`);
  });
});
