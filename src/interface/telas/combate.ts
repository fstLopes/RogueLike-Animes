import { nomesDosTiposDeDano } from "../../dados/catalogo.ts";
import { retratoDoAndar, retratoPorNome } from "../../dados/icones-ilustrados.ts";
import { andarDaTorre, inimigoDaPartida } from "../../dados/torres.ts";
import type { AcaoDeCombate, EstadoDaPartida } from "../../dominio/tipos.ts";
import { acoesDisponiveis, intencao, opcoesDeForma } from "../../motor/combate.ts";
import { atributos, chanceDeCritico, chanceDeEsquiva, duracaoDaForma, efeitos, itemPorId, temPrevisao, energiaDoGolpe } from "../../motor/consultas.ts";
import { regras } from "../../motor/regras.ts";
import { atributosDaFormaGerada, heroiSvg } from "../heroi.ts";
import { arteDoItem, botao, esc, historia, medidor } from "../html.ts";

/** Como cada tipo de ação aparece: ícone, rótulo e cor (classe). */
const TIPOS = {
  ataque: { icone: "⚔", rotulo: "Ataque" },
  poder: { icone: "✦", rotulo: "Poder" },
  esquiva: { icone: "◈", rotulo: "Esquiva" },
  defesa: { icone: "⛨", rotulo: "Defesa" },
  consumivel: { icone: "✚", rotulo: "Consumível" },
  forma: { icone: "✹", rotulo: "Forma" },
} as const;
type TipoVisual = keyof typeof TIPOS;

interface Apresentacao {
  tipo: TipoVisual;
  texto: string;
  /** Custo de energia (negativo = recupera energia). */
  energia: number;
  motivo: string;
}

function apresentar(estado: EstadoDaPartida, acao: AcaoDeCombate): Apresentacao {
  const b = estado.batalha;
  const item = itemPorId(estado, acao.itemId);
  const e = item ? efeitos(item) : undefined;
  const falta = b ? acao.custo - b.energia : 0;
  let motivo = falta > 0 ? `Faltam ${falta} de energia` : "";
  switch (acao.categoria) {
    case "basico":
      return acao.id === "defender"
        ? {
            tipo: "defesa",
            texto: "Recebe metade do dano" + (regras().curaAoDefender ? ` · cura ${Math.round(regras().curaAoDefender * 100)}% da vida` : ""),
            energia: -3,
            motivo,
          }
        : { tipo: "ataque", texto: "10 de dano base", energia: -4, motivo };
    case "golpe":
      return {
        tipo: "ataque",
        texto: `${e?.golpe?.dano ?? 0} de dano base · ${nomesDosTiposDeDano[e?.golpe?.tipo ?? "impacto"]}`,
        energia: item ? -energiaDoGolpe(item) : -2,
        motivo,
      };
    case "habilidade": {
      const h = e?.habilidade;
      if (acao.desativada) motivo = "Vença uma luta para capturar uma sombra";
      return {
        tipo: "poder",
        texto: `${h?.dano ?? 0} de dano base · ${nomesDosTiposDeDano[h?.tipo ?? "energia"]}`,
        energia: acao.custo,
        motivo,
      };
    }
    case "especial":
      if (acao.desativada) motivo = "Já usado nesta luta";
      return { tipo: "esquiva", texto: "Evita a próxima ação inimiga", energia: acao.custo, motivo };
    case "consumivel":
      return { tipo: "consumivel", texto: `+${e?.cura ?? 0} PV · +${e?.carga ?? 0} energia · uso único`, energia: 0, motivo };
    case "forma":
      return { tipo: "forma", texto: "", energia: acao.custo, motivo };
  }
}

function botaoDeAcao(id: string, nome: string, a: Apresentacao, desativado: boolean, extra = "", chaveDoItem?: string): string {
  const tipo = TIPOS[a.tipo];
  const energia =
    a.energia > 0
      ? `<span class="acao-custo" title="Custo de energia">${a.energia} energia</span>`
      : a.energia < 0
        ? `<span class="acao-custo ganho" title="Energia recuperada">+${-a.energia} energia</span>`
        : "";
  const rotulo = `${tipo.rotulo}: ${nome}${a.motivo ? ". Indisponível: " + a.motivo : ""}`;
  return botao(
    "turno",
    id,
    `<span class="acao-topo"><span class="acao-icone" aria-hidden="true">${tipo.icone}</span>${tipo.rotulo}${energia}</span>` +
      (chaveDoItem
        ? `<span class="acao-nome">${arteDoItem(chaveDoItem, "acao-arte")}<strong>${esc(nome)}</strong></span>`
        : `<strong>${esc(nome)}</strong>`) +
      `${a.texto ? `<small>${esc(a.texto)}</small>` : ""}${extra}` +
      (a.motivo ? `<small class="acao-motivo">${esc(a.motivo)}</small>` : ""),
    `button action acao-${a.tipo}`,
    desativado,
    `aria-label="${esc(rotulo)}"`,
  );
}

const ORDEM: Record<TipoVisual, number> = { ataque: 0, poder: 1, esquiva: 2, defesa: 3, consumivel: 4, forma: 5 };

/** Arena do combate: texto, herói (com a forma ativa) e inimigo, mais a camada de efeitos. */
export function arenaDeCombate(estado: EstadoDaPartida): string {
  const b = estado.batalha;
  const dados = andarDaTorre(estado);
  const inimigo = inimigoDaPartida(estado);
  const regiao = dados.regiao;
  const formas = b?.formas ?? [];
  // A silhueta mostra a transformação mais recente; as duas aparecem nos chips.
  const forma = formas.at(-1);
  // Na clássica o retrato vem do nome: a jornada original de 20 andares tem outros inimigos por andar.
  const retrato = estado.torre === "classica" ? retratoPorNome(inimigo.nome) : retratoDoAndar(estado.torre, dados.numero);
  const arte = retrato
    ? `<img class="retrato-inimigo" src="${esc(retrato)}" alt="" width="176" height="176" decoding="async">`
    : `<span>${esc(inimigo.simbolo)}</span>`;
  const papel = dados.chefeDoArco || (dados.chefe && estado.torre === "classica") ? "Chefe" : dados.chefe ? "Elite" : "Inimigo";
  const s = atributos(estado);
  return (
    `<div class="arena combate ${regiao.tema}" data-arena data-papel="${papel.toLowerCase()}">` +
    `<div class="arc-lines" aria-hidden="true"></div>` +
    `<div class="arena-texto"><div class="eyebrow">${esc(regiao.nome)} · Andar ${estado.andar}</div>` +
    `<h2 tabindex="-1">${esc(inimigo.nome)}</h2>` +
    `<div class="chips-arena"><span class="selo-turno" aria-label="Turno ${b?.turno ?? 1}"><small>Turno</small><b>${b?.turno ?? 1}</b></span>` +
    (papel !== "Inimigo" ? `<span class="chip chefe papel-${papel.toLowerCase()}">${papel === "Chefe" ? "♛" : "★"} ${dados.chefeDoArco && estado.torre !== "classica" ? "Chefe do arco" : papel}</span>` : "") +
    formas
      .map((f) => `<span class="chip forma" data-forma-ativa>✹ ${esc(f.nome)} · ${f.turnos} ${f.turnos === 1 ? "turno" : "turnos"}</span>`)
      .join("") +
    `</div></div>` +
    `<div class="enemy-symbol${retrato ? " com-retrato" : ""}" data-inimigo aria-hidden="true">${arte}</div>` +
    (b
      ? `<div class="placa placa-inimigo"><div class="placa-titulo"><span>Inimigo</span><span class="papel">${papel}</span></div>` +
        medidor("PV do inimigo", b.pvInimigo, inimigo.pv, "inimigo", "inimigo") +
        `</div>` +
        `<div class="placa placa-heroi"><div class="placa-titulo"><span>Você</span><span>Nível ${estado.nivel}</span></div>` +
        medidor("Vida", b.pv, s.pv, "", "heroi") +
        medidor("Energia", b.energia, s.energia, "energy", "energia") +
        chancesDoHeroi(estado) +
        `</div>`
      : "") +
    `<div class="heroi" data-heroi data-forma="${esc(forma?.id ?? "")}"${atributosDaFormaGerada(forma?.id)}>${heroiSvg()}</div>` +
    `<div class="combat-fx" data-fx aria-hidden="true"></div>` +
    `</div>`
  );
}

/** Botões de transformação (inclusive bloqueadas, com o motivo). */
function botoesDeForma(estado: EstadoDaPartida): string[] {
  return opcoesDeForma(estado).map(({ acaoId, forma, motivo, item }) =>
    botaoDeAcao(
      acaoId,
      forma.nome,
      {
        tipo: "forma",
        texto:
          `+${forma.atk} ataque${forma.def ? " · +" + forma.def + " defesa" : ""}` +
          (forma.critico ? ` · ${forma.critico}% crítico` : "") +
          (forma.esquiva ? ` · ${forma.esquiva}% esquiva` : "") +
          ` · ${duracaoDaForma(estado)} turnos`,
        energia: forma.custo,
        motivo,
      },
      !!motivo,
      "",
      item.chave,
    ),
  );
}

/** Crítico e esquiva atuais (só aparecem quando há chance). */
export function chancesDoHeroi(estado: EstadoDaPartida): string {
  const critico = chanceDeCritico(estado);
  const esquiva = chanceDeEsquiva(estado);
  if (!critico && !esquiva) return "";
  return (
    `<div class="chances-heroi">` +
    (critico ? `<span title="Chance de crítico (1,5× de dano)">✷ Crítico ${critico}%</span>` : "") +
    (esquiva ? `<span title="Chance de esquivar de um ataque">➶ Esquiva ${esquiva}%</span>` : "") +
    `</div>`
  );
}

/** Menus do combate, como num RPG de monstrinhos: primeiro a categoria, depois a ação. */
export type MenuDeCombate = "principal" | "atacar" | "especial" | "forma" | "consumivel";

const MENUS: Record<Exclude<MenuDeCombate, "principal">, { titulo: string; icone: string; vazio: string }> = {
  atacar: { titulo: "Atacar", icone: "⚔", vazio: "" },
  especial: { titulo: "Especial", icone: "◈", vazio: "Nenhum especial liberado (pede maestria II)." },
  forma: { titulo: "Transformar", icone: "✹", vazio: "Nenhuma transformação nos itens equipados." },
  consumivel: { titulo: "Consumível", icone: "✚", vazio: "Nenhum consumível na mochila." },
};

function blocoDeMenu(menu: Exclude<MenuDeCombate, "principal">, conteudo: string[], aviso = ""): string {
  const m = MENUS[menu];
  return (
    `<section class="painel-acoes menu-combate submenu" aria-label="${m.titulo}">` +
    `<div class="painel-cabecalho">` +
    botao("menu-combate", "principal", `<span aria-hidden="true">‹</span> Voltar`, "button secundario voltar-menu", false, `aria-label="Voltar ao menu de combate (Esc)"`) +
    `<h3><span aria-hidden="true">${m.icone}</span> ${m.titulo}</h3>${aviso ? `<small>${esc(aviso)}</small>` : ""}</div>` +
    (conteudo.length ? `<div class="action-grid">${conteudo.join("")}</div>` : `<p class="help">${esc(m.vazio)}</p>`) +
    `</section>`
  );
}

function botaoDeCategoria(menu: Exclude<MenuDeCombate, "principal">, detalhe: string, quantidade: number, foco: boolean, custo = ""): string {
  const m = MENUS[menu];
  return botao(
    "menu-combate",
    menu,
    `<span class="categoria-icone" aria-hidden="true">${m.icone}</span><strong>${m.titulo}</strong><small>${esc(detalhe)}</small>` +
      (custo ? `<span class="categoria-custo">${esc(custo)}</span>` : ""),
    `button categoria-combate categoria-${menu}${quantidade ? "" : " vazia"}`,
    false,
    `aria-label="${m.titulo}: ${esc(detalhe)}"${foco ? " data-foco-menu" : ""}`,
  );
}

export function telaDeCombate(estado: EstadoDaPartida, menu: MenuDeCombate = "principal"): string {
  const b = estado.batalha;
  if (!b) return "";
  const s = atributos(estado);
  const dadosDoAndar = andarDaTorre(estado);
  const inimigo = inimigoDaPartida(estado);
  const lugar = dadosDoAndar.historia;
  const agora = intencao(estado, b.turno);
  const todas = acoesDisponiveis(estado).map((a) => ({ a, p: apresentar(estado, a) }));
  const botoesDe = (filtro: (a: AcaoDeCombate) => boolean) =>
    todas
      .filter(({ a }) => filtro(a))
      .sort((x, y) => ORDEM[x.p.tipo] - ORDEM[y.p.tipo])
      .map(({ a, p }) => botaoDeAcao(a.id, a.nome, p, a.desativada || b.energia < a.custo, "", itemPorId(estado, a.itemId)?.chave));
  const ataques = botoesDe((a) => a.categoria === "golpe" || a.categoria === "habilidade" || a.id === "soco");
  const especiais = botoesDe((a) => a.categoria === "especial");
  const consumiveis = botoesDe((a) => a.categoria === "consumivel");
  const formas = botoesDeForma(estado);
  const formasProntas = opcoesDeForma(estado).filter((o) => !o.motivo).length;
  const especiaisProntos = todas.filter(({ a }) => a.categoria === "especial" && !a.desativada && b.energia >= a.custo).length;
  const defender = todas.find(({ a }) => a.id === "defender");
  const tecnicas = todas.filter(({ a }) => a.categoria === "habilidade");
  const resumoDeAtaques =
    `${ataques.length} ${ataques.length === 1 ? "opção" : "opções"}` +
    (tecnicas.length ? ` · ${tecnicas.length} ${tecnicas.length === 1 ? "técnica" : "técnicas"}` : "");
  const custoMinimo = (categoria: "forma" | "especial") => {
    const custos = (categoria === "forma" ? opcoesDeForma(estado).map((o) => o.forma.custo) : todas.filter(({ a }) => a.categoria === "especial").map(({ a }) => a.custo));
    if (!custos.length) return "";
    const menor = Math.min(...custos);
    return menor > b.energia ? `A partir de ${menor} energia · falta energia` : `A partir de ${menor} energia`;
  };
  let painel: string;
  if (menu === "atacar") painel = blocoDeMenu("atacar", ataques);
  else if (menu === "especial") painel = blocoDeMenu("especial", especiais);
  else if (menu === "forma") painel = blocoDeMenu("forma", formas, `${b.formas.length} de ${regras().formasSimultaneas} ativas`);
  else if (menu === "consumivel") painel = blocoDeMenu("consumivel", consumiveis);
  else
    painel =
      `<section class="painel-acoes menu-combate" aria-label="Ações do turno"><div class="painel-cabecalho"><h3>O que fazer?</h3>` +
      `<small>Energia ${b.energia} de ${s.energia}</small></div>` +
      `<div class="menu-principal">` +
      botaoDeCategoria("atacar", resumoDeAtaques, ataques.length, true, "Golpes recuperam energia") +
      botaoDeCategoria(
        "forma",
        formas.length ? `${formasProntas} ${formasProntas === 1 ? "pronta" : "prontas"} · ${b.formas.length}/${regras().formasSimultaneas} ativas` : "Nenhuma equipada",
        formas.length,
        false,
        custoMinimo("forma"),
      ) +
      botaoDeCategoria("consumivel", consumiveis.length ? `${consumiveis.length} na mochila` : "Nenhum na mochila", consumiveis.length, false, consumiveis.length ? "Sem custo de energia" : "") +
      botaoDeCategoria(
        "especial",
        especiais.length ? `${especiaisProntos} ${especiaisProntos === 1 ? "pronto" : "prontos"} · evita 1 ação` : "Liberado na maestria II",
        especiais.length,
        false,
        custoMinimo("especial"),
      ) +
      (defender ? botaoDeAcao(defender.a.id, defender.a.nome, defender.p, false) : "") +
      `</div></section>`;
  const icone =
    agora.tipo === "nevoa" || agora.tipo === "preparacao"
      ? "◌"
      : agora.tipo === "pesado" || agora.tipo === "emboscada"
        ? "☄"
        : agora.tipo === "corpo-separado"
          ? "✂"
          : "⚔";
  return (
    arenaDeCombate(estado) +
    `<div class="main-content">` +
    (b.turno === 1 && lugar ? historia(lugar[0], lugar[1]) : "") +
    `<div class="intent${agora.dano ? "" : " calmo"}"><span class="intent-icone" aria-hidden="true">${icone}</span><div><strong>Intenção do inimigo</strong> · ${esc(agora.rotulo)}` +
    (temPrevisao(estado) ? `<small>Previsão · próximo turno: ${esc(intencao(estado, b.turno + 1).rotulo)}</small>` : "") +
    `</div></div>` +
    painel +
    `</div>`
  );
}
