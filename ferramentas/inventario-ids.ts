// Acrescenta a docs/inventario-ids-animaveis.json os IDs que o jogo já anima mas que
// ainda não estão no inventário (itens e inimigos de torres novas). As entradas antigas
// ficam como estão; as novas seguem o formato das entradas das torres de anime.
//
// Uso: npx tsx ferramentas/inventario-ids.ts
import { readFileSync, writeFileSync } from "node:fs";
import { tabelaDoInventario } from "../src/animacoes/inventario-ids.ts";
import { catalogo } from "../src/dados/catalogo.ts";
import { torres } from "../src/dados/torres.ts";
import type { IdDaTorre, TipoDeDano } from "../src/dominio/tipos.ts";

interface Entrada {
  id: string;
  category: string;
  name: string;
  trigger: string;
  [campo: string]: unknown;
}
interface Inventario {
  total: number;
  count: Record<string, number>;
  animations: Entrada[];
  [campo: string]: unknown;
}

const arquivo = new URL("../docs/inventario-ids-animaveis.json", import.meta.url);
const inventario = JSON.parse(readFileSync(arquivo, "utf8")) as Inventario;
const existentes = new Set(inventario.animations.map((a) => a.id));

const TIPOS: Record<TipoDeDano, string> = { corte: "cut", projetil: "projectile", impacto: "impact", energia: "energy", fogo: "fire", sombra: "shadow" };
const ACOES_DO_INIMIGO: Record<string, string> = { basic: "ataque", special: "ação especial", heavy: "golpe pesado" };

const novosItens: Entrada[] = [];
const novosInimigos: Entrada[] = [];
for (const [id, destino] of tabelaDoInventario) {
  if (existentes.has(id)) continue;
  const [prefixo, chave, acao] = id.split(".") as [string, string, string];
  if (prefixo === "enemy") {
    const [, slugDaTorre, andarENome] = id.split(".") as [string, string, string];
    const torre = Object.values(torres).find((t) => t.id.replace(/-/g, "_") === slugDaTorre)!;
    const andar = Number(andarENome.slice(0, 2));
    const nome = torre.andares[andar - 1]!.inimigo.nome;
    novosInimigos.push({
      id,
      category: "enemy",
      name: `${nome} · ${ACOES_DO_INIMIGO[acao] ?? acao}`,
      trigger: "Intenção inimiga resolvida",
      tower: torre.id as IdDaTorre,
      floor: andar,
      animationId: destino.id,
    });
    continue;
  }
  const item = catalogo[chave];
  if (!item) throw new Error("ID sem item no catálogo: " + id);
  const e = item.efeitos;
  const base = { catalogKey: chave, item: item.nome };
  if (prefixo === "weapon" && acao === "basic") {
    novosItens.push({ id, category: "weapon", name: item.nome, trigger: "Ação resolvida", ...base, damageType: TIPOS[e.golpe!.tipo], animationId: destino.id });
  } else if (prefixo === "weapon" || prefixo === "power") {
    novosItens.push({ id, category: prefixo === "weapon" ? "weapon_skill" : "power", name: e.habilidade!.nome, trigger: "Ação resolvida", ...base, damageType: TIPOS[e.habilidade!.tipo], animationId: destino.id });
  } else if (prefixo === "technique") {
    novosItens.push({ id, category: "special", name: e.especial!.nome, trigger: "Ação resolvida", ...base, animationId: destino.id });
  } else if (prefixo === "form") {
    const forma = e.formas!.find((f) => f.id === destino.id)!;
    novosItens.push({ id, category: "form", name: forma.nome, trigger: "Forma ativada", ...base, animationId: destino.id });
  } else if (prefixo === "consumable") {
    novosItens.push({ id, category: "consumable", name: item.nome, trigger: "Consumível usado", ...base, animationId: destino.id });
  } else {
    throw new Error("Prefixo desconhecido: " + id);
  }
}

// Itens novos entram antes do bloco de inimigos das torres de anime; inimigos novos, no fim.
const lista = inventario.animations;
const inicioDosInimigosDasTorres = lista.findIndex((a) => a.category === "enemy" && typeof a.tower === "string");
const posicao = inicioDosInimigosDasTorres < 0 ? lista.length : inicioDosInimigosDasTorres;
inventario.animations = [...lista.slice(0, posicao), ...novosItens, ...lista.slice(posicao), ...novosInimigos];
inventario.total = inventario.animations.length;
const contagem: Record<string, number> = {};
for (const chave of Object.keys(inventario.count)) contagem[chave] = 0;
for (const a of inventario.animations) contagem[a.category] = (contagem[a.category] ?? 0) + 1;
inventario.count = contagem;
writeFileSync(arquivo, JSON.stringify(inventario, null, 2) + "\n");
console.log(`${novosItens.length} IDs de itens e ${novosInimigos.length} de inimigos acrescentados (total ${inventario.total}).`);
