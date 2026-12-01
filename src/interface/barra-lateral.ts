// Barra lateral de atalhos: uma coluna estreita de botões só com ícone
// (Conta, Índice, Configurações, Conquistas e Tela cheia). O nome de cada um
// aparece numa dica ao passar o mouse ou focar pelo teclado, e é também o nome
// acessível do botão (aria-label).

export type PainelDaBarra = "conta" | "indice" | "configuracoes" | "conquistas";

const svg = (corpo: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${corpo}</svg>`;

export const iconesDaBarra = {
  conta: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'),
  indice: svg(
    '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/>' +
      '<rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  ),
  configuracoes: svg(
    '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  ),
  conquistas: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M9 21h6M10 17h4v4h-4z"/>'),
  telaCheia: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
  sairDaTelaCheia: svg('<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/>'),
};

const BOTOES: readonly { acao: PainelDaBarra | "tela-cheia"; id?: string; rotulo: string; icone: string }[] = [
  { acao: "conta", id: "account", rotulo: "Conta e save", icone: iconesDaBarra.conta },
  { acao: "indice", rotulo: "Índice de itens", icone: iconesDaBarra.indice },
  { acao: "configuracoes", rotulo: "Configurações", icone: iconesDaBarra.configuracoes },
  { acao: "conquistas", rotulo: "Conquistas", icone: iconesDaBarra.conquistas },
  { acao: "tela-cheia", rotulo: "Tela cheia", icone: iconesDaBarra.telaCheia },
];

/** HTML inicial da barra (desenhado uma vez; depois só os atributos mudam). */
export function barraLateral(): string {
  return BOTOES.map(
    (b) =>
      `<button type="button" class="botao-barra"${b.id ? ` id="${b.id}"` : ""} data-acao="${b.acao}" aria-label="${b.rotulo}"` +
      (b.acao === "tela-cheia" ? ' aria-pressed="false"' : ' aria-expanded="false"') +
      `>${b.icone}<span class="dica" aria-hidden="true">${b.rotulo}</span></button>`,
  ).join("");
}

export interface EstadoDaBarra {
  aberto: PainelDaBarra | null;
  telaCheiaDisponivel: boolean;
  emTelaCheia: boolean;
  /** Ex.: "3 de 12" no rótulo das conquistas. */
  resumoDasConquistas: string;
}

export function atualizarBarra(barra: HTMLElement, e: EstadoDaBarra): void {
  for (const botao of barra.querySelectorAll<HTMLButtonElement>(".botao-barra")) {
    const acao = botao.dataset.acao;
    if (acao === "tela-cheia") {
      botao.hidden = !e.telaCheiaDisponivel;
      const rotulo = e.emTelaCheia ? "Sair da tela cheia" : "Tela cheia";
      botao.setAttribute("aria-pressed", String(e.emTelaCheia));
      botao.setAttribute("aria-label", rotulo);
      botao.innerHTML = `${e.emTelaCheia ? iconesDaBarra.sairDaTelaCheia : iconesDaBarra.telaCheia}<span class="dica" aria-hidden="true">${rotulo}</span>`;
      continue;
    }
    botao.setAttribute("aria-expanded", String(e.aberto === acao));
    if (acao === "conquistas") {
      const rotulo = `Conquistas · ${e.resumoDasConquistas}`;
      botao.setAttribute("aria-label", rotulo);
      const dica = botao.querySelector(".dica");
      if (dica) dica.textContent = rotulo;
    }
  }
}
