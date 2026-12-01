// Conquistas: derivadas só da coleção do save (itens obtidos em qualquer
// jornada), então não mudam o formato do save e valem para saves antigos.
import { lesmaDeId } from "../../dados/arsenal/definicao.ts";
import { catalogo, raridades } from "../../dados/catalogo.ts";
import { obrasDasTorres } from "../../dados/torres.ts";
import type { EstadoDaPartida } from "../../dominio/tipos.ts";
import { botao, esc } from "../html.ts";

export interface Conquista {
  id: string;
  nome: string;
  descricao: string;
  atual: number;
  meta: number;
  obtida: boolean;
}

interface Regra {
  id: string;
  nome: string;
  descricao: string;
  /** Itens do catálogo que contam para esta conquista. */
  conta: (chave: string) => boolean;
  /** Quantos precisa ter; sem meta, todos os que contam. */
  meta?: number;
}

const REGRAS: readonly Regra[] = [
  { id: "primeiro-item", nome: "Primeiro tesouro", descricao: "Obtenha seu primeiro item.", conta: () => true, meta: 1 },
  { id: "colecionador", nome: "Colecionador", descricao: "Obtenha 25 itens diferentes.", conta: () => true, meta: 25 },
  { id: "arquivista", nome: "Arquivista", descricao: "Obtenha 100 itens diferentes.", conta: () => true, meta: 100 },
  {
    id: "brilho-dourado",
    nome: "Brilho dourado",
    descricao: `Obtenha um item de raridade ${raridades[3]}.`,
    conta: (c) => catalogo[c]?.raridade === 3,
    meta: 1,
  },
  {
    id: "lenda-viva",
    nome: "Lenda viva",
    descricao: `Obtenha um item de raridade ${raridades[4]}.`,
    conta: (c) => catalogo[c]?.raridade === 4,
    meta: 1,
  },
  ...obrasDasTorres.map(
    (obra): Regra => ({
      id: "mestre-" + lesmaDeId(obra),
      nome: `Mestre de ${obra}`,
      descricao: `Obtenha todos os itens de ${obra}.`,
      conta: (c) => catalogo[c]?.obra === obra,
    }),
  ),
  {
    id: "todas-miticas",
    nome: "Panteão mítico",
    descricao: `Obtenha todos os itens de raridade ${raridades[4]}.`,
    conta: (c) => catalogo[c]?.raridade === 4,
  },
  { id: "indice-completo", nome: "Índice completo", descricao: "Obtenha todos os itens do jogo.", conta: () => true },
];

export function conquistasDa(colecao: readonly string[]): Conquista[] {
  const todas = Object.keys(catalogo);
  const obtidos = new Set(colecao.filter((c) => catalogo[c]));
  return REGRAS.map((r) => {
    const contam = todas.filter(r.conta);
    const meta = r.meta ?? contam.length;
    const atual = Math.min(meta, contam.filter((c) => obtidos.has(c)).length);
    return { id: r.id, nome: r.nome, descricao: r.descricao, atual, meta, obtida: atual >= meta };
  });
}

const TROFEU =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M9 21h6M10 17h4v4h-4z"/></svg>';
const CADEADO =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

export function telaDasConquistas(estado: EstadoDaPartida, voltar: string): string {
  const lista = conquistasDa(estado.colecao);
  const feitas = lista.filter((c) => c.obtida).length;
  const cartas = lista
    .map(
      (c) =>
        `<li class="conquista${c.obtida ? " obtida" : ""}">` +
        `<span class="conquista-ico">${c.obtida ? TROFEU : CADEADO}</span>` +
        `<div class="conquista-texto"><strong>${esc(c.nome)}</strong><small>${esc(c.descricao)}</small>` +
        `<div class="mastery" role="progressbar" aria-label="Progresso de ${esc(c.nome)}" aria-valuemin="0" aria-valuemax="${c.meta}" aria-valuenow="${c.atual}"><i style="width:${(100 * c.atual) / c.meta}%"></i></div></div>` +
        `<b class="conquista-conta">${c.obtida ? '<span class="sr-only">Conquistada. </span>✓' : `${c.atual}/${c.meta}`}</b></li>`,
    )
    .join("");
  return (
    `<section class="painel-conquistas" aria-labelledby="titulo-conquistas">` +
    `<div class="bag-head"><div class="eyebrow">Todas as jornadas</div><div class="row"><h2 id="titulo-conquistas" tabindex="-1">Conquistas</h2>${botao("conquistas", null, voltar, "button secundario")}</div>` +
    `<p>${feitas} de ${lista.length} conquistadas. O progresso vem dos itens do seu índice, então continua valendo depois de perder ou recomeçar.</p></div>` +
    `<div class="bag-body"><ul class="lista-conquistas">${cartas}</ul></div></section>`
  );
}
