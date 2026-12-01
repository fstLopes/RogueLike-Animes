// Controlador da interface: traduz cliques em comandos, chama o motor, toca as
// animações a partir do resultado e redesenha. Enquanto uma sequência toca,
// novas ações são ignoradas (um clique duplo não gasta energia duas vezes).
import { Diretor } from "../animacoes/diretor.ts";
import { tocarTurno } from "../animacoes/reprodutor.ts";
import { animacoesDeRevelacao } from "../animacoes/revelacoes.ts";
import type { Aleatorio, Atributo, Comando, EstadoDaPartida, TipoDeSala } from "../dominio/tipos.ts";
import { aleatorioDoNavegador } from "../motor/aleatorio.ts";
import { estadoInicial, executarComando } from "../motor/jornada.ts";
import { ClienteDaApi } from "../online/api.ts";
import { Sincronizador } from "../online/sincronizacao.ts";
import {
  carregarLocal,
  carregarPreferencias,
  exportarSave,
  importarSave,
  salvarLocal,
  salvarPreferencias,
  type ModoDeAnimacao,
  type Preferencias,
} from "../salvamento/save.ts";
import { abasDaMochila, interfaceInicial, type EstadoDaInterface, type OrdemDaMochila } from "./estado-da-interface.ts";
import { type MenuDeCombate, telaDeCombate } from "./telas/combate.ts";
import { telaDaConta } from "./telas/conta.ts";
import { telaDasConfiguracoes } from "./telas/configuracoes.ts";
import { conquistasDa, telaDasConquistas } from "./telas/conquistas.ts";
import { atualizarBarra, barraLateral, type PainelDaBarra } from "./barra-lateral.ts";
import { painelLateral, registroDaJornada } from "./telas/lateral.ts";
import { telaDaMochila } from "./telas/mochila.ts";
import { telaDoPerfil } from "./telas/perfil.ts";
import { telaDoIndice } from "./telas/indice.ts";
import { jornadaEmAndamento, telaDeSala, telaDoMenu } from "./telas/salas.ts";
import { ehIdDeTorre } from "../dados/torres.ts";

const ATRIBUTOS: readonly Atributo[] = ["atk", "def", "res"];
const SALAS: readonly TipoDeSala[] = ["combate", "evento", "loja", "descanso", "chefe"];

export interface Elementos {
  palco: HTMLElement;
  lateral: HTMLElement;
  perfil: HTMLButtonElement;
  mochila: HTMLButtonElement;
  barra: HTMLElement;
  recomecar: HTMLButtonElement;
  menu: HTMLButtonElement;
}

export class Aplicacao {
  estado: EstadoDaPartida;
  ui: EstadoDaInterface = interfaceInicial();
  preferencias: Preferencias = carregarPreferencias();
  /** Verdadeiro enquanto uma sequência de animação está tocando. */
  ocupado = false;
  private diretor: Diretor | null = null;
  private focarDepois = false;
  private focarNaBarra: PainelDaBarra | null = null;
  private readonly revelados = new Set<string>();
  readonly sincronizador: Sincronizador;

  constructor(
    private readonly el: Elementos,
    private readonly aleatorio: Aleatorio = aleatorioDoNavegador,
    api = new ClienteDaApi(),
  ) {
    const carga = carregarLocal();
    this.estado = carga.estado ?? estadoInicial();
    if (carga.erro) this.ui.aviso = "O save local estava corrompido e foi ignorado: " + carga.erro;
    if (carga.origem === "antigo") this.ui.aviso = "Seu save da versão anterior foi migrado para o novo formato.";
    // O jogo sempre abre no menu; a jornada salva aparece lá como "Continuar".
    this.ui.noMenu = true;
    this.sincronizador = new Sincronizador(api, {
      estadoAtual: () => this.estado,
      adotarEstado: (estado) => {
        this.estado = estado;
        salvarLocal(estado);
        this.ui = { ...interfaceInicial(), conta: this.ui.conta, noMenu: this.ui.noMenu };
        this.desenhar();
      },
      aoMudar: () => this.desenharLateral(),
    });
  }

  iniciar(): void {
    document.addEventListener("click", (evento) => this.aoClicar(evento));
    document.addEventListener("keydown", (evento) => this.aoTeclar(evento));
    document.addEventListener("change", (evento) => this.aoMudar(evento));
    document.addEventListener("submit", (evento) => void this.aoEnviar(evento));
    this.el.mochila.addEventListener("click", () => this.acaoDaInterface("mochila"));
    this.el.recomecar.addEventListener("click", () => this.acaoDaInterface("recomecar"));
    this.el.menu.addEventListener("click", () => this.acaoDaInterface("menu"));
    this.el.barra.innerHTML = barraLateral();
    document.addEventListener("fullscreenchange", () => this.desenhar());
    this.desenhar();
    void this.sincronizador.iniciar();
  }

  /** Modo de animação efetivo: a escolha do jogador ou, sem escolha, o sistema. */
  get modoDeAnimacao(): ModoDeAnimacao {
    if (this.preferencias.animacoes) return this.preferencias.animacoes;
    const reduzir = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    return reduzir ? "reduzidas" : "completas";
  }

  // ---- Comandos do jogo ------------------------------------------------------

  async comandar(comando: Comando): Promise<void> {
    if (this.ocupado) return;
    const resultado = executarComando(this.estado, comando, this.aleatorio);
    if (!resultado.aceito) {
      if (resultado.estado !== this.estado) {
        this.estado = resultado.estado;
        this.desenhar();
      }
      return;
    }
    this.estado = resultado.estado;
    this.salvar();
    if (comando.tipo === "iniciar") {
      // Jornada nova: a mochila abre sem filtro; a ordem e os filtros do índice continuam.
      const { filtroObraIndice, filtroRaridadeIndice, ordem } = this.ui;
      this.ui = { ...interfaceInicial(), filtroObraIndice, filtroRaridadeIndice, ordem };
      this.revelados.clear();
    }
    // Depois de cada turno o combate volta ao menu principal.
    if (comando.tipo === "turno") this.ui.menuDeCombate = "principal";
    if (this.estado.tela === "derrota") this.ui.mochila = false;
    if (comando.tipo === "turno" && this.modoDeAnimacao !== "desligadas") {
      this.ocupado = true;
      const diretor = new Diretor();
      this.diretor = diretor;
      this.el.palco.setAttribute("aria-busy", "true");
      this.mostrarBotaoPular(true);
      try {
        await tocarTurno(resultado.eventos, { raiz: document, modo: this.modoDeAnimacao, diretor, estadoFinal: this.estado });
      } finally {
        this.diretor = null;
        this.ocupado = false;
        this.el.palco.removeAttribute("aria-busy");
        this.mostrarBotaoPular(false);
      }
    }
    this.focarDepois = true;
    this.desenhar();
  }

  pularAnimacao(): void {
    this.diretor?.pular();
  }

  private salvar(): void {
    if (salvarLocal(this.estado)) this.sincronizador.aoSalvarLocal();
  }

  // ---- Eventos do DOM --------------------------------------------------------

  private aoClicar(evento: MouseEvent): void {
    const alvo = (evento.target as Element | null)?.closest<HTMLElement>("[data-acao]");
    if (!alvo || alvo instanceof HTMLInputElement) return;
    const acao = alvo.dataset.acao ?? "";
    const arg = alvo.dataset.arg ?? "";
    if (acao === "pular-animacao") {
      this.pularAnimacao();
      return;
    }
    if (acao === "iniciar" && this.ui.noMenu && jornadaEmAndamento(this.estado)) {
      const aviso = `Começar uma jornada nova encerra a atual (andar ${this.estado.andar}). Continuar?`;
      if (!confirm(aviso)) return;
    }
    const comando = this.paraComando(acao, arg);
    if (comando) void this.comandar(comando);
    else this.acaoDaInterface(acao, arg);
  }

  private paraComando(acao: string, arg: string): Comando | null {
    const id = Number(arg);
    switch (acao) {
      case "iniciar":
        return { tipo: "iniciar", torre: ehIdDeTorre(arg) ? arg : this.estado.torre };
      case "turno":
        return { tipo: "turno", acaoId: arg };
      case "rota":
        return (SALAS as readonly string[]).includes(arg) ? { tipo: "rota", destino: arg as TipoDeSala } : null;
      case "pegar":
        return { tipo: "pegar", chave: arg };
      case "comprar":
        return { tipo: "comprar", chave: arg };
      case "moedas-evento":
        return { tipo: "moedasDoEvento" };
      case "continuar":
        return { tipo: "continuar" };
      case "sair-loja":
        return { tipo: "sairDaLoja" };
      case "moedas-descanso":
        return { tipo: "moedasDoDescanso" };
      case "treinar":
        return { tipo: "treinar", itemId: id };
      case "melhorar":
        return { tipo: "melhorar", itemId: id };
      case "atributo":
        return (ATRIBUTOS as readonly string[]).includes(arg) ? { tipo: "atributo", atributo: arg as Atributo } : null;
      case "equipar":
        return this.ui.mochila ? { tipo: "equipar", itemId: id } : null;
      case "equipar-melhores":
        return this.ui.mochila ? { tipo: "equiparMelhores" } : null;
      default:
        return null;
    }
  }

  private acaoDaInterface(acao: string, arg = ""): void {
    if (this.ocupado) return;
    const ui = this.ui;
    const emJornada = !ui.noMenu && !["titulo", "derrota"].includes(this.estado.tela);
    switch (acao) {
      case "mochila":
      case "perfil": {
        if (!emJornada) return;
        const abrir = !ui[acao];
        this.fecharPaineis();
        ui[acao] = abrir;
        break;
      }
      case "conta":
      case "indice":
      case "configuracoes":
      case "conquistas": {
        // Botões da barra lateral: abrem o painel ou, se já aberto, fecham.
        const abrir = this.painelDaBarra() !== acao;
        this.fecharPaineis();
        ui[acao] = abrir;
        if (acao === "conta" && !abrir) ui.aviso = null;
        if (!abrir) this.focarNaBarra = acao;
        break;
      }
      case "tela-cheia":
        void this.alternarTelaCheia();
        return;
      case "aba-perfil":
        if (arg === "equipados" || arg === "atributos") ui.abaDoPerfil = arg;
        this.desenhar();
        this.el.palco.querySelector<HTMLElement>(`#perfil-${arg}`)?.focus({ preventScroll: true });
        return;
      case "abrir-indice":
        this.fecharPaineis();
        ui.indice = true;
        ui.fichaDoIndice = null;
        this.focarDepois = true;
        break;
      case "fechar-indice":
        ui.indice = false;
        ui.fichaDoIndice = null;
        this.focarDepois = true;
        break;
      case "filtro-indice":
        if (arg === "todos" || arg === "obtidos" || arg === "faltando") ui.filtroIndice = arg;
        break;
      case "ficha-indice":
        ui.fichaDoIndice = arg;
        this.focarDepois = true;
        break;
      case "fechar-ficha-indice":
        ui.fichaDoIndice = null;
        this.focarDepois = true;
        break;
      case "limpar-filtros":
        if (this.noIndice()) {
          ui.filtroObraIndice = "todas";
          ui.filtroRaridadeIndice = "todas";
        } else {
          ui.filtroObra = "todas";
          ui.filtroRaridade = "todas";
        }
        break;
      case "menu-combate":
        if (["principal", "atacar", "especial", "forma", "consumivel"].includes(arg)) ui.menuDeCombate = arg as MenuDeCombate;
        this.focarDepois = true;
        break;
      case "aba-mochila":
        if (Object.hasOwn(abasDaMochila, arg)) ui.abaDaMochila = arg;
        this.desenhar();
        this.el.palco.querySelector<HTMLElement>(`#aba-${arg}`)?.focus({ preventScroll: true });
        return;
      case "inspecionar":
        if (ui.mochila) ui.inspecionado = Number(arg);
        break;
      case "fechar-ficha":
        ui.inspecionado = null;
        break;
      case "recomecar":
        if (!confirm("Recomeçar do 1º andar desta torre e encerrar esta jornada?")) return;
        void this.comandar({ tipo: "iniciar", torre: this.estado.torre });
        return;
      case "escolher-torre":
      case "menu":
        ui.noMenu = true;
        this.fecharPaineis();
        break;
      case "continuar-jornada":
        if (!jornadaEmAndamento(this.estado)) return;
        ui.noMenu = false;
        break;
      case "exportar":
        this.exportar();
        return;
      case "modo-animacao":
        return;
      case "sincronizar":
        void this.sincronizador.reconciliar();
        return;
      case "sair-da-conta":
        void this.sincronizador.sair().then(() => this.desenhar());
        return;
      case "tentar-servidor":
        void this.sincronizador.iniciar().then(() => this.desenhar());
        return;
      case "manter-local":
        void this.sincronizador.resolverConflito("local").then(() => this.desenhar());
        return;
      case "usar-remoto":
        void this.sincronizador.resolverConflito("remoto").then(() => this.desenhar());
        return;
      default:
        return;
    }
    this.focarDepois = true;
    this.desenhar();
  }

  private aoTeclar(evento: KeyboardEvent): void {
    if (evento.key === "Escape" && this.ocupado) {
      this.pularAnimacao();
      return;
    }
    // Esc fecha o painel aberto pela barra lateral e devolve o foco ao botão dele.
    const painel = this.painelDaBarra();
    const digitandoAqui = (evento.target as Element | null)?.closest("input:not([type=radio]), textarea, select");
    if (!this.ocupado && evento.key === "Escape" && painel && !digitandoAqui && !document.fullscreenElement) {
      evento.preventDefault();
      this.acaoDaInterface(painel);
      return;
    }
    // Esc ou Backspace voltam do submenu do combate para o menu principal.
    const digitando = (evento.target as Element | null)?.closest("input, textarea, select");
    if (!this.ocupado && !digitando && (evento.key === "Escape" || evento.key === "Backspace") && this.estado.tela === "combate" && this.ui.menuDeCombate !== "principal" && !this.ui.mochila && !this.painelDaBarra()) {
      evento.preventDefault();
      this.acaoDaInterface("menu-combate", "principal");
      return;
    }
    const aba = (evento.target as Element | null)?.closest<HTMLElement>('[role="tab"]');
    if (!aba) return;
    const chaves = aba.dataset.acao === "aba-perfil" ? ["equipados", "atributos"] : Object.keys(abasDaMochila);
    const i = chaves.indexOf(aba.dataset.arg ?? "");
    const proximo = {
      ArrowRight: (i + 1) % chaves.length,
      ArrowLeft: (i + chaves.length - 1) % chaves.length,
      Home: 0,
      End: chaves.length - 1,
    }[evento.key];
    if (proximo === undefined) return;
    evento.preventDefault();
    this.acaoDaInterface(aba.dataset.acao ?? "", chaves[proximo] ?? "");
  }

  /** O índice de itens está na tela (os filtros dele são separados dos da mochila). */
  private noIndice(): boolean {
    return this.painelDaBarra() === "indice";
  }

  /** Painel da barra lateral que está na tela (a conta tem prioridade, como no desenho). */
  private painelDaBarra(): PainelDaBarra | null {
    const ui = this.ui;
    if (ui.conta) return "conta";
    if (ui.configuracoes) return "configuracoes";
    if (ui.conquistas) return "conquistas";
    if (ui.indice && !ui.perfil && !ui.mochila) return "indice";
    return null;
  }

  private fecharPaineis(): void {
    const ui = this.ui;
    ui.conta = ui.indice = ui.configuracoes = ui.conquistas = ui.mochila = ui.perfil = false;
    ui.fichaDoIndice = null;
    ui.inspecionado = null;
  }

  /** Texto do botão que fecha um painel: volta ao menu ou à jornada. */
  private get rotuloDeVoltar(): string {
    return this.ui.noMenu || this.estado.tela === "titulo" ? "Voltar ao menu" : "Voltar à jornada";
  }

  private get telaCheiaDisponivel(): boolean {
    return typeof document.documentElement.requestFullscreen === "function" && document.fullscreenEnabled !== false;
  }

  private async alternarTelaCheia(): Promise<void> {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // O navegador recusou (por exemplo, dentro de um iframe sem permissão).
    }
  }

  private aoMudar(evento: Event): void {
    const alvo = evento.target as HTMLInputElement | null;
    if (!alvo) return;
    const filtro = alvo.dataset.acao;
    if (filtro === "filtro-obra" || filtro === "filtro-raridade" || filtro === "ordem-itens") {
      const indice = this.noIndice();
      if (filtro === "filtro-obra") this.ui[indice ? "filtroObraIndice" : "filtroObra"] = alvo.value;
      if (filtro === "filtro-raridade") this.ui[indice ? "filtroRaridadeIndice" : "filtroRaridade"] = alvo.value;
      if (filtro === "ordem-itens" && ["chegada", "raridade-desc", "raridade-asc"].includes(alvo.value)) this.ui.ordem = alvo.value as OrdemDaMochila;
      this.desenhar();
      this.el.palco.querySelector<HTMLElement>(`[data-acao="${filtro}"]`)?.focus({ preventScroll: true });
      return;
    }
    if (alvo.dataset.acao === "modo-animacao") {
      const modo = alvo.value as ModoDeAnimacao;
      this.preferencias = { animacoes: modo };
      salvarPreferencias(this.preferencias);
      this.desenhar();
    }
    if (alvo.hasAttribute("data-importar") && alvo.files?.[0]) void this.importar(alvo.files[0]);
  }

  private async aoEnviar(evento: SubmitEvent): Promise<void> {
    const form = evento.target as HTMLFormElement | null;
    if (!form || form.dataset.form !== "conta") return;
    evento.preventDefault();
    const dados = new FormData(form);
    const usuario = String(dados.get("usuario") ?? "").trim();
    const senha = String(dados.get("senha") ?? "");
    const modo = (evento.submitter as HTMLButtonElement | null)?.value === "cadastrar" ? "cadastrar" : "entrar";
    try {
      if (modo === "cadastrar") await this.sincronizador.cadastrar(usuario, senha);
      else await this.sincronizador.entrar(usuario, senha);
      this.ui.aviso = null;
    } catch (erro) {
      this.ui.aviso = erro instanceof Error ? erro.message : "Não foi possível entrar.";
    }
    this.desenhar();
  }

  // ---- Save em arquivo ---------------------------------------------------------

  private exportar(): void {
    if (this.estado.tela === "titulo") return;
    const blob = new Blob([exportarSave(this.estado)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `torre-do-eclipse-andar-${this.estado.andar}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  private async importar(arquivo: File): Promise<void> {
    const lido = importarSave(await arquivo.text());
    if (!lido.ok) {
      this.ui.aviso = "Não foi possível importar: " + lido.erro;
    } else {
      this.estado = lido.estado;
      this.salvar();
      this.ui = {
        ...interfaceInicial(),
        conta: true,
        aviso: lido.migrado ? "Save importado e convertido para o formato atual." : "Save importado.",
      };
      this.revelados.clear();
    }
    this.desenhar();
  }

  // ---- Desenho -------------------------------------------------------------------

  private mostrarBotaoPular(visivel: boolean): void {
    const arena = this.el.palco.querySelector<HTMLElement>("[data-arena]");
    arena?.querySelector(".pular-animacao")?.remove();
    if (visivel && arena) {
      arena.insertAdjacentHTML("beforeend", '<button type="button" class="pular-animacao" data-acao="pular-animacao">Pular ⏭</button>');
    }
  }

  private desenharLateral(): void {
    const estado = this.ui.noMenu ? { ...this.estado, tela: "titulo" as const } : this.estado;
    this.el.lateral.innerHTML = painelLateral(estado, this.sincronizador.status, this.sincronizador.usuario);
    const ativo = document.activeElement;
    const digitando = ativo instanceof HTMLInputElement && ativo.type !== "radio" && this.el.palco.contains(ativo);
    if (this.ui.conta && !this.ocupado && !digitando) this.el.palco.innerHTML = this.telaDaConta();
  }

  private telaDaConta(): string {
    return telaDaConta({
      estado: this.estado,
      status: this.sincronizador.status,
      usuario: this.sincronizador.usuario,
      servidorDisponivel: this.sincronizador.servidorDisponivel,
      contasOnline: this.sincronizador.contasOnline,
      aviso: this.ui.aviso,
      voltar: this.rotuloDeVoltar,
    });
  }

  desenhar(): void {
    // O CSS lê o modo para ligar ou não o movimento das cartas e barras (movimento.css).
    document.documentElement.dataset.animacoes = this.modoDeAnimacao;
    const e = this.estado;
    const ui = this.ui;
    const noMenu = ui.noMenu || e.tela === "titulo";
    const comecou = e.tela !== "titulo" && !noMenu;
    const emJornada = comecou && e.tela !== "derrota";
    const painel = this.painelDaBarra();
    this.el.menu.hidden = noMenu && !painel;
    this.el.perfil.hidden = !emJornada;
    this.el.perfil.innerHTML =
      `<span class="ico" aria-hidden="true">◆</span>${ui.perfil ? "Fechar perfil" : "Perfil"}` +
      (e.pontos && !ui.perfil ? `<span class="contador" aria-label="${e.pontos} pontos para distribuir">${e.pontos}</span>` : "");
    this.el.perfil.setAttribute("aria-expanded", String(ui.perfil));
    this.el.mochila.hidden = !emJornada;
    this.el.mochila.innerHTML = `<span class="ico" aria-hidden="true">⬡</span>${ui.mochila ? "Fechar mochila" : "Mochila"}`;
    this.el.mochila.setAttribute("aria-expanded", String(ui.mochila));
    const conquistas = conquistasDa(e.colecao);
    atualizarBarra(this.el.barra, {
      aberto: painel,
      telaCheiaDisponivel: this.telaCheiaDisponivel,
      emTelaCheia: Boolean(document.fullscreenElement),
      resumoDasConquistas: `${conquistas.filter((c) => c.obtida).length} de ${conquistas.length}`,
    });
    this.el.recomecar.hidden = !comecou;

    if (painel === "conta") this.el.palco.innerHTML = this.telaDaConta();
    else if (painel === "configuracoes")
      this.el.palco.innerHTML = telaDasConfiguracoes({
        modoDeAnimacao: this.modoDeAnimacao,
        modoSalvo: this.preferencias.animacoes,
        telaCheiaDisponivel: this.telaCheiaDisponivel,
        emTelaCheia: Boolean(document.fullscreenElement),
        voltar: this.rotuloDeVoltar,
      });
    else if (painel === "conquistas") this.el.palco.innerHTML = telaDasConquistas(e, this.rotuloDeVoltar);
    else if (painel === "indice") this.el.palco.innerHTML = telaDoIndice(e, ui, ui.fichaDoIndice, this.rotuloDeVoltar);
    else if (ui.perfil) this.el.palco.innerHTML = telaDoPerfil(e, ui);
    else if (ui.mochila) this.el.palco.innerHTML = telaDaMochila(e, ui);
    else {
      const comRegistro = !["titulo", "vitoria", "derrota"].includes(e.tela);
      this.el.palco.innerHTML = noMenu
        ? telaDoMenu(e)
        : (e.tela === "combate" ? telaDeCombate(e, ui.menuDeCombate) : telaDeSala(e)) + (comRegistro ? registroDaJornada(e) : "");
    }
    this.el.palco.dataset.tela = painel ?? (ui.perfil ? "perfil" : ui.mochila ? "mochila" : noMenu ? "titulo" : e.tela);
    // Acento visual da torre atual (no menu, o acento neutro do Eclipse).
    document.body.dataset.torre = noMenu ? "menu" : e.torre;
    this.desenharLateral();
    this.revelar();

    if (this.focarNaBarra) {
      // Painel fechado pelo próprio botão ou por Esc: o foco volta para a barra.
      this.el.barra.querySelector<HTMLElement>(`[data-acao="${this.focarNaBarra}"]`)?.focus({ preventScroll: true });
      this.focarNaBarra = null;
      this.focarDepois = false;
    }
    if (this.focarDepois) {
      // No combate: a primeira ação liberada do submenu, ou "Atacar" no menu principal.
      const seletores = ui.perfil
        ? ['[role="tab"][aria-selected="true"]']
        : e.tela === "combate" && !ui.mochila && !painel
          ? [".submenu .action:not(:disabled)", "[data-foco-menu]", ".action:not(:disabled)"]
          : ["h2"];
      for (const seletor of seletores) {
        const alvo = this.el.palco.querySelector<HTMLElement>(seletor);
        if (alvo) {
          alvo.focus({ preventScroll: true });
          break;
        }
      }
      this.focarDepois = false;
    }
  }

  /** Revelação dourada (Lendária) ou rosa (Mítica) na primeira vez que a carta aparece. */
  private revelar(): void {
    if (this.modoDeAnimacao !== "completas") return;
    const novos: HTMLElement[] = [];
    for (const item of this.el.palco.querySelectorAll<HTMLElement>(".discovery")) {
      const id = `${this.estado.andar}:${this.estado.tela}:${item.dataset.arg ?? ""}`;
      if (this.revelados.has(id)) continue;
      this.revelados.add(id);
      novos.push(item);
      // Em etapas: primeiro o ícone, depois nome, raridade e efeito (CSS em astral.css).
      item.classList.add("revelando");
      animacoesDeRevelacao[item.classList.contains("r4") ? "revelacao:mitica" : "revelacao:lendaria"]?.(item);
    }
    if (!novos.length) return;
    const pular = document.createElement("button");
    pular.type = "button";
    pular.className = "pular-revelacao";
    pular.textContent = "Pular revelação ›";
    const concluir = () => {
      for (const item of novos) {
        item.classList.remove("revelando");
        item.classList.add("revelado");
        for (const animacao of item.getAnimations({ subtree: true })) {
          try {
            animacao.finish();
          } catch {
            animacao.cancel(); // animações infinitas não têm fim
          }
        }
      }
      pular.remove();
    };
    pular.addEventListener("click", concluir, { once: true });
    novos[0]?.parentElement?.after(pular);
    window.setTimeout(concluir, 1900);
  }
}
