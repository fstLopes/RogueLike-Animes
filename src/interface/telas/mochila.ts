import { nomesDosAtributos } from "../../dados/andares.ts";
import { catalogo, exclusivos, nomesDosSlots, raridades, slotsDeEquipamento } from "../../dados/catalogo.ts";
import { itensSoDasTorres } from "../../dados/arsenal/index.ts";
import { origensDoDrop } from "../../dados/torres.ts";
import type { EstadoDaPartida, ItemDoInventario } from "../../dominio/tipos.ts";
import {
  SLOTS_COM_MAESTRIA,
  SLOTS_DE_ARMADURA,
  dadosDoItem,
  danoDaMelhoria,
  equipadosNoSlot,
  espacosDoSlot,
  estaEquipado,
  itemPorId,
  maestria,
  podeUsar,
  precoNaLoja,
} from "../../motor/consultas.ts";
import { regras } from "../../motor/regras.ts";
import { abasDaMochila, type EstadoDaInterface } from "../estado-da-interface.ts";
import { arteDoItem, botao, esc, seloDeRaridade } from "../html.ts";
import { habilidadesDoItem } from "./habilidades.ts";

const ATRIBUTOS_COMPARADOS = [
  ["atk", "Ataque", ""],
  ["def", "Defesa", ""],
  ["res", "Resistência", ""],
  ["guarda", "Guarda", ""],
  ["barreira", "Barreira", ""],
  ["contra", "Contra-ataque", ""],
  ["critico", "Crítico", "%"],
  ["esquiva", "Esquiva", "%"],
  ["regeneracao", "Regeneração", "/turno"],
] as const;

/** Números do item que entram na comparação (a defesa da melhoria conta nas armaduras). */
function valoresDoItem(item: ItemDoInventario): Record<string, number> {
  const e = dadosDoItem(item).efeitos;
  const valores: Record<string, number> = {};
  for (const [chave] of ATRIBUTOS_COMPARADOS) valores[chave] = Number(e[chave] ?? 0);
  if ((SLOTS_DE_ARMADURA as readonly string[]).includes(item.slot)) valores.def = (valores.def ?? 0) + item.melhoria * 2;
  return valores;
}

/** Comparação com o que está equipado no mesmo espaço. */
function comparacao(estado: EstadoDaPartida, item: ItemDoInventario): string {
  if (item.slot === "consumivel") return "";
  if (estaEquipado(estado, item)) return `<section class="comparacao"><h3>Comparação</h3><p class="help">Este item já está equipado.</p></section>`;
  const slot = item.slot;
  const equipados = equipadosNoSlot(estado, slot);
  const livre = equipados.length < espacosDoSlot(slot);
  if (livre)
    return (
      `<section class="comparacao"><h3>Comparação</h3><p class="comparacao-livre"><span aria-hidden="true">＋</span> Há espaço livre em ${esc(nomesDosSlots[slot])}: equipar soma tudo, sem trocar nada.</p></section>`
    );
  const este = valoresDoItem(item);
  // Com vários espaços (poderes, passivas), compara com o item mais fraco, que seria trocado.
  const alvo = [...equipados].sort((a, b) => soma(valoresDoItem(a)) - soma(valoresDoItem(b)))[0];
  if (!alvo) return "";
  const outro = valoresDoItem(alvo);
  const linhas = ATRIBUTOS_COMPARADOS.filter(([chave]) => (este[chave] ?? 0) || (outro[chave] ?? 0))
    .map(([chave, rotulo, unidade]) => {
      const a = este[chave] ?? 0;
      const b = outro[chave] ?? 0;
      const d = a - b;
      const classe = d > 0 ? "melhor" : d < 0 ? "pior" : "igual";
      const sinal = d > 0 ? `▲ +${d}` : d < 0 ? `▼ ${d}` : "=";
      return `<tr class="${classe}"><th scope="row">${rotulo}</th><td>${a}${unidade}</td><td>${b}${unidade}</td><td><span class="delta">${sinal}</span></td></tr>`;
    })
    .join("");
  return (
    `<section class="comparacao"><h3>Comparação</h3>` +
    `<div class="comparacao-alvo">${arteDoItem(alvo.chave, "mini")}<span>Contra <strong>${esc(dadosDoItem(alvo).nome)}</strong> (equipado)</span></div>` +
    (linhas
      ? `<table><thead><tr><th scope="col">Atributo</th><th scope="col">Este</th><th scope="col">Equipado</th><th scope="col">Diferença</th></tr></thead><tbody>${linhas}</tbody></table>`
      : `<p class="help">Nenhum dos dois tem atributos numéricos; compare as habilidades abaixo.</p>`) +
    `</section>`
  );
}

function soma(valores: Record<string, number>): number {
  return Object.values(valores).reduce((t, v) => t + v, 0);
}

function textoDaMelhoria(item: ItemDoInventario): string {
  if (item.slot === "consumivel" || item.slot === "passiva") return "Não melhora";
  if (item.slot !== "arma" && item.slot !== "poder") return `+${item.melhoria} · +${item.melhoria * 2} de defesa`;
  const e = dadosDoItem(item).efeitos;
  const base = e.golpe?.dano ?? e.habilidade?.dano ?? 0;
  const maximo = regras().melhoriaMaxima;
  return `+${Math.min(item.melhoria, maximo)}${Number.isFinite(maximo) ? "/" + maximo : ""} · +${danoDaMelhoria(item, base)} de dano`;
}

function fichaDoItem(estado: EstadoDaPartida, item: ItemDoInventario): string {
  const { nome, obra, slot, raridade, descricao, efeitos: e } = dadosDoItem(item);
  const nivel = maestria(item);
  const ativo = estaEquipado(estado, item);
  const origens = origensDoDrop(item.chave);
  const origem = origens[0]?.inimigo;
  const fatos: [string, string][] = [
    ["Anime", obra],
    ["Categoria", nomesDosSlots[slot]],
    ["Raridade", raridades[raridade]],
    ["Estado", ativo ? "Equipado" : "Na mochila"],
    ["Melhoria", textoDaMelhoria(item)],
    [
      "Origem",
      origem
        ? origens.map((o) => `${o.inimigo.nome} (${o.torre.nome}) · ${Math.round(o.inimigo.chanceDeDrop * 100)}%`).slice(0, 3).join("; ")
        : item.chave === "leopard"
          ? "Evento do 2º andar ou sorteio geral"
          : "Recompensas, eventos e lojas da torre",
    ],
    [
      "Onde aparece",
      itensSoDasTorres.has(item.chave) ? "Só nas torres de anime" : "Todas as torres",
    ],
  ];
  if (!exclusivos.has(item.chave)) fatos.push(["Preço na loja", precoNaLoja(item.chave) + " moedas"]);
  if (SLOTS_COM_MAESTRIA.includes(slot)) {
    fatos.push(["Maestria", nivel + " · " + item.xp + "/15 XP"], ["Próximo marco", nivel === 3 ? "Concluída" : [3, 7, 15][nivel] + " XP"]);
  }
  for (const [chave, rotulo] of Object.entries(nomesDosAtributos) as [keyof typeof nomesDosAtributos, string][]) {
    const valor = e[chave];
    if (valor) fatos.push([rotulo, "+" + valor]);
  }
  if ((SLOTS_DE_ARMADURA as readonly string[]).includes(slot) && item.melhoria) fatos.push(["Defesa da melhoria", "+" + item.melhoria * 2]);

  if (e.exige)
    fatos.push(["Poder exigido", (catalogo[e.exige]?.nome ?? e.exige) + (podeUsar(estado, item) ? " · equipado" : " · falta equipar")]);
  const usos = e.cura || e.carga ? `<section><h3>Uso</h3><ul class="moves"><li>Um uso · recupera ${e.cura ?? 0} PV e ${e.carga ?? 0} de energia.</li></ul></section>` : "";

  return (
    `<div class="item-sheet r${raridade}${raridade >= 3 ? " brilho" : ""}"><div>${botao("fechar-ficha", null, "← Voltar à mochila", "button secundario")}</div>` +
    `<div class="sheet-top">${arteDoItem(item.chave)}<div class="sheet-titulo"><div class="loot-selos">${seloDeRaridade(raridade)}` +
    `<span class="tag">${nomesDosSlots[slot]}</span>${ativo ? '<span class="worn">✓ Equipado</span>' : ""}</div>` +
    `<h2 tabindex="-1">${esc(nome)}</h2><small>${esc(obra)}</small></div></div><p class="sheet-descricao">${esc(descricao)}</p>` +
    `<dl class="facts">${fatos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>` +
    comparacao(estado, item) +
    habilidadesDoItem(dadosDoItem(item), item, estado) +
    usos +
    (slot === "consumivel"
      ? ""
      : botao("equipar", item.id, ativo ? "Retirar equipamento" : "Equipar", "button primary", estado.tela === "combate")) +
    `</div>`
  );
}

/** Faixa com os espaços de equipamento: ocupados (com a arte) e livres. */
function espacosEquipados(estado: EstadoDaPartida): string {
  const blocos = slotsDeEquipamento
    .map((slot) => {
      const itens = equipadosNoSlot(estado, slot);
      const vagas = espacosDoSlot(slot);
      const celulas = Array.from({ length: vagas }, (_, i) => {
        const item = itens[i];
        if (!item) return `<span class="espaco vazio" aria-label="${esc(nomesDosSlots[slot])}: vazio"></span>`;
        const d = dadosDoItem(item);
        return `<button type="button" class="espaco r${d.raridade}" data-acao="inspecionar" data-arg="${item.id}" aria-label="${esc(nomesDosSlots[slot])}: ${esc(d.nome)}" title="${esc(d.nome)}">${arteDoItem(item.chave, "mini")}</button>`;
      }).join("");
      return `<div class="grupo-espaco"><small>${esc(nomesDosSlots[slot])} <b>${itens.length}/${vagas}</b></small><div class="celulas">${celulas}</div></div>`;
    })
    .join("");
  return `<section class="espacos-equipados" aria-label="Espaços de equipamento">${blocos}</section>`;
}

/** Ordena por raridade (maior → menor ou o contrário); empates ficam na ordem de chegada. */
export function ordenarItens<T extends { chave: string }>(itens: T[], ordem: EstadoDaInterface["ordem"]): T[] {
  if (ordem === "chegada") return [...itens];
  const sinal = ordem === "raridade-desc" ? -1 : 1;
  return itens
    .map((item, i) => ({ item, i }))
    .sort((a, b) => sinal * ((catalogo[a.item.chave]?.raridade ?? 0) - (catalogo[b.item.chave]?.raridade ?? 0)) || a.i - b.i)
    .map(({ item }) => item);
}

/** Animes presentes numa lista de chaves, em ordem alfabética. */
export function obrasDe(chaves: string[]): string[] {
  return [...new Set(chaves.map((c) => catalogo[c]?.obra).filter((o): o is string => !!o))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/** Filtros de anime e raridade e a ordem (mochila e índice usam os mesmos). */
export function filtrosDeItens(ui: EstadoDaInterface, obras: string[]): string {
  const opcao = (valor: string, rotulo: string, atual: string) =>
    `<option value="${esc(valor)}"${valor === atual ? " selected" : ""}>${esc(rotulo)}</option>`;
  return (
    `<div class="filtros-itens" role="group" aria-label="Filtrar e ordenar">` +
    `<label><span>Anime</span><select data-acao="filtro-obra">${opcao("todas", "Todos os animes", ui.filtroObra)}${obras.map((o) => opcao(o, o, ui.filtroObra)).join("")}</select></label>` +
    `<label><span>Raridade</span><select data-acao="filtro-raridade">${opcao("todas", "Todas", ui.filtroRaridade)}${raridades.map((r, i) => opcao(String(i), r, ui.filtroRaridade)).join("")}</select></label>` +
    `<label><span>Ordem</span><select data-acao="ordem-itens">${opcao("raridade-desc", "Maior raridade primeiro", ui.ordem)}${opcao("raridade-asc", "Menor raridade primeiro", ui.ordem)}${opcao("chegada", "Ordem de chegada", ui.ordem)}</select></label>` +
    (ui.filtroObra !== "todas" || ui.filtroRaridade !== "todas" ? botao("limpar-filtros", null, "Limpar filtros", "button secundario limpar-filtros") : "") +
    `</div>`
  );
}

export function telaDaMochila(estado: EstadoDaPartida, ui: EstadoDaInterface): string {
  const inspecionado = itemPorId(estado, ui.inspecionado);
  if (inspecionado) return fichaDoItem(estado, inspecionado);
  const nota =
    estado.tela === "combate"
      ? "Consulta durante o combate. Equipe os itens entre as lutas."
      : "Escolha o equipamento para a próxima luta.";
  const aba = ui.abaDaMochila;
  // Um filtro de anime que não existe mais na mochila (outra jornada) não esconde nada.
  const obras = obrasDe(estado.itens.map((i) => i.chave));
  if (ui.filtroObra !== "todas" && !obras.includes(ui.filtroObra)) ui = { ...ui, filtroObra: "todas" };
  const passaNoFiltro = (item: ItemDoInventario) => {
    const d = dadosDoItem(item);
    return (ui.filtroObra === "todas" || d.obra === ui.filtroObra) && (ui.filtroRaridade === "todas" || String(d.raridade) === ui.filtroRaridade);
  };
  const filtrados = ordenarItens(estado.itens.filter(passaNoFiltro), ui.ordem);
  const visiveis = filtrados.filter((item) => aba === "todos" || item.slot === aba);
  const abas = Object.entries(abasDaMochila)
    .map(([chave, [rotulo]]) => {
      const selecionada = chave === aba;
      const quantidade = chave === "todos" ? filtrados.length : filtrados.filter((i) => i.slot === chave).length;
      return `<button type="button" role="tab" class="bag-tab" id="aba-${chave}" aria-controls="painel-mochila" aria-selected="${selecionada}" tabindex="${selecionada ? 0 : -1}" data-acao="aba-mochila" data-arg="${chave}">${rotulo} <b>${quantidade}</b></button>`;
    })
    .join("");
  const cartas = visiveis
    .map((item) => {
      const { nome, obra, slot, raridade, descricao, efeitos: e } = dadosDoItem(item);
      const ativo = estaEquipado(estado, item);
      const progresso = SLOTS_COM_MAESTRIA.includes(slot)
        ? `<div><small>Maestria ${maestria(item)} · ${item.xp}/15</small><div class="mastery"><i style="width:${(100 * item.xp) / 15}%"></i></div></div>`
        : "";
      const requisito = e.exige ? `<p>Exige ${esc(catalogo[e.exige]?.nome)} equipado.</p>` : "";
      return (
        `<article class="loot inspect-card r${raridade}${raridade >= 3 ? " brilho" : ""}${ativo ? " equipado" : ""}">` +
        `<button type="button" class="inspect-link" data-acao="inspecionar" data-arg="${item.id}" aria-label="Ver ficha de ${esc(nome)}"></button>` +
        `<div class="loot-top">${arteDoItem(item.chave)}<div class="loot-selos">${seloDeRaridade(raridade)}` +
        `${ativo ? '<span class="worn">✓ Equipado</span>' : ""}</div></div>` +
        `<div class="loot-nome"><h3>${esc(nome)}${item.melhoria ? ` <span class="melhoria">+${item.melhoria}</span>` : ""}</h3><small>${esc(obra)} · ${nomesDosSlots[slot]}</small></div>` +
        `<p>${esc(descricao)}</p>${progresso}${requisito}<small class="ver-ficha" aria-hidden="true">Ver ficha ↗</small>` +
        `<footer>${slot === "consumivel" ? "<small>Use no menu de combate</small>" : botao("equipar", item.id, ativo ? "Retirar" : "Equipar", ativo ? "button secundario" : "button", estado.tela === "combate")}</footer></article>`
      );
    })
    .join("");
  const filtrando = ui.filtroObra !== "todas" || ui.filtroRaridade !== "todas";
  const vazio = !estado.itens.length
    ? "Vença uma luta para escolher sua primeira recompensa."
    : filtrando
      ? "Nenhum item com estes filtros."
      : "Você ainda não encontrou itens deste tipo.";
  const podeEquiparMelhores =
    estado.tela !== "combate" && estado.itens.some((i) => (slotsDeEquipamento as readonly string[]).includes(i.slot));
  const tituloDaAba = abasDaMochila[aba]?.[0] ?? "Todos";
  return (
    `<div class="bag-head"><div class="eyebrow">Equipamentos · Andar ${estado.andar}</div><div class="row"><h2 tabindex="-1">Mochila</h2>${botao("mochila", null, "Voltar à jornada", "button secundario")}</div><p>${nota}</p></div>` +
    `<div class="bag-body"><div class="bag-tools">${botao("equipar-melhores", null, `<span aria-hidden="true">✦</span> Equipar melhores`, "button primary destaque-equipar", !podeEquiparMelhores)}<small>Equilibra ataque, defesa e formas disponíveis.</small></div>` +
    espacosEquipados(estado) +
    filtrosDeItens(ui, obras) +
    `<div class="bag-tabs" role="tablist" aria-label="Tipos de item">${abas}</div>` +
    `<section role="tabpanel" tabindex="0" id="painel-mochila" aria-labelledby="aba-${aba}"><div class="bag-caption"><h3>${tituloDaAba}</h3><small>${visiveis.length}${visiveis.length === 1 ? " item" : " itens"}</small></div>` +
    (cartas
      ? `<div class="bag-grid">${cartas}</div>`
      : `<div class="empty-bin"><b>${estado.itens.length ? "Aba vazia" : "Mochila vazia"}</b>${vazio}</div>`) +
    `</section></div>`
  );
}
