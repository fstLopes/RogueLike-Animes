import { chancesDoHeroi } from "./combate.ts";
import { torreDe } from "../../dados/torres.ts";
import type { EstadoDaPartida } from "../../dominio/tipos.ts";
import { atributos } from "../../motor/consultas.ts";
import { descreverStatus, type StatusDaSincronizacao } from "../../online/sincronizacao.ts";
import { esc, medidor } from "../html.ts";

/**
 * Trilha da torre: concluídos (✓), atual (dourado) e chefes (losango ♛).
 * Na jornada original de 20 andares mostra as quatro regiões abertas; nas torres
 * longas abre só a região atual e resume as outras numa linha.
 */
function trilhaDaTorre(estado: EstadoDaPartida): string {
  const torre = torreDe(estado);
  const comecou = estado.tela !== "titulo";
  const venceu = estado.tela === "vitoria";
  const concluido = (andar: number) => comecou && (andar < estado.andar || (venceu && andar === estado.andar));
  const linha = (inicio: number, fim: number) =>
    Array.from({ length: fim - inicio + 1 }, (_, i) => {
      const andar = inicio + i;
      const chefe = torre.andares[andar - 1]?.chefe ?? false;
      const feito = concluido(andar);
      const atual = comecou && !feito && andar === estado.andar;
      const estadoTexto = feito ? "concluído" : atual ? "andar atual" : "a seguir";
      const classes = ["trilha-andar", chefe ? "chefe" : "", feito ? "concluido" : "", atual ? "atual" : ""].filter(Boolean).join(" ");
      const marca = feito ? "✓" : chefe ? "♛" : String(andar);
      return (
        `<li class="${classes}" aria-label="Andar ${andar}${chefe ? ", chefe" : ""}, ${estadoTexto}"${atual ? ' aria-current="step"' : ""}>` +
        `<span class="no"><span>${marca}</span></span><span aria-hidden="true">${andar}</span></li>`
      );
    }).join("");
  const porRegiao = torre.total / torre.regioes.length;
  const regiaoAtual = Math.min(torre.regioes.length - 1, Math.floor((Math.max(1, estado.andar) - 1) / porRegiao));
  // Na Torre clássica de 160 andares, os animes fora do atual viram uma linha só.
  const obraAtual = torre.obraDoAndar(Math.max(1, estado.andar));
  const resumoDaObra = (obra: string, fim: number) => {
    const feito = concluido(fim);
    const chefe = torre.andares[fim - 1]?.inimigo.nome ?? "";
    return (
      `<li class="trilha-regiao compacta${feito ? " concluida" : ""}"><small>${esc(obra)}</small>` +
      `<span class="trilha-resumo"${feito ? ' aria-label="Anime concluído"' : ""}>${feito ? "✓" : "♛ " + esc(chefe)}</span></li>`
    );
  };
  const regioes = torre.regioes.map((r, indice) => {
    const inicio = indice * porRegiao + 1;
    const fim = inicio + porRegiao - 1;
    const inicioDaRegiao = indice * porRegiao + 1;
    const obra = torre.id === "classica" ? torre.obraDoAndar(inicioDaRegiao) : null;
    if (obra && obra !== obraAtual) {
      // Só a primeira região de cada anime aparece, resumindo o anime inteiro.
      if (inicioDaRegiao > 1 && torre.obraDoAndar(inicioDaRegiao - 1) === obra) return "";
      let fim = inicioDaRegiao;
      while (fim < torre.total && torre.obraDoAndar(fim + 1) === obra) fim++;
      return resumoDaObra(obra, fim);
    }
    const aberta = torre.total <= 20 || indice === regiaoAtual;
    if (aberta) {
      const linhas = [];
      for (let a = inicio; a <= fim; a += 5) linhas.push(`<ol class="trilha-andares">${linha(a, Math.min(fim, a + 4))}</ol>`);
      return `<li class="trilha-regiao"><small>${esc(r.nome)} · ${inicio}–${fim}</small>${linhas.join("")}</li>`;
    }
    const chefe = torre.andares[fim - 1]?.inimigo.nome ?? "";
    const feito = concluido(fim);
    return (
      `<li class="trilha-regiao compacta${feito ? " concluida" : ""}"><small>${esc(r.nome)}</small>` +
      `<span class="trilha-resumo"${feito ? ' aria-label="Arco concluído"' : ""}>${feito ? "✓" : "♛ " + esc(chefe)}</span></li>`
    );
  });
  return `<ol class="trilha" aria-label="Progresso na ${esc(torre.nome)}">${regioes.join("")}</ol>`;
}

export function painelLateral(estado: EstadoDaPartida, status: StatusDaSincronizacao, usuario: string | null): string {
  const comecou = estado.tela !== "titulo";
  const lutando = estado.tela === "combate" && estado.batalha;
  let html = "";
  if (comecou && estado.tela !== "derrota") {
    const s = atributos(estado);
    html +=
      `<section class="panel pad hud-personagem" aria-label="Personagem"><div class="hud-titulo" style="margin:0"><h3>Personagem</h3><span class="nivel">Nível ${estado.nivel}</span></div>` +
      medidor("Vida", lutando ? estado.batalha!.pv : s.pv, s.pv, "", "heroi") +
      medidor("Energia", lutando ? estado.batalha!.energia : s.energia, s.energia, "energy", "energia") +
      medidor(estado.nivel >= torreDe(estado).nivelMaximo ? "XP · nível máximo" : "XP para o próximo nível", Math.min(torreDe(estado).xpParaSubir(estado.nivel), estado.xp), torreDe(estado).xpParaSubir(estado.nivel), "exp") +
      `<div class="atributos">` +
      `<div class="atributo"><small>Ataque</small><strong>${s.atk}</strong></div>` +
      `<div class="atributo"><small>Defesa</small><strong>${s.def}</strong></div>` +
      `<div class="atributo"><small>Resist.</small><strong>${s.res}</strong></div>` +
      `<div class="atributo moedas"><small>Moedas</small><strong>${estado.moedas}</strong></div>` +
      `</div>${chancesDoHeroi(estado)}</section>`;
  }
  // No menu ainda não há torre escolhida: a trilha só aparece durante a jornada.
  if (comecou)
    html +=
      `<section class="panel pad" aria-label="Torre"><div class="hud-titulo"><h3>${esc(torreDe(estado).nome)}</h3><span class="tag">Andar ${estado.andar} de ${torreDe(estado).total}</span></div>` +
      trilhaDaTorre(estado) +
      `</section>`;
  const { rotulo, classe } = descreverStatus(status, usuario);
  html +=
    `<section class="panel pad conta-resumo" aria-label="Save"><div class="hud-titulo" style="margin:0 0 8px"><h3>Save</h3>${usuario ? `<span class="tag">${esc(usuario)}</span>` : ""}</div>` +
    `<p class="status-save ${classe}" role="status">${esc(rotulo)}</p></section>`;
  return html;
}

export function registroDaJornada(estado: EstadoDaPartida): string {
  if (!estado.registro.length) return "";
  return (
    `<section class="log" aria-label="Registro da jornada"><div class="painel-cabecalho"><h3>Registro</h3><small>Mais recente primeiro</small></div>` +
    `<ul class="feed" aria-live="polite">${estado.registro.map((linha, i) => `<li${i === 0 ? ' class="ultima"' : ""}>${esc(linha)}</li>`).join("")}</ul></section>`
  );
}
