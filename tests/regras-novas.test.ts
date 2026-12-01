// Regras novas: defesa dá vida e energia, 3 poderes, 2 transformações ao mesmo tempo,
// crítico, esquiva e regeneração vindos dos itens, e o índice de itens.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { aleatorioFixo, aleatorioComSemente } from "../src/motor/aleatorio.ts";
import { resolverTurno } from "../src/motor/combate.ts";
import { atributos, chanceDeCritico, chanceDeEsquiva } from "../src/motor/consultas.ts";
import { alternarEquipamento } from "../src/motor/equipamentos.ts";
import { aplicarComando, estadoInicial } from "../src/motor/jornada.ts";
import { distribuirPonto } from "../src/motor/progressao.ts";
import { importarSave } from "../src/salvamento/save.ts";
import { cenario, idDoItem } from "./ajudantes/cenario.ts";

describe("atributos", () => {
  test("cada ponto de defesa dá +2 de defesa, +10 de vida e +3 de energia máximas", () => {
    const estado = cenario({ foraDeCombate: true });
    estado.pontos = 2;
    const antes = atributos(estado);
    assert.ok(distribuirPonto(estado, "def"));
    assert.ok(distribuirPonto(estado, "def"));
    const depois = atributos(estado);
    assert.equal(depois.def - antes.def, 4);
    assert.equal(depois.pv - antes.pv, 20);
    assert.equal(depois.energia - antes.energia, 6);
  });
});

describe("três poderes", () => {
  test("equipa até 3 poderes e recusa o quarto", () => {
    const estado = cenario({ foraDeCombate: true, itens: ["gum", "mera", "hie", "goro"].map((chave) => ({ chave, equipar: false })) });
    for (const chave of ["gum", "mera", "hie"]) assert.ok(alternarEquipamento(estado, idDoItem(estado, chave)));
    assert.equal(alternarEquipamento(estado, idDoItem(estado, "goro")), false);
    assert.equal(estado.equipados.poder?.length, 3);
  });

  test("as habilidades dos três poderes aparecem no combate", () => {
    const estado = cenario({ nivel: 5, itens: [{ chave: "gum" }, { chave: "mera" }, { chave: "hie" }] });
    estado.batalha!.energia = 99;
    for (const chave of ["gum", "mera", "hie"]) {
      assert.ok(resolverTurno(estado, "habilidade:" + idDoItem(estado, chave), aleatorioComSemente(1)).aceito, chave);
    }
  });
});

describe("duas transformações", () => {
  const montar = () => {
    const estado = cenario({ nivel: 10, itens: [{ chave: "nt_selo", xp: 15 }, { chave: "sage", xp: 15 }, { chave: "gum", xp: 15 }] });
    estado.batalha!.energia = 99;
    estado.batalha!.pv = 999;
    estado.batalha!.pvInimigo = 9999;
    return estado;
  };
  test("Selo Amaldiçoado e Modo Sábio ficam ativos juntos e somam os bônus", () => {
    const estado = montar();
    const r1 = resolverTurno(estado, `forma:${idDoItem(estado, "nt_selo")}:forma:selo-nivel-2`, aleatorioComSemente(1));
    assert.ok(r1.aceito);
    assert.equal(r1.estado.batalha!.formas.length, 1);
    const r2 = resolverTurno(r1.estado, `forma:${idDoItem(estado, "sage")}:forma:modo-sabio`, aleatorioComSemente(2));
    assert.ok(r2.aceito, r2.motivo ?? "");
    assert.deepEqual(r2.estado.batalha!.formas.map((f) => f.nome), ["Selo Nível 2", "Modo Sábio"]);
    // O ataque soma os bônus das duas formas.
    const r3soco = resolverTurno(r2.estado, "soco", aleatorioFixo([0.99]));
    const dano = r3soco.eventos.find((e) => e.tipo === "danoNoInimigo") as { valor: number };
    assert.equal(dano.valor, 10 + atributos(r2.estado).atk + 13 + 9);
    // A terceira transformação é recusada.
    const r3 = resolverTurno(r2.estado, `forma:${idDoItem(estado, "gum")}:forma:gear-2`, aleatorioComSemente(3));
    assert.equal(r3.aceito, false);
  });
  test("o mesmo item não transforma de novo na mesma luta", () => {
    const estado = montar();
    const id = idDoItem(estado, "gum");
    const r1 = resolverTurno(estado, `forma:${id}:forma:gear-2`, aleatorioComSemente(1));
    assert.equal(resolverTurno(r1.estado, `forma:${id}:forma:gear-3`, aleatorioComSemente(2)).aceito, false);
  });
});

describe("crítico, esquiva e regeneração", () => {
  test("Byakugan dá chance de crítico; o crítico causa 1,5× de dano", () => {
    const estado = cenario({ itens: [{ chave: "nt_byakugan" }] });
    assert.equal(chanceDeCritico(estado), 15);
    estado.batalha!.pvInimigo = 999;
    const comCritico = resolverTurno(estado, "soco", aleatorioFixo([0.01]));
    const semCritico = resolverTurno(estado, "soco", aleatorioFixo([0.99]));
    const dano = (r: typeof comCritico) => r.eventos.find((e) => e.tipo === "danoNoInimigo") as { valor: number; critico?: boolean };
    assert.equal(dano(comCritico).critico, true);
    assert.equal(dano(comCritico).valor, Math.floor(dano(semCritico).valor * 1.5));
  });
  test("Haki da Observação dá chance de esquiva; esquivar evita todo o dano", () => {
    const estado = cenario({ itens: [{ chave: "haki" }] });
    assert.equal(chanceDeEsquiva(estado), 15);
    const r = resolverTurno(estado, "defender", aleatorioFixo([0.01]));
    const dano = r.eventos.find((e) => e.tipo === "danoNoJogador") as { valor: number; esquivou?: boolean };
    assert.equal(dano.esquivou, true);
    assert.equal(r.estado.batalha!.pv, estado.batalha!.pv);
  });
  test("maestria aumenta a chance (+2% por nível) e há limite", () => {
    assert.equal(chanceDeEsquiva(cenario({ itens: [{ chave: "haki", xp: 15 }] })), 21);
    assert.equal(chanceDeCritico(cenario({ itens: [{ chave: "nt_byakugan", xp: 15 }, { chave: "ds_mundo", xp: 15 }, { chave: "op_oculos", xp: 15 }] })), 50);
  });
  test("Células de Regeneração recuperam vida a cada turno", () => {
    const estado = cenario({ itens: [{ chave: "db_regeneracao" }] });
    estado.batalha!.pv = 50;
    estado.batalha!.pvInimigo = 999;
    const r = resolverTurno(estado, "defender", aleatorioComSemente(1));
    assert.ok(r.eventos.some((e) => e.tipo === "cura" && e.pv === 8));
  });
});

describe("índice de itens", () => {
  test("guarda o que foi obtido e atravessa novas jornadas", () => {
    const estado = estadoInicial();
    aplicarComando(estado, { tipo: "iniciar" }, aleatorioComSemente(1), []);
    estado.batalha!.pvInimigo = 1;
    aplicarComando(estado, { tipo: "turno", acaoId: "soco" }, aleatorioComSemente(1), []);
    const chave = estado.sala.itens![0]!;
    aplicarComando(estado, { tipo: "pegar", chave }, aleatorioComSemente(1), []);
    assert.ok(estado.colecao.includes(chave));
    aplicarComando(estado, { tipo: "iniciar", torre: "naruto" }, aleatorioComSemente(2), []);
    assert.deepEqual(estado.obtidos, []);
    assert.ok(estado.colecao.includes(chave));
  });
  test("save v3 migra: forma vira formas e o índice começa com os itens obtidos", () => {
    const estado = cenario({ nivel: 2, itens: [{ chave: "gum", xp: 3 }] });
    const id = idDoItem(estado, "gum");
    const { formas: _f, formasUsadas: _u, ...batalha } = estado.batalha!;
    const { colecao: _c, ...semColecao } = estado;
    const v3 = {
      ...semColecao,
      batalha: { ...batalha, forma: { id: "forma:gear-2", nome: "Gear 2", atk: 7, def: 0, turnos: 2, itemId: id }, formaUsada: true },
    };
    const r = importarSave(JSON.stringify({ formato: "torre-do-eclipse", versao: 3, salvoEm: new Date().toISOString(), estado: v3 }));
    assert.ok(r.ok, r.ok ? "" : r.erro);
    if (!r.ok) return;
    assert.equal(r.estado.batalha!.formas[0]?.id, "forma:gear-2");
    assert.deepEqual(r.estado.batalha!.formasUsadas, [id]);
    assert.deepEqual(r.estado.colecao, ["gum"]);
  });
});

describe("mochila e índice (interface)", () => {
  test("ordena por raridade nos dois sentidos, mantendo a ordem de chegada nos empates", async () => {
    const { ordenarItens } = await import("../src/interface/telas/mochila.ts");
    const { catalogo } = await import("../src/dados/catalogo.ts");
    const itens = ["dagger", "gum", "marine", "haki", "op_gura", "nt_dango"].map((chave) => ({ chave }));
    const raridade = (lista: { chave: string }[]) => lista.map((i) => catalogo[i.chave]!.raridade);
    const desc = raridade(ordenarItens(itens, "raridade-desc"));
    const asc = raridade(ordenarItens(itens, "raridade-asc"));
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    // Empate (gum e op_gura são Míticas): fica quem chegou primeiro.
    assert.deepEqual(ordenarItens(itens, "raridade-desc").slice(0, 2).map((i) => i.chave), ["gum", "op_gura"]);
    assert.deepEqual(ordenarItens(itens, "chegada"), itens);
  });
  test("o índice mostra todos os itens e revela só os obtidos", async () => {
    const { telaDoIndice } = await import("../src/interface/telas/indice.ts");
    const { interfaceInicial } = await import("../src/interface/estado-da-interface.ts");
    const { catalogo } = await import("../src/dados/catalogo.ts");
    const estado = estadoInicial();
    estado.colecao = ["gum", "nt_rasengan"];
    const html = telaDoIndice(estado, interfaceInicial(), null);
    assert.equal((html.match(/carta-indice obtido/g) ?? []).length, 2);
    assert.equal((html.match(/carta-indice faltando/g) ?? []).length, Object.keys(catalogo).length - 2);
    assert.match(html, /2 de \d+ itens obtidos/);
    assert.match(html, /role="progressbar"[^>]*aria-valuenow="2"/);
    assert.ok(!html.match(/carta-indice faltando[^]*?<\/article>/)![0].includes("background-position"), "item faltando não mostra a arte");
  });
  test("Super Saiyajin usa o ícone da aura dourada, não o olho roxo do Haki", async () => {
    const { recorteDoIcone } = await import("../src/dados/arte.ts");
    assert.deepEqual(recorteDoIcone("super"), { folha: "base", quadro: 12 });
    assert.notDeepEqual(recorteDoIcone("super"), recorteDoIcone("haki"));
  });
});
