// Estado só da interface (painéis abertos, abas). Não vai para o save.
import type { MenuDeCombate } from "./telas/combate.ts";

export type AbaDoPerfil = "equipados" | "atributos";
export type OrdemDaMochila = "chegada" | "raridade-desc" | "raridade-asc";

export interface EstadoDaInterface {
  mochila: boolean;
  perfil: boolean;
  conta: boolean;
  abaDoPerfil: AbaDoPerfil;
  abaDaMochila: string;
  inspecionado: number | null;
  aviso: string | null;
  /** Mostra o menu inicial (escolha de torre) por cima da jornada salva. */
  noMenu: boolean;
  /** Submenu aberto no combate (Atacar, Transformar…). */
  menuDeCombate: MenuDeCombate;
  /** Filtros da mochila ("todas" = sem filtro). A ordem vale para mochila e índice. */
  filtroObra: string;
  filtroRaridade: string;
  /** Filtros do índice de itens, separados dos da mochila. */
  filtroObraIndice: string;
  filtroRaridadeIndice: string;
  ordem: OrdemDaMochila;
  /** Painéis da barra lateral. */
  configuracoes: boolean;
  conquistas: boolean;
  /** Índice de itens aberto (menu principal ou barra lateral). */
  indice: boolean;
  /** No índice: mostrar só os obtidos, só os que faltam ou todos. */
  filtroIndice: "todos" | "obtidos" | "faltando";
  /** Ficha aberta no índice (chave do item). */
  fichaDoIndice: string | null;
}

export function interfaceInicial(): EstadoDaInterface {
  return {
    mochila: false,
    perfil: false,
    conta: false,
    abaDoPerfil: "equipados",
    abaDaMochila: "todos",
    inspecionado: null,
    aviso: null,
    noMenu: false,
    menuDeCombate: "principal",
    filtroObra: "todas",
    filtroRaridade: "todas",
    filtroObraIndice: "todas",
    filtroRaridadeIndice: "todas",
    ordem: "raridade-desc",
    indice: false,
    configuracoes: false,
    conquistas: false,
    filtroIndice: "todos",
    fichaDoIndice: null,
  };
}

export const abasDaMochila: Record<string, [string, string]> = {
  todos: ["Todos", "◇"],
  arma: ["Armas", "⚔"],
  poder: ["Poderes", "✧"],
  passiva: ["Passivas", "✦"],
  cabeca: ["Cabeça", "♜"],
  tronco: ["Tronco", "⛨"],
  calca: ["Calça", "Ⅱ"],
  pes: ["Pés", "»"],
  consumivel: ["Consumíveis", "✚"],
};
