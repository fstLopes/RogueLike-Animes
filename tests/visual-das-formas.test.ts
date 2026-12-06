// Visual das transformações no corpo do herói: toda forma tem traços desenhados no
// esqueleto, e duas formas ativas viram um corpo só com regras claras de prioridade.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { catalogo } from "../src/dados/catalogo.ts";
import { heroiSvg } from "../src/interface/heroi.ts";
import {
  REGIOES_DAS_CAMADAS,
  TODAS_AS_CAMADAS,
  atributosDasFormas,
  combinarFormas,
  htmlDasFormas,
  visualDaForma,
} from "../src/interface/visual-das-formas.ts";

const css = readFileSync(new URL("../src/estilos/formas.css", import.meta.url), "utf8");
const svg = heroiSvg();
const idsDasFormas = Object.values(catalogo).flatMap((item) => (item.efeitos.formas ?? []).map((f) => f.id));

describe("visual das formas no corpo", () => {
  test("toda forma do catálogo tem visual com aura e ao menos um traço ou mudança de corpo", () => {
    for (const id of idsDasFormas) {
      const v = visualDaForma(id);
      assert.ok(v, "sem visual: " + id);
      assert.match(v.aura, /^#[0-9a-f]{6}$/i, id);
      assert.ok(v.camadas.length > 0 || v.corpo || (v.escala ?? 1) > 1, id + " não muda o corpo");
    }
    assert.ok(idsDasFormas.length >= 61);
  });

  test("cada traço existe no esqueleto, tem região e é ligado pelo CSS", () => {
    for (const camada of TODAS_AS_CAMADAS) {
      assert.ok(svg.includes(`acc-${camada}`), "traço sem desenho: " + camada);
      assert.ok(Array.isArray(REGIOES_DAS_CAMADAS[camada]), "traço sem região: " + camada);
      assert.ok(css.includes(`[data-camadas~="${camada}"] .acc-${camada}`), "traço sem regra de exibição: " + camada);
      assert.ok(css.includes(`[data-da-segunda~="${camada}"] .acc-${camada}`), "traço sem cor da segunda forma: " + camada);
    }
  });

  test("todo traço das formas é conhecido", () => {
    for (const id of idsDasFormas) for (const c of visualDaForma(id)!.camadas) assert.ok(TODAS_AS_CAMADAS.includes(c), `${id}: ${c}`);
  });

  test("os traços ficam dentro das partes do corpo, atrás ou na frente dele", () => {
    const pos = (trecho: string) => svg.indexOf(trecho);
    // Cabeça: orelhas, chifre e cabelos dentro do grupo da cabeça.
    for (const c of ["orelhas", "chifre", "cabelo-dourado", "bigodes", "sobrancelhas"])
      assert.ok(pos(`acc-${c}`) > pos("h-cabeca-g") && pos(`acc-${c}`) < pos("h-braco-g"), c);
    // Caudas, asa e kagune atrás do corpo; vapor e faíscas na frente.
    for (const c of ["caudas", "asa", "kagune"]) assert.ok(pos(`acc-${c}`) > pos("h-costas") && pos(`acc-${c}`) < pos('class="h-corpo"'), c);
    for (const c of ["vapor", "faiscas"]) assert.ok(pos(`acc-${c}`) > pos("h-entorno\""), c);
  });

  test("uma forma: a silhueta é dela, sem segunda aura", () => {
    const f = combinarFormas(["forma:manto-da-kurama"])!;
    assert.equal(f.principal, "forma:manto-da-kurama");
    assert.equal(f.segunda, "");
    assert.deepEqual(f.camadas, ["orelhas", "bigodes", "caudas", "chamas"]);
    assert.equal(f.contorno, "manto");
    assert.equal(f.caudas, 1);
    assert.equal(f.variaveis["--aura-2"], undefined);
  });

  test("duas formas: a mais recente define a silhueta e a outra mantém os traços compatíveis e a aura", () => {
    const f = combinarFormas(["forma:manto-da-kurama", "forma:super-saiyajin"])!;
    assert.equal(f.principal, "forma:super-saiyajin");
    assert.equal(f.segunda, "forma:manto-da-kurama");
    // Cabelo dourado e faíscas do Super Saiyajin; orelhas, marcas do rosto, caudas e chamas da Kurama.
    assert.deepEqual(f.camadas, ["cabelo-dourado", "faiscas", "orelhas", "bigodes", "caudas", "chamas"]);
    assert.deepEqual(f.daSegunda, ["orelhas", "bigodes", "caudas", "chamas"]);
    assert.equal(f.variaveis["--aura"], "#ffd84a");
    assert.equal(f.variaveis["--aura-2"], "#ff8a1e");
    assert.equal(f.contorno, "brilho");
  });

  test("traços que disputam a mesma região ficam com a forma da silhueta", () => {
    // Leopardo (orelhas, garras) + Black Asta (chifre, asa): o chifre disputa o topo da cabeça com as orelhas.
    const f = combinarFormas(["forma:leopardo-hibrido", "forma:black-asta"])!;
    assert.ok(f.camadas.includes("chifre"));
    assert.ok(!f.camadas.includes("orelhas"));
    assert.deepEqual(f.cedidas, ["orelhas"]);
    assert.ok(f.camadas.includes("garras") && f.camadas.includes("manchas"), "garras e manchas não disputam região com a asa");
    // Kagune e caudas disputam o quadril.
    const g = combinarFormas(["forma:manto-da-kurama", "forma:kagune-rinkaku"])!;
    assert.ok(g.camadas.includes("kagune") && !g.camadas.includes("caudas"));
    // Nenhuma região fica com dois traços.
    for (const a of idsDasFormas) {
      for (const b of ["forma:manto-da-kurama", "forma:gear-5", "forma:black-asta", "forma:tita-fundador"]) {
        if (a === b) continue;
        const c = combinarFormas([a, b])!;
        const regioes = c.camadas.flatMap((x) => REGIOES_DAS_CAMADAS[x]);
        assert.equal(new Set(regioes).size, regioes.length, `${a} + ${b}: ${c.camadas.join(" ")}`);
      }
    }
  });

  test("escala: um titã continua gigante mesmo com outra forma por cima", () => {
    const f = combinarFormas(["forma:tita-colossal", "forma:kaioken-x2"])!;
    assert.equal(f.principal, "forma:kaioken-x2");
    assert.equal(f.variaveis["--escala-forma"], "1.45");
  });

  test("atributos do herói", () => {
    assert.deepEqual(atributosDasFormas([]), { forma: "" });
    const a = atributosDasFormas(["forma:gear-4"]);
    assert.equal(a.forma, "forma:gear-4");
    assert.equal(a.pose, "imponente");
    assert.equal(a.ritmo, "quique");
    const html = htmlDasFormas(["forma:gear-2", "forma:modo-sabio"]);
    assert.match(html, / data-forma="forma:modo-sabio"/);
    assert.match(html, / data-formas="forma:gear-2 forma:modo-sabio"/);
    assert.match(html, / data-segunda-forma="forma:gear-2"/);
    assert.match(html, /--aura-2:#ff9fb1/);
  });
});
