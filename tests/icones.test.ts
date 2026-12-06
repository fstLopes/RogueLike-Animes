// Ícones ilustrados (public/icones): o manifesto, os arquivos e o código precisam
// concordar — cada item aponta para a própria arte e cada andar das torres de
// anime tem o retrato do inimigo certo.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { itensDoArsenal, itensDosOutrosAnimes } from "../src/dados/arsenal/index.ts";
import { catalogo } from "../src/dados/catalogo.ts";
import { ICONE_DA_TORRE_CLASSICA, iconeIlustradoDoItem, retratoDoAndar, retratoPorNome } from "../src/dados/icones-ilustrados.ts";
import { idsDasTorres, torreClassicaOriginal, torres } from "../src/dados/torres.ts";

const PUBLICO = new URL("../public/", import.meta.url);
const existe = (caminho: string) => existsSync(new URL(caminho.replace(/^\.\//, ""), PUBLICO));

interface Manifesto {
  itens: Record<string, { chave: string; nome: string; slot: string; raridade: number; arquivo: string }>;
  inimigos: { nome: string; torre: keyof typeof torres; andares: number[]; arquivo: string }[];
  torres: Record<"classica", { arquivo: string; andares: Record<string, string>; andaresModoOriginal: Record<string, string> }>;
}
const manifesto = JSON.parse(readFileSync(new URL("icones/manifesto.json", PUBLICO), "utf8")) as Manifesto;

test("cada ícone do manifesto existe e pertence ao item certo do catálogo", () => {
  const itens = Object.values(manifesto.itens);
  assert.equal(itens.length, 549);
  for (const m of itens) {
    const item = catalogo[m.chave];
    assert.ok(item, m.chave);
    assert.equal(item.nome, m.nome, m.chave);
    assert.equal(item.slot, m.slot, m.chave);
    assert.equal(item.raridade, m.raridade, m.chave);
    assert.ok(existe("icones/" + m.arquivo), m.arquivo);
    assert.equal(iconeIlustradoDoItem(m.chave), "./icones/" + m.arquivo);
  }
});

test("todo item das torres de anime e dos outros animes tem ícone ilustrado", () => {
  assert.deepEqual([...itensDoArsenal, ...itensDosOutrosAnimes].filter((i) => !iconeIlustradoDoItem(i.chave)).map((i) => i.chave), []);
});

test("retratos: o inimigo do andar é o do manifesto e o arquivo existe", () => {
  assert.equal(manifesto.inimigos.length, 248);
  for (const m of manifesto.inimigos) {
    assert.ok(existe("icones/" + m.arquivo), m.arquivo);
    for (const andar of m.andares) {
      assert.equal(torres[m.torre].andares[andar - 1]?.inimigo.nome, m.nome, `${m.torre} ${andar}`);
      assert.equal(retratoDoAndar(m.torre, andar), "./icones/" + m.arquivo, `${m.torre} ${andar}`);
    }
  }
  for (const torre of idsDasTorres.filter((id) => id !== "classica")) {
    for (const andar of torres[torre].andares) assert.ok(existe(retratoDoAndar(torre, andar.numero)!), `${torre} ${andar.numero}`);
  }
});

test("inimigo comum que reaparece usa o mesmo retrato; a torre clássica reaproveita retratos pelo nome", () => {
  assert.equal(retratoDoAndar("one-piece", 3), retratoDoAndar("one-piece", 8));
  assert.notEqual(retratoDoAndar("one-piece", 5), retratoDoAndar("one-piece", 10));
  assert.equal(retratoDoAndar("classica", 60), retratoDoAndar("demon-slayer", 45));
  assert.equal(retratoDoAndar("classica", 65), retratoDoAndar("dragon-ball", 20));
  assert.equal(retratoDoAndar("classica", 160), retratoDoAndar("attack-on-titan", 50));
  assert.equal(retratoDoAndar("classica", 1), "./icones/inimigos/classica/01.webp");
});

test("torre clássica: ícone próprio e um retrato para cada andar, nos 160 andares e na jornada original", () => {
  const classica = manifesto.torres.classica;
  assert.equal("./icones/" + classica.arquivo, ICONE_DA_TORRE_CLASSICA);
  assert.ok(existe(ICONE_DA_TORRE_CLASSICA));
  assert.equal(Object.keys(classica.andares).length, torres.classica.total);
  for (const andar of torres.classica.andares) {
    const retrato = retratoDoAndar("classica", andar.numero);
    assert.equal(retrato, "./icones/" + classica.andares[andar.numero], `clássica ${andar.numero}`);
    assert.ok(existe(retrato!), retrato);
  }
  assert.equal(Object.keys(classica.andaresModoOriginal).length, torreClassicaOriginal.total);
  for (const andar of torreClassicaOriginal.andares) {
    assert.equal(retratoPorNome(andar.inimigo.nome), "./icones/" + classica.andaresModoOriginal[andar.numero], `original ${andar.numero}`);
  }
});
