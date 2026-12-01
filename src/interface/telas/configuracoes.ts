// Configurações: preferências do jogador neste aparelho (não vão para o save).
import type { ModoDeAnimacao } from "../../salvamento/save.ts";
import { botao } from "../html.ts";

export interface DadosDasConfiguracoes {
  modoDeAnimacao: ModoDeAnimacao;
  modoSalvo: ModoDeAnimacao | null;
  telaCheiaDisponivel: boolean;
  emTelaCheia: boolean;
  voltar: string;
}

export function telaDasConfiguracoes(d: DadosDasConfiguracoes): string {
  const opcoes: [ModoDeAnimacao, string][] = [
    ["completas", "Completas"],
    ["reduzidas", "Reduzidas (sem movimento)"],
    ["desligadas", "Desligadas"],
  ];
  const animacoes =
    `<fieldset class="opcoes-animacao"><legend>Animações de combate</legend>` +
    opcoes
      .map(
        ([valor, texto]) =>
          `<label><input type="radio" name="animacoes" value="${valor}" data-acao="modo-animacao" data-arg="${valor}"${d.modoDeAnimacao === valor ? " checked" : ""}> ${texto}</label>`,
      )
      .join("") +
    (d.modoSalvo === null ? `<p class="help">Seguindo a preferência de movimento do sistema.</p>` : "") +
    `<p class="help">Durante uma animação, toque em <strong>Pular</strong> ou aperte Esc.</p></fieldset>`;
  const telaCheia = d.telaCheiaDisponivel
    ? `<section><h3>Tela cheia</h3><p class="help">Também pelo último botão da barra lateral. Esc sai da tela cheia.</p>` +
      `<div class="row-start">${botao("tela-cheia", null, d.emTelaCheia ? "Sair da tela cheia" : "Entrar em tela cheia", "button", false, `aria-pressed="${d.emTelaCheia}"`)}</div></section>`
    : "";
  return (
    `<div class="bag-head"><div class="eyebrow">Neste aparelho</div><div class="row"><h2 tabindex="-1">Configurações</h2>${botao("configuracoes", null, d.voltar, "button secundario")}</div></div>` +
    `<div class="bag-body painel-conta">` +
    `<section>${animacoes}</section>` +
    telaCheia +
    `</div>`
  );
}
