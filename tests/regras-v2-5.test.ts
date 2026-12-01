// Regras de combate da v2.5: melhoria em % do dano base (até +4), defender cura,
// defesa dos itens conta para vida/energia, 5 passivas, energia pela raridade da arma
// e transformação com imunidade no turno e cura.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catalogo } from "../src/dados/catalogo.ts";
import { aleatorioComSemente } from "../src/motor/aleatorio.ts";
import { resolverTurno } from "../src/motor/combate.ts";
import { atributos, danoDaMelhoria, energiaDoGolpe, itemPorId } from "../src/motor/consultas.ts";
import { aplicarComando } from "../src/motor/jornada.ts";
import { podeMelhorar } from "../src/motor/progressao.ts";
import { exportarSave, interpretarTexto } from "../src/salvamento/save.ts";
import type { EventoDoTurno } from "../src/dominio/tipos.ts";
import { cenario, idDoItem } from "./ajudantes/cenario.ts";

const rng = aleatorioComSemente(7);
const eventos = <T extends EventoDoTurno["tipo"]>(lista: EventoDoTurno[], tipo: T) =>
  lista.filter((e): e is Extract<EventoDoTurno, { tipo: T }> => e.tipo === tipo);

describe("melhoria de armas e poderes", () => {
  test("cada nível soma 25% do dano base e para em +4", () => {
    const estado = cenario({ foraDeCombate: true, itens: [{ chave: "wado" }] });
    const item = itemPorId(estado, idDoItem(estado, "wado"))!;
    const niveis = [0, 1, 2, 3, 4, 5, 9].map((melhoria) => danoDaMelhoria({ ...item, melhoria }, 19));
    assert.deepEqual(niveis, [0, 5, 10, 14, 19, 19, 19]);
  });

  test("no descanso, armas e poderes param de melhorar em +4; armaduras continuam", () => {
    const estado = cenario({ foraDeCombate: true, itens: [{ chave: "wado", melhoria: 4 }, { chave: "gum", melhoria: 3 }, { chave: "greaves", melhoria: 7 }] });
    const [arma, poder, armadura] = ["wado", "gum", "greaves"].map((c) => itemPorId(estado, idDoItem(estado, c))!);
    assert.equal(podeMelhorar(arma!), false);
    assert.equal(podeMelhorar(poder!), true);
    assert.equal(podeMelhorar(armadura!), true);
    estado.tela = "descanso";
    assert.notEqual(aplicarComando(estado, { tipo: "melhorar", itemId: arma!.id }, rng, []), null, "recusa a 5ª melhoria");
    assert.equal(aplicarComando(estado, { tipo: "melhorar", itemId: poder!.id }, rng, []), null);
    assert.equal(poder!.melhoria, 4);
  });
});

describe("defender", () => {
  test("cura 10% da vida máxima além de reduzir o dano", () => {
    const estado = cenario();
    const maximo = atributos(estado).pv;
    estado.batalha!.pv = 50;
    const r = resolverTurno(estado, "defender", rng);
    const cura = eventos(r.eventos, "cura")[0];
    assert.equal(cura?.pv, Math.round(maximo * 0.1));
    const dano = eventos(r.eventos, "danoNoJogador")[0]?.valor ?? 0;
    assert.equal(r.estado.batalha!.pv, 50 + Math.round(maximo * 0.1) - dano);
  });
});

describe("vida e energia pela defesa", () => {
  test("a defesa dos itens equipados também dá vida e energia máximas", () => {
    const sem = cenario({ foraDeCombate: true });
    const com = cenario({ foraDeCombate: true, itens: [{ chave: "greaves", melhoria: 1 }] });
    const def = atributos(com).def;
    assert.ok(def >= 2);
    const pontos = Math.floor(def / 2);
    assert.equal(atributos(com).pv, atributos(sem).pv + pontos * 10);
    assert.equal(atributos(com).energia, atributos(sem).energia + pontos * 3);
  });
});

describe("passivas", () => {
  test("cinco passivas equipadas sobrevivem ao save", () => {
    const estado = cenario({
      foraDeCombate: true,
      itens: ["haki", "ten", "armament", "sage", "db_anel"].map((chave) => ({ chave })),
    });
    assert.equal(estado.equipados.passiva?.length, 5);
    const lido = interpretarTexto(exportarSave(estado));
    assert.equal(lido.ok && lido.estado.equipados.passiva?.length, 5);
  });
});

describe("energia do golpe pela raridade", () => {
  test("Comum 2, Rara 3, Épica 4, Lendária 5, Mítica 6", () => {
    const porRaridade = new Map<number, number>();
    for (const [chave, item] of Object.entries(catalogo)) {
      if (item.slot !== "arma" || porRaridade.has(item.raridade)) continue;
      porRaridade.set(item.raridade, energiaDoGolpe({ id: 1, chave, slot: "arma", xp: 0, melhoria: 0 }));
    }
    assert.deepEqual([...porRaridade.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v), [2, 3, 4, 5, 6].slice(0, porRaridade.size));
  });
});

describe("transformação", () => {
  test("fica imune ao inimigo no turno e cura 30% da vida", () => {
    const estado = cenario({ nivel: 2, itens: [{ chave: "gum", xp: 3 }] });
    const maximo = atributos(estado).pv;
    estado.batalha!.pv = 40;
    estado.batalha!.energia = 20;
    const r = resolverTurno(estado, `forma:${idDoItem(estado, "gum")}:forma:gear-2`, rng);
    assert.ok(r.aceito);
    const dano = eventos(r.eventos, "danoNoJogador")[0];
    if (dano) {
      assert.equal(dano.valor, 0);
      assert.equal(dano.imune, true);
    }
    assert.equal(r.estado.batalha!.pv, 40 + Math.round(maximo * 0.3));
  });
});
