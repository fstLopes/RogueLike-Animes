// Lista de tudo o que um item faz e como cada parte é desbloqueada. Usada na ficha
// da mochila (com o progresso do item) e no índice de itens (sem progresso).
import { nomesDosTiposDeDano } from "../../dados/catalogo.ts";
import type { EstadoDaPartida, Item, ItemDoInventario } from "../../dominio/tipos.ts";
import { CHAVE_DO_MONARCA } from "../../motor/combate.ts";
import { duracaoDaForma, maestria } from "../../motor/consultas.ts";
import { regras } from "../../motor/regras.ts";
import { esc } from "../html.ts";

const MARCOS = [0, 3, 7, 15] as const;
const ROMANOS = ["0", "I", "II", "III"] as const;

interface Linha {
  nome: string;
  tipo: string;
  detalhe: string;
  /** Como desbloquear (vazio = sempre disponível). */
  requisito: string;
  liberada: boolean | null;
}

function requisitoDeMaestria(nivel: number): string {
  return nivel ? `Maestria ${ROMANOS[nivel]} (${MARCOS[nivel]} XP do item)` : "";
}

/**
 * Todas as habilidades do item. `instancia` e `estado` dão o progresso atual
 * (liberada ou não); sem eles a lista só explica como desbloquear.
 */
export function habilidadesDoItem(dados: Item, instancia?: ItemDoInventario, estado?: EstadoDaPartida): string {
  const e = dados.efeitos;
  const nivel = instancia ? maestria(instancia) : null;
  const extra = instancia ? 2 * (maestria(instancia) + instancia.melhoria) : 0;
  const liberada = (minimo: number, nivelMinimo = 1) =>
    nivel === null ? null : nivel >= minimo && (!estado || estado.nivel >= nivelMinimo);
  const linhas: Linha[] = [];
  if (e.golpe)
    linhas.push({
      nome: "Ataque básico",
      tipo: "Ataque",
      detalhe: `${e.golpe.dano + extra} de dano de ${nomesDosTiposDeDano[e.golpe.tipo]} · recupera 2 de energia`,
      requisito: "",
      liberada: nivel === null ? null : true,
    });
  if (e.habilidade) {
    const h = e.habilidade;
    const minimo = dados.slot === "arma" ? 2 : 0;
    linhas.push({
      nome: h.nome,
      tipo: dados.slot === "arma" ? "Técnica da arma" : "Poder",
      detalhe:
        `${h.dano + extra} de dano de ${nomesDosTiposDeDano[h.tipo]} · ${h.custo} de energia` +
        (dados.chave === CHAVE_DO_MONARCA ? " · precisa da sombra de um inimigo derrotado" : ""),
      requisito: requisitoDeMaestria(minimo),
      liberada: liberada(minimo),
    });
  }
  if (e.especial)
    linhas.push({
      nome: e.especial.nome,
      tipo: "Especial",
      detalhe: `${e.especial.custo} de energia · evita a próxima ação inimiga, uma vez por luta`,
      requisito: requisitoDeMaestria(2),
      liberada: liberada(2),
    });
  for (const f of e.formas ?? []) {
    const bonus = [`+${f.atk} ataque`, f.def ? `+${f.def} defesa` : "", f.critico ? `${f.critico}% crítico` : "", f.esquiva ? `${f.esquiva}% esquiva` : ""]
      .filter(Boolean)
      .join(" · ");
    const requisitos = [requisitoDeMaestria(f.maestriaMinima), f.nivelMinimo > 1 ? `nível ${f.nivelMinimo} do personagem` : ""].filter(Boolean);
    linhas.push({
      nome: f.nome,
      tipo: "Transformação",
      detalhe: `${f.custo} de energia · ${bonus}` + (estado ? ` · dura ${duracaoDaForma(estado)} turnos` : ""),
      requisito: requisitos.join(" e "),
      liberada: liberada(f.maestriaMinima, f.nivelMinimo),
    });
  }
  const passivas: [boolean, string, string][] = [
    [!!e.critico, "Crítico", `${e.critico}% de chance de causar 1,5× de dano (+2% por nível de maestria)`],
    [!!e.esquiva, "Esquiva", `${e.esquiva}% de chance de evitar um ataque (+2% por nível de maestria)`],
    [!!e.regeneracao, "Regeneração", `recupera ${e.regeneracao} PV no fim de cada turno`],
    [!!e.barreira, "Barreira", `absorve até ${(e.barreira ?? 0) + (nivel ?? 0) * 2} do primeiro golpe (+2 por nível de maestria)`],
    [!!e.previsao, "Previsão", "mostra a intenção do turno seguinte; defender recupera energia extra"],
    [!!e.sequencia, "Sequência", "acertos seguidos somam +2 de dano, até +6"],
    [!!e.contra, "Contra-ataque", `+${e.contra} de dano no ataque depois de defender`],
    [!!e.guarda, "Guarda", `defender reduz mais ${e.guarda} de dano`],
  ];
  for (const [tem, nome, detalhe] of passivas) if (tem) linhas.push({ nome, tipo: "Efeito passivo", detalhe, requisito: "", liberada: nivel === null ? null : true });
  if (!linhas.length) return "";

  const itens = linhas
    .map((l) => {
      const estadoDaLinha = l.liberada === null ? "" : l.liberada ? "liberada" : "bloqueada";
      const selo =
        l.liberada === null
          ? l.requisito
            ? `<span class="hab-selo">${esc(l.requisito)}</span>`
            : `<span class="hab-selo livre">Sempre disponível</span>`
          : l.liberada
            ? `<span class="hab-selo livre">✓ Liberada</span>`
            : `<span class="hab-selo">🔒 ${esc(l.requisito)}</span>`;
      return (
        `<li class="habilidade ${estadoDaLinha}"><div class="hab-topo"><span class="hab-tipo">${esc(l.tipo)}</span>${selo}</div>` +
        `<strong>${esc(l.nome)}</strong><small>${esc(l.detalhe)}</small></li>`
      );
    })
    .join("");
  const usaMaestria = dados.slot === "arma" || dados.slot === "poder" || dados.slot === "passiva";
  const comoEvoluir = usaMaestria
    ? `<p class="help">Maestria sobe usando o item em combate (até 4 XP por luta) ou treinando no descanso. Marcos: I em 3 XP, II em 7, III em 15. Cada nível soma +2 de dano.` +
      ((e.formas?.length ?? 0) > 0 ? ` Até ${regras().formasSimultaneas} transformações de itens diferentes podem ficar ativas juntas.` : "") +
      `</p>`
    : "";
  return `<section class="habilidades-do-item"><h3>Habilidades e como desbloquear</h3><ul class="moves">${itens}</ul>${comoEvoluir}</section>`;
}
