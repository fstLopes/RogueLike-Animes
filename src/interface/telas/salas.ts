import { tiposDeSala } from "../../dados/andares.ts";
import { catalogo, nomesDosSlots, raridades } from "../../dados/catalogo.ts";
import { itensDoArsenal } from "../../dados/arsenal/index.ts";
import { andarDaTorre, idsDasTorres, rotasDaPartida, torreDe, torres } from "../../dados/torres.ts";
import type { EstadoDaPartida, TipoDeSala } from "../../dominio/tipos.ts";
import { dadosDoItem, precoNaLoja } from "../../motor/consultas.ts";
import { podeMelhorar, podeTreinar } from "../../motor/progressao.ts";
import { registroDaJornada } from "./lateral.ts";
import { arena, arteDoItem, botao, eclipse, esc } from "../html.ts";

/** Carta de item. Lendárias e Míticas recebem a classe `discovery` (revelação dourada ou rosa). */
export function carta(chave: string, acao: string, extra = "", desativada = false): string {
  const item = catalogo[chave];
  if (!item) return "";
  return botao(
    acao,
    chave,
    `<span class="carta-topo">${arteDoItem(chave)}<span class="selo-raridade">${raridades[item.raridade]}</span></span>` +
      `<strong>${esc(item.nome)}</strong><small>${esc(item.obra)} · ${nomesDosSlots[item.slot]}</small><p>${esc(item.descricao)}</p>${extra}`,
    `card carta-item r${item.raridade}${item.raridade >= 3 ? " discovery" : ""}`,
    desativada,
  );
}

export function revelacaoDoDrop(chave: string): string {
  const item = catalogo[chave];
  if (!item) return "";
  return (
    `<div data-arg="${esc(chave)}" class="headline-drop r${item.raridade}${item.raridade >= 3 ? " discovery" : ""}">` +
    `${arteDoItem(chave)}<div><div class="rarity-stamp">Drop exclusivo · ${raridades[item.raridade]}</div>` +
    `<strong>${esc(item.nome)}</strong><p>Guardado na mochila</p></div></div>`
  );
}

/** Painel que junta a descrição da sala com as opções do jogador. */
function escolhas(titulo: string, texto: string, opcoes: string, rodape = "", classe = ""): string {
  return (
    `<section class="escolhas ${classe}"><header class="escolhas-texto"><span class="eyebrow">${esc(titulo)}</span><p>${esc(texto)}</p></header>` +
    `<div class="cards">${opcoes}</div>${rodape ? `<div class="escolhas-rodape">${rodape}</div>` : ""}</section>`
  );
}

const ICONES_DE_SALA: Record<TipoDeSala, string> = { combate: "⚔", evento: "✦", loja: "◈", descanso: "☾", chefe: "♛" };

function maiorRecompensa(estado: EstadoDaPartida) {
  return [...estado.itens].sort((a, b) => dadosDoItem(b).raridade - dadosDoItem(a).raridade || b.id - a.id)[0];
}

function telaDeVitoria(estado: EstadoDaPartida): string {
  const total = estado.andar;
  const torre = torreDe(estado);
  const chefe = andarDaTorre(estado).inimigo.nome;
  // Saves da v1 terminavam no andar 10 da torre clássica: dá para seguir para o 11.
  const continuar = torre.id === "classica" && total === 10 ? botao("rota", "combate", "Continuar no andar 11", "button primary grande") : "";
  const destaque = maiorRecompensa(estado);
  const dados = destaque ? dadosDoItem(destaque) : null;
  const resumo =
    `<div class="resumo-item"><small>Andares concluídos</small><strong>${total}<span>/${total}</span></strong></div>` +
    `<div class="resumo-item"><small>Nível final</small><strong>${estado.nivel}</strong></div>` +
    `<div class="resumo-item ouro"><small>Moedas</small><strong>${estado.moedas}</strong></div>` +
    (destaque && dados
      ? `<div class="resumo-item destaque r${dados.raridade}"><small>Recompensa de destaque</small><div class="resumo-recompensa">${arteDoItem(destaque.chave)}` +
        `<div><strong>${esc(dados.nome)}</strong><span class="selo-raridade">${raridades[dados.raridade]}</span></div></div></div>`
      : "");
  const historico = estado.historico
    .map(
      (h) =>
        `<li class="${h.tipo === "chefe" ? "chefe" : ""}"><span class="historico-andar">${h.andar}</span>` +
        `<span class="historico-sala"><span aria-hidden="true">${ICONES_DE_SALA[h.tipo]}</span> ${tiposDeSala[h.tipo].nome}</span></li>`,
    )
    .join("");
  return (
    `<section class="tela-final vitoria" aria-labelledby="titulo-final">` +
    `<div class="final-cena" aria-hidden="true"><div class="linhas-velocidade"></div>${eclipse(200, "girando")}<div class="faiscas"></div></div>` +
    `<div class="final-texto"><span class="eyebrow">${esc(torre.nome)} · ${total} andares concluídos</span>` +
    `<h2 id="titulo-final" class="titulo-impacto" tabindex="-1">Torre conquistada</h2>` +
    `<p>Você derrotou ${esc(chefe)} e terminou a jornada no nível ${estado.nivel}.</p></div>` +
    `<div class="resumo" aria-label="Resumo da jornada">${resumo}</div>` +
    `<div class="acoes-finais">${continuar}${botao("escolher-torre", null, "Escolher outra torre", continuar ? "button secundario grande" : "button primary grande")}${botao("iniciar", torre.id, "Subir de novo", "button secundario grande")}${botao("mochila", null, "Ver mochila", "button secundario grande")}</div>` +
    `<section class="historico" aria-label="Histórico da jornada"><div class="painel-cabecalho"><h3>Histórico da jornada</h3><small>${estado.historico.length} salas</small></div>` +
    `<ol class="historico-lista">${historico}</ol></section>` +
    registroDaJornada(estado) +
    `</section>`
  );
}

function telaDeDerrota(estado: EstadoDaPartida): string {
  return (
    `<section class="tela-final derrota" aria-labelledby="titulo-final">` +
    `<div class="final-cena" aria-hidden="true">${eclipse(120)}</div>` +
    `<div class="final-texto"><span class="eyebrow">${esc(torreDe(estado).nome)} · Andar ${estado.andar} · ${esc(andarDaTorre(estado).inimigo.nome)}</span>` +
    `<h2 id="titulo-final" class="titulo-impacto" tabindex="-1">Fim da jornada</h2>` +
    `<p>Você chegou ao ${estado.andar}º andar, no nível ${estado.nivel}. A próxima subida começa no 1º andar com a mochila vazia.</p></div>` +
    `<div class="acoes-finais">${botao("iniciar", estado.torre, "Tentar de novo", "button primary grande")}${botao("escolher-torre", null, "Escolher outra torre", "button secundario grande")}</div>` +
    `</section>`
  );
}

/** Carta de uma torre na tela inicial. */
function cartaDaTorre(id: (typeof idsDasTorres)[number]): string {
  const t = torres[id];
  const chefes = t.andares.filter((a) => a.chefeDoArco).map((a) => a.inimigo.nome);
  return botao(
    "iniciar",
    id,
    `<span class="torre-simbolo" aria-hidden="true">${esc(t.simbolo)}</span>` +
      `<strong>${esc(t.nome)}</strong>` +
      `<small>${t.total} andares · ${t.regioes.length} ${t.regioes.length === 4 ? "regiões" : "arcos"} · nível até ${t.nivelMaximo}</small>` +
      `<p>${esc(t.descricao)}</p>` +
      `<span class="torre-chefes" aria-label="Chefes">${chefes.map((c) => `<span>${esc(c)}</span>`).join("")}</span>` +
      `<span class="torre-subir" aria-hidden="true">Subir ›</span>`,
    `card carta-torre torre-${id}`,
    false,
    `style="--cor-torre:${t.cor}" aria-label="${esc(t.nome)}: iniciar jornada"`,
  );
}

/** A jornada salva ainda pode continuar (não terminou em vitória ou derrota). */
export function jornadaEmAndamento(estado: EstadoDaPartida): boolean {
  return !["titulo", "vitoria", "derrota"].includes(estado.tela);
}

function cartaDeContinuar(estado: EstadoDaPartida): string {
  const torre = torreDe(estado);
  return botao(
    "continuar-jornada",
    null,
    `<span class="torre-simbolo" aria-hidden="true">${esc(torre.simbolo)}</span>` +
      `<span class="continuar-texto"><small>Jornada salva</small><strong>Continuar · ${esc(torre.nome)}</strong>` +
      `<span>Andar ${estado.andar} de ${torre.total} · nível ${estado.nivel} · ${estado.itens.length} itens</span></span>` +
      `<span class="torre-subir" aria-hidden="true">Continuar ›</span>`,
    "card carta-continuar",
    false,
    `style="--cor-torre:${torre.cor}"`,
  );
}

/** Menu inicial: escolha de torre e, se houver, a jornada salva para continuar. */
export function telaDoMenu(estado: EstadoDaPartida): string {
  const deAnime = idsDasTorres.filter((id) => id !== "classica");
  const continuar = jornadaEmAndamento(estado);
  return (
    `<section class="tela-final titulo" aria-labelledby="titulo-final">` +
    `<div class="final-cena" aria-hidden="true"><div class="linhas-velocidade"></div>${eclipse(170, "girando")}</div>` +
    `<div class="final-texto"><span class="eyebrow">Roguelike por turnos</span><h2 id="titulo-final" class="titulo-impacto" tabindex="-1">Torre do Eclipse</h2>` +
    `<p>Escolha uma torre. Cada anime tem a sua: 50 andares em 5 arcos, com um chefe a cada 10.</p></div>` +
    (continuar ? `<div class="escolha-de-torre">${cartaDeContinuar(estado)}</div>` : "") +
    `<div class="escolha-de-torre" role="group" aria-label="${continuar ? "Começar uma jornada nova" : "Escolha a torre"}">` +
    (continuar ? `<span class="eyebrow centro">Ou comece uma jornada nova</span>` : "") +
    `<div class="torres-anime">${deAnime.map(cartaDaTorre).join("")}</div>` +
    `<div class="torre-classica">${cartaDaTorre("classica")}</div></div>` +
    `<div class="acoes-menu">${botao(
      "abrir-indice",
      null,
      `<span aria-hidden="true">▦</span> Índice de itens <b>${estado.colecao.filter((c) => catalogo[c]).length}/${Object.keys(catalogo).length}</b>`,
      "button secundario grande botao-indice",
    )}</div>` +
    `<ul class="fatos-titulo"><li><strong>${idsDasTorres.length}</strong> torres</li><li><strong>${deAnime.length * 50 + torres.classica.total}</strong> andares</li><li><strong>${Object.keys(catalogo).length}</strong> itens</li><li><strong>${itensDoArsenal.length}</strong> novos nas torres de anime</li></ul>` +
    `<p class="help centro">Você começa sem equipamento. No modo Normal, vida e energia são restauradas antes de cada luta. Nas torres de anime, os itens daquele anime aparecem com mais frequência.</p>` +
    `</section>`
  );
}

export function telaDeSala(estado: EstadoDaPartida): string {
  const sala = estado.sala;
  const regiao = andarDaTorre(estado).regiao;
  // O cenário da região vai como variante da arena (a névoa do País das Ondas é "mist").
  const nevoa = false;
  const cenario = (classe: string) => classe + (regiao.tema ? " " + regiao.tema : "");
  switch (estado.tela) {
    case "recompensa": {
      const itens = sala.itens ?? [];
      return (
        arena(
          "Andar " + estado.andar,
          "Vitória",
          `+${sala.xpGanho ?? 0} XP · +${sala.moedas ?? 0} moedas`,
          "✦",
          nevoa,
          "",
          cenario("sala-recompensa"),
        ) +
        `<div class="main-content">${sala.drop ? revelacaoDoDrop(sala.drop) : ""}` +
        (itens.length
          ? escolhas(
              "Escolha uma recompensa",
              "Leve um destes itens para a mochila. Os outros ficam para trás.",
              itens.map((c) => carta(c, "pegar")).join(""),
            )
          : `<div>${botao("continuar", null, "Continuar a jornada", "button primary")}</div>`) +
        `</div>`
      );
    }
    case "rota":
      return (
        arena(`Andar ${estado.andar} concluído`, "Escolha a rota", "Próximo andar · " + (estado.andar + 1), "✧", nevoa, "", cenario("sala-rota")) +
        `<div class="main-content">` +
        escolhas(
          "Bifurcação",
          rotasDaPartida(estado).length > 1
            ? "Dois caminhos levam ao próximo andar. Escolha um."
            : "Só há um caminho para o próximo andar.",
          rotasDaPartida(estado)
            .map((tipo) => {
              const t = tiposDeSala[tipo];
              return botao(
                "rota",
                tipo,
                `<span class="rota-icone" aria-hidden="true">${t.icone}</span><strong>${t.nome}</strong><p>${t.dica}</p>`,
                `card carta-rota rota-${tipo}`,
              );
            })
            .join(""),
        ) +
        `</div>`
      );
    case "evento":
      return (
        arena(
          `Andar ${estado.andar} · Evento`,
          regiao.evento,
          "Escolha um item encontrado ou fique com as moedas.",
          "✦",
          nevoa,
          "",
          cenario("sala-evento"),
        ) +
        `<div class="main-content">` +
        escolhas(
          "O que aconteceu",
          regiao.historias.evento,
          (sala.itens ?? []).map((c) => carta(c, "pegar")).join(""),
          botao("moedas-evento", null, "Ficar com +18 moedas", "button"),
          "acento-evento",
        ) +
        `</div>`
      );
    case "loja": {
      const cartas = (sala.itens ?? [])
        .map((c) => {
          const falta = precoNaLoja(c) - estado.moedas;
          return carta(
            c,
            "comprar",
            `<span class="preco${falta > 0 ? " caro" : ""}">${precoNaLoja(c)} moedas${falta > 0 ? " · faltam " + falta : ""}</span>`,
            falta > 0,
          );
        })
        .join("");
      return (
        arena(`Andar ${estado.andar} · Loja`, "Mercador da torre", `Sua bolsa tem ${estado.moedas} moedas.`, "◈", nevoa, "", cenario("sala-loja")) +
        `<div class="main-content">` +
        escolhas(
          "Encontro com o mercador",
          regiao.historias.loja,
          cartas || '<p class="soft">Estoque esgotado.</p>',
          `<span class="bolsa">Bolsa: <strong>${estado.moedas} moedas</strong></span>${botao("sair-loja", null, "Sair da loja", "button primary")}`,
          "acento-loja",
        ) +
        `</div>`
      );
    }
    case "descanso":
      return (
        arena(`Andar ${estado.andar} · Descanso`, "Acampamento", "Escolha um benefício antes de seguir.", "☾", nevoa, "", cenario("sala-descanso")) +
        `<div class="main-content">` +
        escolhas(
          "Pausa na subida",
          regiao.historias.descanso,
          estado.itens
            .filter((item) => item.slot !== "consumivel")
            .map((item) => {
              const d = dadosDoItem(item);
              return (
                `<article class="card carta-descanso r${d.raridade}"><span class="carta-topo">${arteDoItem(item.chave)}<span class="selo-raridade">${raridades[d.raridade]}</span></span>` +
                `<strong>${esc(d.nome)}${item.melhoria ? " +" + item.melhoria : ""}</strong>` +
                `<div class="carta-botoes">${podeMelhorar(item) ? botao("melhorar", item.id, "Melhorar · +1") : ""}` +
                `${podeTreinar(item) ? botao("treinar", item.id, "Treinar · +4 maestria") : ""}</div></article>`
              );
            })
            .join("") || '<p class="soft">Nenhum equipamento para melhorar ainda.</p>',
          botao("moedas-descanso", null, "Descansar e ganhar +8 moedas", "button"),
          "acento-descanso",
        ) +
        `</div>`
      );
    case "vitoria":
      return telaDeVitoria(estado);
    case "derrota":
      return telaDeDerrota(estado);
    default:
      return telaDoMenu(estado);
  }
}
