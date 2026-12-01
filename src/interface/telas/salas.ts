import { tiposDeSala } from "../../dados/andares.ts";
import { retratoDoAndar } from "../../dados/icones-ilustrados.ts";
import { NOMES_DE_SALA, iconeDeSala, type TipoVisualDeSala } from "../icones-de-sala.ts";
import { catalogo, nomesDosSlots, raridades } from "../../dados/catalogo.ts";
import { itensDoArsenal } from "../../dados/arsenal/index.ts";
import { andarDaTorre, idsDasTorres, rotasDaPartida, salasDoAndar as salasPrevistas, torreDe, torres } from "../../dados/torres.ts";
import type { EstadoDaPartida, ItemDoInventario, TipoDeSala } from "../../dominio/tipos.ts";
import { dadosDoItem, danoDaMelhoria, precoNaLoja } from "../../motor/consultas.ts";
import { regras } from "../../motor/regras.ts";
import { podeMelhorar, podeTreinar } from "../../motor/progressao.ts";
import { registroDaJornada } from "./lateral.ts";
import { arena, arteDoItem, botao, eclipse, esc, seloDeRaridade } from "../html.ts";

/** Carta de item. Lendárias e Míticas recebem a classe `discovery` (revelação dourada ou rosa). */
export function carta(chave: string, acao: string, extra = "", desativada = false): string {
  const item = catalogo[chave];
  if (!item) return "";
  return botao(
    acao,
    chave,
    `<span class="carta-topo">${arteDoItem(chave)}${seloDeRaridade(item.raridade)}</span>` +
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

/** O que a próxima melhoria faz (e o limite, em armas e poderes). */
function efeitoDaMelhoria(item: ItemDoInventario): string {
  if (item.slot === "passiva") return "Passivas não são melhoradas";
  if (item.slot !== "arma" && item.slot !== "poder") return `Melhoria +${item.melhoria} · cada nível dá +2 de defesa`;
  const e = dadosDoItem(item).efeitos;
  const base = e.golpe?.dano ?? e.habilidade?.dano ?? 0;
  const maximo = regras().melhoriaMaxima;
  const limite = Number.isFinite(maximo) ? `/${maximo}` : "";
  if (!podeMelhorar(item)) return `Melhoria +${Math.min(item.melhoria, maximo)}${limite} · no máximo (+${danoDaMelhoria(item, base)} de dano)`;
  const depois = danoDaMelhoria({ ...item, melhoria: item.melhoria + 1 }, base);
  return `Melhoria +${item.melhoria}${limite} · próxima: +${depois - danoDaMelhoria(item, base)} de dano (25% do dano base ${base})`;
}

/** Tipo visual de uma sala: o "chefe" do 5º andar de um arco de 10 é a elite. */
function tipoVisualDaSala(estado: EstadoDaPartida, andar: number, tipo: TipoDeSala): TipoVisualDeSala {
  if (tipo !== "chefe") return tipo;
  const dados = torreDe(estado).andares[andar - 1];
  return dados && dados.chefe && !dados.chefeDoArco ? "elite" : "chefe";
}

/**
 * Mapa do arco atual: andares já vencidos, a posição do jogador, as rotas que
 * dá para escolher agora e, esmaecidos, os andares seguintes.
 */
function mapaDoArco(estado: EstadoDaPartida): string {
  const torre = torreDe(estado);
  const porRegiao = torre.total / torre.regioes.length;
  const proximo = estado.andar + 1;
  const inicio = Math.floor((Math.min(proximo, torre.total) - 1) / porRegiao) * porRegiao + 1;
  const fim = Math.min(torre.total, inicio + porRegiao - 1);
  const nos: string[] = [];
  for (let andar = inicio; andar <= fim; andar++) {
    const salas = andar === proximo ? rotasDaPartida(estado) : salasPrevistas(andar);
    const tipos = salas.map((t) => tipoVisualDaSala(estado, andar, t));
    const estadoDoNo = andar < estado.andar ? "feito" : andar === estado.andar ? "atual" : andar === proximo ? "aberto" : "futuro";
    const rotulo =
      estadoDoNo === "atual"
        ? `Andar ${andar}: você está aqui`
        : estadoDoNo === "aberto"
          ? `Andar ${andar}: escolha entre ${tipos.map((t) => NOMES_DE_SALA[t]).join(" ou ")}`
          : estadoDoNo === "feito"
            ? `Andar ${andar}: concluído`
            : `Andar ${andar}: ${tipos.map((t) => NOMES_DE_SALA[t]).join(" ou ")} (ainda bloqueado)`;
    nos.push(
      `<li class="no-mapa ${estadoDoNo}${tipos.includes("chefe") ? " no-chefe" : tipos.includes("elite") ? " no-elite" : ""}" aria-label="${esc(rotulo)}"${estadoDoNo === "atual" ? ' aria-current="step"' : ""}>` +
        `<span class="no-icones">${estadoDoNo === "feito" ? '<span class="no-feito" aria-hidden="true">✓</span>' : tipos.map((t) => iconeDeSala(t)).join("")}</span>` +
        `<span class="no-andar" aria-hidden="true">${andar}</span>` +
        (estadoDoNo === "atual" ? `<span class="no-voce" aria-hidden="true">Você</span>` : "") +
        `</li>`,
    );
  }
  const regiao = torre.regioes[Math.floor((inicio - 1) / porRegiao)];
  return (
    `<nav class="mapa-arco" aria-label="Mapa de ${esc(regiao?.nome ?? "arco")}"><div class="mapa-titulo"><span>${esc(regiao?.nome ?? "")}</span><small>Andares ${inicio}–${fim}</small></div>` +
    `<ol>${nos.join("")}</ol>` +
    `<div class="mapa-legenda" aria-hidden="true">${(["combate", "elite", "chefe", "evento", "loja", "descanso"] as const)
      .map((t) => `<span>${iconeDeSala(t)}${NOMES_DE_SALA[t]}</span>`)
      .join("")}</div></nav>`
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
        `<div><strong>${esc(dados.nome)}</strong>${seloDeRaridade(dados.raridade)}</div></div></div>`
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
  const chefeFinal = id === "classica" ? undefined : retratoDoAndar(id, t.total);
  return botao(
    "iniciar",
    id,
    (chefeFinal ? `<img class="torre-retrato" src="${esc(chefeFinal)}" alt="" width="96" height="96" loading="lazy" decoding="async">` : "") +
      `<span class="torre-simbolo" aria-hidden="true">${esc(t.simbolo)}</span>` +
      `<strong>${esc(t.nome)}</strong>` +
      `<small>${t.total} andares · ${t.regioes.length} ${t.regioes.length === 4 ? "regiões" : "arcos"} · nível até ${t.nivelMaximo}</small>` +
      `<p>${esc(t.descricao)}</p>` +
      `<span class="torre-chefes" aria-label="Chefes">${chefes.map((c) => `<span>${esc(c)}</span>`).join("")}</span>` +
      `<span class="torre-subir" aria-hidden="true">Subir ›</span>`,
    `card carta-torre torre-${id}`,
    false,
    `data-torre="${id}" aria-label="${esc(t.nome)}: iniciar jornada"`,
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
    `data-torre="${estado.torre}"`,
  );
}

/** Menu inicial: escolha de torre e, se houver, a jornada salva para continuar. */
export function telaDoMenu(estado: EstadoDaPartida): string {
  const deAnime = idsDasTorres.filter((id) => id !== "classica");
  const continuar = jornadaEmAndamento(estado);
  return (
    `<section class="tela-final titulo" aria-labelledby="titulo-final">` +
    `<div class="final-cena logo-cena" aria-hidden="true"><div class="linhas-velocidade"></div><span class="halo-titulo"></span></div>` +
    `<div class="final-texto"><h2 id="titulo-final" class="logo-titulo" tabindex="-1"><img src="./marca/logo-vertical.svg" alt="" width="320" height="292"><span class="sr-only">Torre do Eclipse</span></h2>` +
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
    case "rota": {
      const proximo = estado.andar + 1;
      const opcoes = rotasDaPartida(estado);
      return (
        arena(`Andar ${estado.andar} concluído`, "Escolha a rota", `Próximo andar · ${proximo}`, "✧", nevoa, mapaDoArco(estado), cenario("sala-rota")) +
        `<div class="main-content">` +
        escolhas(
          "Bifurcação",
          opcoes.length > 1 ? "Dois caminhos levam ao próximo andar. Escolha um." : "Só há um caminho para o próximo andar.",
          opcoes
            .map((tipo) => {
              const visual = tipoVisualDaSala(estado, proximo, tipo);
              const dica = visual === "elite" ? "Subchefe do arco: combate obrigatório e recompensa maior." : tiposDeSala[tipo].dica;
              return botao(
                "rota",
                tipo,
                `<span class="rota-icone">${iconeDeSala(visual)}</span><span class="rota-andar">Andar ${proximo}</span><strong>${NOMES_DE_SALA[visual]}</strong><p>${esc(dica)}</p>` +
                  `<span class="rota-acao" aria-hidden="true">Seguir ›</span>`,
                `card carta-rota rota-${visual}`,
                false,
                `aria-label="Seguir para ${NOMES_DE_SALA[visual]} no andar ${proximo}"`,
              );
            })
            .join(""),
        ) +
        `</div>`
      );
    }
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
                `<article class="card carta-descanso r${d.raridade}"><span class="carta-topo">${arteDoItem(item.chave)}${seloDeRaridade(d.raridade)}</span>` +
                `<strong>${esc(d.nome)}${item.melhoria ? " +" + item.melhoria : ""}</strong>` +
                `<small class="efeito-melhoria">${esc(efeitoDaMelhoria(item))}</small>` +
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
