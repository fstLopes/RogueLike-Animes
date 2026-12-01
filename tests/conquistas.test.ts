import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogo } from "../src/dados/catalogo.ts";
import { conquistasDa } from "../src/interface/telas/conquistas.ts";

const porId = (colecao: string[]) => new Map(conquistasDa(colecao).map((c) => [c.id, c]));

test("sem itens, nenhuma conquista e todas com progresso zero", () => {
  const lista = conquistasDa([]);
  assert.ok(lista.length >= 10);
  assert.ok(lista.every((c) => !c.obtida && c.atual === 0 && c.meta > 0));
  assert.equal(new Set(lista.map((c) => c.id)).size, lista.length, "ids repetidos");
});

test("primeiro item, raridades e chaves desconhecidas", () => {
  const lendaria = Object.keys(catalogo).find((c) => catalogo[c]!.raridade === 3)!;
  const c = porId([lendaria, "item-que-nao-existe"]);
  assert.equal(c.get("primeiro-item")!.obtida, true);
  assert.equal(c.get("brilho-dourado")!.obtida, true);
  assert.equal(c.get("lenda-viva")!.obtida, false);
  assert.equal(c.get("colecionador")!.atual, 1, "chave fora do catálogo não conta");
});

test("coleção completa libera tudo", () => {
  const lista = conquistasDa(Object.keys(catalogo));
  assert.ok(lista.every((c) => c.obtida && c.atual === c.meta));
  assert.equal(porId(Object.keys(catalogo)).get("indice-completo")!.meta, Object.keys(catalogo).length);
});

test("mestre de um anime conta só os itens daquele anime", () => {
  const deOnePiece = Object.keys(catalogo).filter((c) => catalogo[c]!.obra === "One Piece");
  const c = porId(deOnePiece);
  assert.equal(c.get("mestre-one-piece")!.obtida, true);
  assert.equal(c.get("mestre-naruto")!.atual, 0);
});
