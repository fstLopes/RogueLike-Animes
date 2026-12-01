// Ícones das salas (SVG em linha, 24×24, cor por currentColor). Cada tipo tem
// uma silhueta diferente para ser reconhecido sem depender só da cor.
export type TipoVisualDeSala = "combate" | "elite" | "chefe" | "loja" | "evento" | "descanso";

const CAMINHOS: Record<TipoVisualDeSala, string> = {
  // Duas lâminas cruzadas
  combate:
    '<path d="M4 3l7.2 7.2-1.6 1.6L3 5V3h1zm16 0h1v2l-6.6 6.8-1.6-1.6L20 3zM9.4 13.4l1.6 1.6-3.2 3.2 1.4 1.4-1.4 1.4-1.4-1.4-2 2L3 20.2l2-2-1.4-1.4L5 15.4l1.4 1.4 3-3.4zm5.2 0l3 3.4 1.4-1.4 1.4 1.4-1.4 1.4 2 2-1.4 1.4-2-2-1.4 1.4-1.4-1.4 1.4-1.4-3.2-3.2 1.6-1.6z"/>',
  // Lâmina com estrela: inimigo de elite
  elite:
    '<path d="M12 2l1.7 3.9 4.3.4-3.3 2.8 1 4.2L12 11l-3.7 2.3 1-4.2L6 6.3l4.3-.4L12 2z"/><path d="M11 12.6h2V19h2.5v2h-7v-2H11v-6.4z" opacity=".85"/>',
  // Coroa
  chefe:
    '<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5L3 7zm2.6 12.5h12.8V21H5.6v-1.5z"/>',
  // Bolsa de moedas
  loja:
    '<path d="M9 3h6l-1.6 3h-2.8L9 3zm1.2 4h3.6C17.5 9 20 12.4 20 15.6 20 19 17 21 12 21s-8-2-8-5.4C4 12.4 6.5 9 10.2 7zM11.2 10v1.1c-1.3.3-2.1 1.1-2.1 2.2 0 1.3 1 1.9 2.4 2.2 1 .2 1.3.4 1.3.8s-.4.7-1.1.7c-.8 0-1.4-.3-1.9-.8l-1 1.2c.6.6 1.4 1 2.4 1.1V19.6h1.6v-1.2c1.4-.3 2.2-1.1 2.2-2.3 0-1.3-1-1.9-2.4-2.2-1-.2-1.3-.4-1.3-.8 0-.3.3-.6.9-.6.6 0 1.2.2 1.6.6l1-1.2c-.5-.5-1.2-.8-2-.9V10h-1.6z"/>',
  // Pergaminho com brilho
  evento:
    '<path d="M6 4h11a3 3 0 010 6h-1v8a3 3 0 01-3 3H6a3 3 0 010-6h1V7a3 3 0 00-1-3zm3 3v9h4V7H9zm-3 10a1 1 0 000 2h4.2a3 3 0 01-.2-1v-1H6z"/><path d="M19 13l.8 1.7 1.7.8-1.7.8L19 18l-.8-1.7-1.7-.8 1.7-.8L19 13z"/>',
  // Fogueira sob a lua
  descanso:
    '<path d="M15.5 2.5a6 6 0 103.8 10.7A7 7 0 0115.5 2.5z" opacity=".7"/><path d="M8 11c1.8 1.6 3 3.2 3 5a3 3 0 01-6 0c0-.9.4-1.8 1-2.5.2 1 .8 1.5 1.5 1.5 0-1.4-.2-2.6.5-4zM3 20.5l8 -2.2.5 1.5-8 2.2L3 20.5zm10.5-2.2l8 2.2-.5 1.5-8-2.2.5-1.5z"/>',
};

export const NOMES_DE_SALA: Record<TipoVisualDeSala, string> = {
  combate: "Combate",
  elite: "Elite",
  chefe: "Chefe",
  loja: "Loja",
  evento: "Evento",
  descanso: "Descanso",
};

export function iconeDeSala(tipo: TipoVisualDeSala, classe = "icone-sala"): string {
  return `<svg class="${classe} sala-${tipo}" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false">${CAMINHOS[tipo]}</svg>`;
}
