// Visual de cada transformação na arena e a combinação de duas formas no mesmo corpo.
//
// O herói é um esqueleto em SVG (src/interface/heroi.ts): cada traço de forma fica
// dentro do grupo da parte do corpo onde nasce (cabeça, tronco, braço, costas,
// quadril), então herda tudo o que o corpo faz: pose, escala, quique, avanço,
// esquiva e recuo de dano. Este módulo só decide QUAIS traços ligar e com quais
// cores; o desenho de cada traço está em heroi.ts e o estilo em formas.css.
import { formasDoArsenal } from "../dados/arsenal/index.ts";
import type { Camada, VisualDeForma } from "../dados/arsenal/definicao.ts";

/** Como a aura envolve o contorno do corpo (filtro #f-forma do SVG). */
export type Contorno = "brilho" | "manto" | "sombra";
/** Postura do corpo enquanto a forma está ativa. */
export type Pose = "base" | "agachado" | "felino" | "investida" | "imponente" | "meditacao";
/** Movimento contínuo do corpo (continua visível com o herói parado). */
export type Ritmo = "respirar" | "picos" | "quique" | "elastico" | "pesado";

export interface VisualDaArena {
  aura: string;
  corpo?: string;
  borda?: string;
  /** Cor dos olhos. */
  olho?: string;
  /** Cor das marcas e manchas sobre a pele (padrão: a aura). */
  tinta?: string;
  camadas: readonly Camada[];
  escala?: number;
  pose?: Pose;
  ritmo?: Ritmo;
  contorno?: Contorno;
  /** Quantas caudas (1 a 9) quando a forma tem a camada "caudas". */
  caudas?: number;
  /** Espessura dos membros (padrão 10). */
  membros?: number;
}

/**
 * Região do corpo que cada traço ocupa. Duas formas ativas não podem pôr dois traços
 * na mesma região: a forma que define a silhueta fica com ela. Traços sem região
 * (aura em volta do corpo) sempre se somam.
 */
export const REGIOES_DAS_CAMADAS: Readonly<Record<Camada, readonly string[]>> = {
  "cabelo-dourado": ["cabelo"],
  "cabelo-erguido": ["cabelo"],
  "cabelo-nuvem": ["cabelo"],
  orelhas: ["topo-da-cabeca"],
  chifre: ["topo-da-cabeca"],
  sabio: ["olhos"],
  sobrancelhas: ["olhos"],
  bigodes: ["bochechas"],
  marcas: ["pele"],
  manchas: ["pele"],
  "punho-gigante": ["mao"],
  garras: ["mao"],
  serra: ["cabelo", "mao"],
  asa: ["costas"],
  kagune: ["quadril"],
  caudas: ["quadril"],
  vapor: [],
  "vapor-ombros": [],
  faiscas: [],
  chamas: [],
  espiral: [],
  tambores: [],
  nuvens: [],
};

export const TODAS_AS_CAMADAS = Object.keys(REGIOES_DAS_CAMADAS) as Camada[];

/** Formas do catálogo original: cada uma com traços e postura próprios. */
const FORMAS_DO_CATALOGO: Readonly<Record<string, VisualDaArena>> = {
  "forma:gear-2": {
    aura: "#ff9fb1",
    corpo: "#8a3346",
    borda: "#ffb3c0",
    camadas: ["vapor", "vapor-ombros"],
    pose: "agachado",
    ritmo: "respirar",
  },
  "forma:gear-3": {
    aura: "#ffb08a",
    borda: "#ffc4a6",
    camadas: ["punho-gigante", "vapor-ombros"],
    pose: "investida",
  },
  "forma:gear-4": {
    aura: "#ff6a7a",
    corpo: "#4a1820",
    borda: "#ff6a7a",
    tinta: "#120408",
    camadas: ["marcas", "vapor", "vapor-ombros"],
    escala: 1.14,
    pose: "imponente",
    ritmo: "quique",
    contorno: "manto",
    membros: 14,
  },
  "forma:gear-5": {
    aura: "#ffffff",
    corpo: "#f4f1ec",
    borda: "#ffffff",
    olho: "#2a1420",
    camadas: ["cabelo-nuvem", "sobrancelhas", "vapor-ombros", "nuvens"],
    ritmo: "elastico",
  },
  "forma:manto-da-kurama": {
    aura: "#ff8a1e",
    borda: "#ff9a3c",
    olho: "#ffb347",
    camadas: ["orelhas", "bigodes", "caudas", "chamas"],
    caudas: 1,
    pose: "investida",
    contorno: "manto",
  },
  "forma:modo-chakra-da-kurama": {
    aura: "#ffd34d",
    corpo: "#e8a92a",
    borda: "#fff1a8",
    olho: "#ff9a3c",
    tinta: "#1a0f06",
    camadas: ["orelhas", "bigodes", "marcas", "caudas", "chamas"],
    caudas: 9,
    pose: "imponente",
    contorno: "manto",
  },
  "forma:super-saiyajin": {
    aura: "#ffd84a",
    borda: "#ffe36b",
    olho: "#7ef0e0",
    camadas: ["cabelo-dourado", "faiscas"],
    pose: "imponente",
    ritmo: "picos",
  },
  "forma:black-asta": {
    aura: "#3a2450",
    corpo: "#120b18",
    borda: "#8a7a9a",
    olho: "#ff4d5e",
    camadas: ["asa", "chifre"],
    pose: "investida",
    contorno: "sombra",
  },
  "forma:amaru": {
    aura: "#8fd0ff",
    corpo: "#3a5c94",
    borda: "#bfe7ff",
    camadas: ["tambores", "faiscas"],
    escala: 1.18,
    pose: "imponente",
    membros: 12,
  },
  "forma:leopardo-hibrido": {
    aura: "#ffc86a",
    corpo: "#a8742c",
    borda: "#ffc86a",
    tinta: "#2a1a08",
    camadas: ["orelhas", "manchas", "garras"],
    pose: "felino",
  },
  "forma:forma-motosserra": {
    aura: "#ff4d5e",
    borda: "#ff6a7a",
    camadas: ["serra"],
    pose: "investida",
  },
  "forma:explosao-de-100": {
    aura: "#d38bff",
    borda: "#f3c8ff",
    camadas: ["cabelo-erguido", "espiral"],
    pose: "imponente",
    ritmo: "picos",
  },
  "forma:kagune-rinkaku": {
    aura: "#c3263a",
    olho: "#ff2a3e",
    camadas: ["kagune"],
    pose: "investida",
  },
  "forma:modo-sabio": {
    aura: "#6fd88a",
    borda: "#9ef0b0",
    olho: "#ffd34d",
    camadas: ["sabio"],
    pose: "meditacao",
  },
};

/** Personalidade extra das formas das torres de anime (além das camadas dos dados). */
const AJUSTES_DAS_FORMAS_GERADAS: Readonly<Record<string, Partial<VisualDaArena> & { extras?: readonly Camada[] }>> = {
  "forma:kaioken-x2": { contorno: "manto" },
  "forma:kaioken-x10": { contorno: "manto", ritmo: "picos" },
  "forma:kaioken-x20": { contorno: "manto", ritmo: "picos" },
  "forma:super-saiyajin-2": { ritmo: "picos", pose: "imponente" },
  "forma:super-saiyajin-3": { ritmo: "picos", pose: "imponente" },
  "forma:super-saiyajin-blue": { pose: "imponente" },
  "forma:ultra-instinto": { extras: ["vapor-ombros"], pose: "meditacao" },
  "forma:oozaru": { extras: ["caudas"], caudas: 1, pose: "felino" },
  "forma:oitavo-portao": { contorno: "manto", ritmo: "picos" },
  "forma:sexto-portao": { ritmo: "picos" },
  "forma:susanoo": { contorno: "manto" },
  "forma:selo-nivel-2": { contorno: "sombra" },
  "forma:forma-demonio-negro": { contorno: "sombra", pose: "investida" },
  "forma:furia-do-berserker": { contorno: "sombra", pose: "felino" },
  "forma:receptaculo-de-sukuna": { extras: ["bigodes"], tinta: "#1a0610" },
  "forma:rei-das-maldicoes": { extras: ["bigodes"], tinta: "#1a0610", pose: "imponente" },
  "forma:resurreccion-pantera": { pose: "felino" },
  "forma:terpsichora": { pose: "felino" },
  "forma:getsuga-final": { contorno: "sombra" },
  "forma:kakuja-centopeia": { pose: "investida" },
  "forma:forma-hibrida": { pose: "investida" },
  "forma:garou-monstro": { contorno: "sombra", pose: "felino" },
  "forma:modo-de-mob": { extras: ["espiral"] },
  "forma:full-cowl-100": { extras: ["faiscas"] },
};

function daFormaGerada(id: string, v: VisualDeForma): VisualDaArena {
  const ajuste = AJUSTES_DAS_FORMAS_GERADAS[id] ?? {};
  const camadas = new Set<Camada>(v.camadas);
  for (const c of ajuste.extras ?? []) camadas.add(c);
  // Faíscas e brasas da partícula viram traço do corpo: a forma "elétrica" ganha raios no contorno.
  if (v.particula === "faisca") camadas.add("faiscas");
  const escala = v.escala ?? 1;
  const gigante = escala >= 1.2;
  if (gigante && camadas.has("vapor")) camadas.add("vapor-ombros");
  const visual: VisualDaArena = {
    aura: v.aura,
    camadas: [...camadas],
    escala,
    pose: gigante ? "imponente" : camadas.has("garras") ? "felino" : "base",
    ritmo: gigante ? "pesado" : "respirar",
    contorno: "brilho",
  };
  if (v.corpo) visual.corpo = v.corpo;
  if (v.borda) visual.borda = v.borda;
  if (gigante) visual.membros = 12 + Math.round((escala - 1.2) * 10);
  const { extras: _extras, ...resto } = ajuste;
  return { ...visual, ...resto };
}

/** Visual de uma forma na arena (null para ids desconhecidos). */
export function visualDaForma(id: string): VisualDaArena | null {
  const doCatalogo = FORMAS_DO_CATALOGO[id];
  if (doCatalogo) return doCatalogo;
  const gerada = formasDoArsenal.get(id);
  return gerada ? daFormaGerada(id, gerada) : null;
}

/** Resultado da combinação das formas ativas num corpo só. */
export interface FormasNoCorpo {
  /** Forma que define a silhueta (a ativada por último). */
  principal: string;
  /** Outra forma ativa, reconhecível pela aura externa e pelos traços que não disputam região. */
  segunda: string;
  /** Todas as camadas visíveis. */
  camadas: Camada[];
  /** Camadas que vêm da segunda forma (pintadas com as cores dela). */
  daSegunda: Camada[];
  /** Camadas da segunda forma que perderam a região para a principal. */
  cedidas: Camada[];
  contorno: Contorno;
  pose: Pose;
  ritmo: Ritmo;
  caudas: number;
  /** Variáveis CSS do elemento do herói. */
  variaveis: Record<string, string>;
}

/**
 * Junta as formas ativas (na ordem em que foram ativadas) num corpo só.
 * A mais recente define a silhueta; da outra ficam os traços compatíveis, a aura
 * externa (halo) e as cores dos próprios traços.
 */
export function combinarFormas(ids: readonly string[]): FormasNoCorpo | null {
  const visuais = ids.map((id) => ({ id, v: visualDaForma(id) })).filter((x): x is { id: string; v: VisualDaArena } => !!x.v);
  const p = visuais.at(-1);
  if (!p) return null;
  const s = visuais.length > 1 ? visuais.at(-2) : undefined;

  const ocupadas = new Set<string>();
  const camadas: Camada[] = [];
  // Na própria forma, o cabelo erguido (SSJ3, Gotenks) vence o dourado: a cor dourada vem da aura.
  const daPrincipal = [...p.v.camadas].sort((a, b) => Number(b === "cabelo-erguido") - Number(a === "cabelo-erguido"));
  for (const c of daPrincipal) {
    if (camadas.includes(c) || REGIOES_DAS_CAMADAS[c].some((r) => ocupadas.has(r))) continue;
    camadas.push(c);
    for (const r of REGIOES_DAS_CAMADAS[c]) ocupadas.add(r);
  }
  const daSegunda: Camada[] = [];
  const cedidas: Camada[] = [];
  for (const c of s?.v.camadas ?? []) {
    if (camadas.includes(c)) continue;
    if (REGIOES_DAS_CAMADAS[c].some((r) => ocupadas.has(r))) {
      cedidas.push(c);
      continue;
    }
    camadas.push(c);
    daSegunda.push(c);
    for (const r of REGIOES_DAS_CAMADAS[c]) ocupadas.add(r);
  }

  const escala = Math.max(p.v.escala ?? 1, s?.v.escala ?? 1);
  const caudas = daSegunda.includes("caudas") ? (s?.v.caudas ?? 3) : (p.v.caudas ?? 3);
  const corpo = p.v.corpo ?? s?.v.corpo;
  const variaveis: Record<string, string> = {
    "--aura": p.v.aura,
    "--heroi-borda": p.v.borda ?? p.v.aura,
    "--escala-forma": String(escala),
    "--membro": String(Math.max(p.v.membros ?? 10, s?.v.membros ?? 10)),
    "--tinta": p.v.tinta ?? p.v.aura,
  };
  if (corpo) variaveis["--heroi-corpo"] = corpo;
  if (p.v.olho) variaveis["--olho"] = p.v.olho;
  if (s) {
    variaveis["--aura-2"] = s.v.aura;
    variaveis["--borda-2"] = s.v.borda ?? s.v.aura;
    variaveis["--tinta-2"] = s.v.tinta ?? s.v.aura;
    if (s.v.corpo) variaveis["--corpo-2"] = s.v.corpo;
  }
  return {
    principal: p.id,
    segunda: s?.id ?? "",
    camadas,
    daSegunda,
    cedidas,
    contorno: p.v.contorno ?? "brilho",
    pose: p.v.pose ?? s?.v.pose ?? "base",
    ritmo: p.v.ritmo ?? s?.v.ritmo ?? "respirar",
    caudas: Math.max(1, Math.min(9, caudas)),
    variaveis,
  };
}

/** Atributos data-* do herói para as formas ativas (texto HTML ou dataset). */
export function atributosDasFormas(ids: readonly string[]): Record<string, string> {
  const f = combinarFormas(ids);
  if (!f) return { forma: "" };
  return {
    forma: f.principal,
    formas: ids.filter((id) => visualDaForma(id)).join(" "),
    segundaForma: f.segunda,
    camadas: f.camadas.join(" "),
    daSegunda: f.daSegunda.join(" "),
    contorno: f.contorno,
    pose: f.pose,
    ritmo: f.ritmo,
    caudas: String(f.caudas),
  };
}

const ATRIBUTOS = ["formas", "segundaForma", "camadas", "daSegunda", "contorno", "pose", "ritmo", "caudas"] as const;
const VARIAVEIS = ["--aura", "--heroi-borda", "--heroi-corpo", "--escala-forma", "--membro", "--tinta", "--olho", "--aura-2", "--borda-2", "--tinta-2", "--corpo-2"];

function kebab(nome: string): string {
  return nome.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
}

/**
 * Fase das animações contínuas. A tela é redesenhada depois de cada turno; com a fase
 * tirada do relógio, caudas, aura e vapor continuam do mesmo ponto em vez de recomeçar.
 */
function fase(): string {
  const agora = typeof performance !== "undefined" ? performance.now() : 0;
  return `-${((agora % 60000) / 1000).toFixed(3)}s`;
}

/** Atributos do elemento do herói como texto HTML (para o desenho da arena). */
export function htmlDasFormas(ids: readonly string[]): string {
  const f = combinarFormas(ids);
  const attrs = atributosDasFormas(ids);
  let html = ` data-forma="${attrs.forma}"`;
  for (const nome of ATRIBUTOS) if (attrs[nome]) html += ` data-${kebab(nome)}="${attrs[nome]}"`;
  const estilo = Object.entries(f?.variaveis ?? {}).map(([k, v]) => `${k}:${v}`);
  estilo.push(`--fase:${fase()}`);
  return html + ` style="${estilo.join(";")}"`;
}

/** Aplica as formas ativas a um herói já desenhado (durante as animações do turno). */
export function aplicarFormas(el: HTMLElement, ids: readonly string[]): void {
  const f = combinarFormas(ids);
  const attrs = atributosDasFormas(ids);
  el.dataset.forma = attrs.forma ?? "";
  for (const nome of ATRIBUTOS) {
    const valor = attrs[nome];
    if (valor) el.dataset[nome] = valor;
    else delete el.dataset[nome];
  }
  for (const nome of VARIAVEIS) el.style.removeProperty(nome);
  for (const [k, v] of Object.entries(f?.variaveis ?? {})) el.style.setProperty(k, v);
  if (!el.style.getPropertyValue("--fase")) el.style.setProperty("--fase", fase());
}

/** Formas ativas registradas no elemento do herói, na ordem de ativação. */
export function formasNoHeroi(el: HTMLElement): string[] {
  return (el.dataset.formas ?? "").split(" ").filter(Boolean);
}

/** Camadas visíveis agora no herói. */
export function camadasNoHeroi(el: HTMLElement): Camada[] {
  return (el.dataset.camadas ?? "").split(" ").filter(Boolean) as Camada[];
}
