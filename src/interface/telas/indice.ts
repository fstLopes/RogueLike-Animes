// Índice de itens (menu principal): todos os itens do jogo, com os já obtidos em
// qualquer jornada revelados e os que faltam como silhuetas.
import { catalogo, nomesDosSlots, raridades } from "../../dados/catalogo.ts";
import { itensSoDasTorres } from "../../dados/arsenal/index.ts";
import { origensDoDrop } from "../../dados/torres.ts";
import type { EstadoDaPartida } from "../../dominio/tipos.ts";
import { precoNaLoja } from "../../motor/consultas.ts";
import type { EstadoDaInterface } from "../estado-da-interface.ts";
import { arteDoItem, botao, esc, seloDeRaridade } from "../html.ts";
import { habilidadesDoItem } from "./habilidades.ts";
import { filtrosDeItens, obrasDe, ordenarItens } from "./mochila.ts";

function fichaDoIndice(chave: string): string {
  const item = catalogo[chave];
  if (!item) return "";
  const origens = origensDoDrop(chave);
  const fatos: [string, string][] = [
    ["Anime", item.obra],
    ["Categoria", nomesDosSlots[item.slot]],
    ["Raridade", raridades[item.raridade]],
    ["Onde aparece", itensSoDasTorres.has(chave) ? "Só nas torres de anime" : "Todas as torres"],
    [
      "Origem",
      origens.length
        ? origens.map((o) => `${o.inimigo.nome} (${o.torre.nome}) · ${Math.round(o.inimigo.chanceDeDrop * 100)}%`).slice(0, 3).join("; ")
        : "Recompensas, eventos e lojas",
    ],
    ["Preço na loja", Number.isFinite(precoNaLoja(chave)) ? precoNaLoja(chave) + " moedas" : "—"],
  ];
  return (
    `<div class="item-sheet r${item.raridade}${item.raridade >= 3 ? " brilho" : ""}"><div>${botao("fechar-ficha-indice", null, "← Voltar ao índice", "button secundario")}</div>` +
    `<div class="sheet-top">${arteDoItem(chave)}<div class="sheet-titulo"><div class="loot-selos">${seloDeRaridade(item.raridade)}` +
    `<span class="tag">${nomesDosSlots[item.slot]}</span></div><h2 tabindex="-1">${esc(item.nome)}</h2><small>${esc(item.obra)}</small></div></div>` +
    `<p class="sheet-descricao">${esc(item.descricao)}</p>` +
    `<dl class="facts">${fatos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` +
    habilidadesDoItem(item) +
    `</div>`
  );
}

export function telaDoIndice(estado: EstadoDaPartida, ui: EstadoDaInterface, aberto: string | null, voltar = "Voltar ao menu"): string {
  if (aberto && estado.colecao.includes(aberto)) return fichaDoIndice(aberto);
  const todas = Object.keys(catalogo);
  const obtidos = new Set(estado.colecao);
  const total = todas.length;
  const porObra = obrasDe(todas).map((obra) => {
    const daObra = todas.filter((c) => catalogo[c]?.obra === obra);
    return { obra, total: daObra.length, obtidos: daObra.filter((c) => obtidos.has(c)).length };
  });
  // As quatro obras das torres em destaque; as outras ficam num bloco que abre.
  const principais = ["One Piece", "Naruto", "Demon Slayer", "Dragon Ball"];
  const destaques = porObra.filter((o) => principais.includes(o.obra)).sort((a, b) => principais.indexOf(a.obra) - principais.indexOf(b.obra));
  const outras = porObra.filter((o) => !principais.includes(o.obra));
  const outrasObtidas = outras.reduce((soma, o) => soma + o.obtidos, 0);
  const outrasTotal = outras.reduce((soma, o) => soma + o.total, 0);
  const linhaDeObra = (o: { obra: string; total: number; obtidos: number }) =>
    `<li><span>${esc(o.obra)}</span><b>${o.obtidos}/${o.total}</b><div class="mastery" aria-hidden="true"><i style="width:${(100 * o.obtidos) / o.total}%"></i></div></li>`;
  const visiveis = ordenarItens(
    todas
      .filter((c) => ui.filtroObraIndice === "todas" || catalogo[c]?.obra === ui.filtroObraIndice)
      .filter((c) => ui.filtroRaridadeIndice === "todas" || String(catalogo[c]?.raridade) === ui.filtroRaridadeIndice)
      .filter((c) => (ui.filtroIndice === "obtidos" ? obtidos.has(c) : ui.filtroIndice === "faltando" ? !obtidos.has(c) : true))
      .map((chave) => ({ chave })),
    ui.ordem,
  );
  const cartas = visiveis
    .map(({ chave }) => {
      const item = catalogo[chave]!;
      if (!obtidos.has(chave))
        return (
          `<article class="carta-indice faltando r${item.raridade}" aria-label="Item não obtido: ${esc(raridades[item.raridade])} de ${esc(item.obra)}">` +
          `<div class="indice-arte" aria-hidden="true"><span class="item-art indice-oculto">?</span></div><strong>???</strong>` +
          `<small>${esc(item.obra)} · ${nomesDosSlots[item.slot]}</small>${seloDeRaridade(item.raridade)}</article>`
        );
      return botao(
        "ficha-indice",
        chave,
        `<div class="indice-arte">${arteDoItem(chave)}</div><strong>${esc(item.nome)}</strong>` +
          `<small>${esc(item.obra)} · ${nomesDosSlots[item.slot]}</small>${seloDeRaridade(item.raridade)}`,
        `carta-indice obtido r${item.raridade}`,
        false,
        `aria-label="${esc(item.nome)}, ${esc(raridades[item.raridade])}. Ver ficha"`,
      );
    })
    .join("");
  const abas = (
    [
      ["todos", "Todos"],
      ["obtidos", "Obtidos"],
      ["faltando", "Faltando"],
    ] as const
  )
    .map(([valor, rotulo]) =>
      botao("filtro-indice", valor, rotulo, "bag-tab", false, `aria-pressed="${ui.filtroIndice === valor}"`),
    )
    .join("");
  const percentual = Math.round((100 * obtidos.size) / total);
  const barraTotal =
    `<div class="indice-total"><div class="meter-label"><span>Progresso total</span><strong>${obtidos.size} / ${total} · ${percentual}%</strong></div>` +
    `<div class="mastery indice-progresso" role="progressbar" aria-label="Itens obtidos no total" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${obtidos.size}">` +
    `<i style="width:${(100 * obtidos.size) / total}%"></i></div></div>`;
  return (
    `<section class="indice-itens" aria-labelledby="titulo-indice">` +
    `<div class="bag-head"><div class="eyebrow">Coleção de todas as jornadas</div><div class="row"><h2 id="titulo-indice" tabindex="-1">Índice de itens</h2>${botao("fechar-indice", null, voltar, "button secundario")}</div>` +
    `<p>${obtidos.size} de ${total} itens obtidos (${percentual}%). Itens que você pega em qualquer torre ficam salvos aqui, mesmo depois de perder ou recomeçar.</p>` +
    barraTotal +
    `</div>` +
    `<div class="bag-body">` +
    `<ul class="indice-obras">${destaques.map(linhaDeObra).join("")}</ul>` +
    `<details class="indice-outras"><summary>Outros animes · ${outrasObtidas}/${outrasTotal}</summary><ul class="indice-obras">${outras.map(linhaDeObra).join("")}</ul></details>` +
    filtrosDeItens({ ...ui, filtroObra: ui.filtroObraIndice, filtroRaridade: ui.filtroRaridadeIndice }, obrasDe(todas)) +
    `<div class="bag-tabs" role="group" aria-label="Mostrar">${abas}</div>` +
    `<div class="bag-caption"><h3>${visiveis.length} ${visiveis.length === 1 ? "item" : "itens"}</h3></div>` +
    (cartas ? `<div class="grade-indice">${cartas}</div>` : `<div class="empty-bin"><b>Nada aqui</b>Nenhum item com estes filtros.</div>`) +
    `</div></section>`
  );
}
