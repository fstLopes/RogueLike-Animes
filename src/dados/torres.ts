// Torres do jogo. Cada torre descreve seus andares: inimigo, região (arco),
// história, se é chefe e qual item o evento daquele andar sempre oferece.
// A Torre clássica é a jornada original (20 andares) e mantém as mesmas regras.
import type { EstadoDaPartida, IdDaTorre, Inimigo, Mecanica, TipoDeSala } from "../dominio/tipos.ts";
import { historiasDeEncontro, historiasDeSala, regioes as regioesClassicas } from "./andares.ts";
import { inimigos as inimigosClassicos } from "./inimigos.ts";
import { regras } from "../motor/regras.ts";
import { arcosDaTorre } from "./torres/conteudo.ts";

export interface Regiao {
  nome: string;
  /** Classe de cenário da arena (cores do céu e do eclipse). */
  tema: string;
  /** Título da sala de evento nesta região. */
  evento: string;
  historias: { evento: string; loja: string; descanso: string };
}

export interface AndarDaTorre {
  numero: number;
  inimigo: Inimigo;
  regiao: Regiao;
  indiceDaRegiao: number;
  historia: readonly [string, string];
  /** Andar de chefe (a cada 5): combate obrigatório, mais XP e moedas. */
  chefe: boolean;
  /** Chefe do arco (último andar da região). */
  chefeDoArco: boolean;
  /** Item que o evento deste andar sempre oferece, se ainda não foi obtido. */
  treino?: string;
}

export interface Torre {
  id: IdDaTorre;
  nome: string;
  /** Anime cujos itens aparecem com mais frequência (null = todos iguais). */
  obra: string | null;
  descricao: string;
  simbolo: string;
  cor: string;
  total: number;
  nivelMaximo: number;
  /** XP por vitória: [inimigo comum, chefe]. */
  xpPorVitoria: readonly [number, number];
  /** XP para subir do nível informado para o seguinte. */
  xpParaSubir: (nivel: number) => number;
  regioes: readonly Regiao[];
  andares: readonly AndarDaTorre[];
}

/** Salas oferecidas ao sair do andar anterior: o mesmo ritmo de 5 andares da torre original. */
export function salasDoAndar(andar: number): TipoDeSala[] {
  switch (andar % 5) {
    case 0:
      return ["chefe"];
    case 2:
      return ["combate", "evento"];
    case 3:
      return ["combate", "loja"];
    case 4:
      return ["combate", "descanso"];
    default:
      return ["combate"];
  }
}

// ---- Torre clássica ----------------------------------------------------------

function torreClassica(): Torre {
  const regioes: Regiao[] = regioesClassicas.map((r, i) => ({
    nome: r.nome,
    tema: r.tema,
    evento: r.evento,
    historias: {
      evento: historiasDeSala.evento[i] ?? historiasDeSala.evento[0],
      loja: historiasDeSala.loja[i] ?? historiasDeSala.loja[0],
      descanso: historiasDeSala.descanso[i] ?? historiasDeSala.descanso[0],
    },
  }));
  const treinos: Record<number, string> = { 2: "leopard", 12: "resp_agua", 17: "db_kame" };
  const andares = inimigosClassicos.map((inimigo, i): AndarDaTorre => {
    const numero = i + 1;
    const indiceDaRegiao = Math.floor(i / 5);
    const andar: AndarDaTorre = {
      numero,
      inimigo,
      regiao: regioes[indiceDaRegiao] ?? regioes[0]!,
      indiceDaRegiao,
      historia: historiasDeEncontro[i] ?? ["Torre", inimigo.nome + " bloqueia o caminho."],
      chefe: numero % 5 === 0,
      chefeDoArco: numero % 5 === 0,
    };
    const treino = treinos[numero];
    if (treino) andar.treino = treino;
    return andar;
  });
  return {
    id: "classica",
    nome: "Torre clássica",
    obra: null,
    descricao: "A jornada original: East Blue, País das Ondas, Castelo Infinito e Arena do Ki.",
    simbolo: "◐",
    cor: "#ffc779",
    total: andares.length,
    nivelMaximo: 10,
    xpPorVitoria: [2, 3],
    xpParaSubir: () => 3,
    regioes,
    andares,
  };
}

// ---- Torres de anime (5 arcos de 10 andares) ----------------------------------

export type Papel = "comum" | "subchefe" | "chefe";

/**
 * Força dos inimigos das torres de 50 andares. A curva foi ajustada simulando centenas
 * de partidas com o jogador automático (tests/ajudantes/jogador-esperto.ts): quem luta
 * em quase todo andar vence ~3 em 4; quem alterna lutas e salas especiais vence cerca
 * de metade. Os chefes dos arcos (andares 10 a 40) ficam mais difíceis a cada arco,
 * para que as derrotas não se concentrem só no último andar.
 */
export const ESCALA = {
  pvInicial: 42,
  pvPorAndar: 12,
  pvQuadratico: 0.036,
  ataqueInicial: 11,
  ataquePorAndar: 1.45,
  pesadoSobreAtaque: 2.2,
  papel: {
    comum: { pv: 1, ataque: 1, pesado: 1 },
    subchefe: { pv: 1.35, ataque: 1.08, pesado: 1.1 },
    chefe: { pv: 1.62, ataque: 1.12, pesado: 1.18 },
  },
  /** O chefe do último andar já é o mais forte pela curva; não precisa do bônus inteiro de chefe. */
  final: { pv: 1.5, ataque: 1.08, pesado: 1.12 },
} as const;

export function atributosDoInimigo(andar: number, papel: Papel, ultimo = false): Pick<Inimigo, "pv" | "ataque" | "ataquePesado"> {
  const m = ultimo && papel === "chefe" ? ESCALA.final : ESCALA.papel[papel];
  const n = andar - 1;
  const pv = ESCALA.pvInicial + ESCALA.pvPorAndar * n + ESCALA.pvQuadratico * n * n;
  const ataque = ESCALA.ataqueInicial + ESCALA.ataquePorAndar * n;
  return {
    pv: Math.round(pv * m.pv),
    ataque: Math.round(ataque * m.ataque),
    ataquePesado: Math.round(ataque * ESCALA.pesadoSobreAtaque * m.pesado),
  };
}

export interface InimigoDoArco {
  nome: string;
  simbolo: string;
  drop: string;
  chance: number;
  historia: readonly [string, string];
  mecanica?: Exclude<Mecanica, { tipo: "tecnica" }> | { tipo: "tecnica"; nome: string };
}

export interface ArcoDeTorre {
  regiao: Regiao;
  /** Quatro inimigos comuns: andares 1–4 e, mais fortes, 6–9 do arco. */
  comuns: readonly [InimigoDoArco, InimigoDoArco, InimigoDoArco, InimigoDoArco];
  /** 5º andar do arco. */
  subchefe: InimigoDoArco;
  /** 10º andar do arco. */
  chefe: InimigoDoArco;
  /** Item garantido no evento do arco: [andar dentro do arco, chave]. */
  treino?: readonly [number, string];
}

export interface DefinicaoDeTorre {
  id: Exclude<IdDaTorre, "classica">;
  nome: string;
  obra: string;
  descricao: string;
  simbolo: string;
  cor: string;
  arcos: readonly ArcoDeTorre[];
  /** Ajuste fino da força dos inimigos desta torre (o arsenal de cada obra é diferente). */
  forca?: { pv: number; ataque: number };
}

function montarTorre(d: DefinicaoDeTorre): Torre {
  const andares: AndarDaTorre[] = [];
  d.arcos.forEach((arco, indiceDaRegiao) => {
    for (let k = 1; k <= 10; k++) {
      const numero = indiceDaRegiao * 10 + k;
      const papel: Papel = k === 10 ? "chefe" : k === 5 ? "subchefe" : "comum";
      const base = papel === "chefe" ? arco.chefe : papel === "subchefe" ? arco.subchefe : arco.comuns[k > 5 ? k - 6 : k - 1]!;
      const segundaVez = papel === "comum" && k > 5;
      let mecanica: Mecanica | undefined;
      if (base.mecanica?.tipo === "tecnica") {
        mecanica = { tipo: "tecnica", nome: base.mecanica.nome, animacao: `inimigo:${d.id}:${numero}` };
      } else if (base.mecanica) {
        mecanica = base.mecanica;
      }
      const atributos = atributosDoInimigo(numero, papel, numero === d.arcos.length * 10);
      const forca = d.forca ?? { pv: 1, ataque: 1 };
      atributos.pv = Math.round(atributos.pv * forca.pv);
      atributos.ataque = Math.round(atributos.ataque * forca.ataque);
      atributos.ataquePesado = Math.round(atributos.ataquePesado * forca.ataque);
      // Quem escapa de golpes um turno a cada três tem menos vida para compensar.
      if (mecanica?.tipo === "esquiva") atributos.pv = Math.round(atributos.pv * (1 - 0.12 * mecanica.tiposQueFalham.length));
      const inimigo: Inimigo = {
        nome: base.nome,
        ...atributos,
        drop: base.drop,
        chanceDeDrop: base.chance,
        simbolo: base.simbolo,
      };
      if (mecanica) inimigo.mecanica = mecanica;
      const historia: readonly [string, string] = segundaVez
        ? [base.historia[0], `${base.nome} volta mais forte para barrar a subida.`]
        : base.historia;
      const andar: AndarDaTorre = {
        numero,
        inimigo,
        regiao: arco.regiao,
        indiceDaRegiao,
        historia,
        chefe: papel !== "comum",
        chefeDoArco: papel === "chefe",
      };
      if (arco.treino && arco.treino[0] === k) andar.treino = arco.treino[1];
      andares.push(andar);
    }
  });
  return {
    id: d.id,
    nome: d.nome,
    obra: d.obra,
    descricao: d.descricao,
    simbolo: d.simbolo,
    cor: d.cor,
    total: andares.length,
    nivelMaximo: 30,
    xpPorVitoria: [2, 4],
    // A cada 5 níveis, subir pede 1 XP a mais.
    xpParaSubir: (nivel) => 3 + Math.floor((nivel - 1) / 5),
    regioes: d.arcos.map((a) => a.regiao),
    andares,
  };
}

export const torres: Readonly<Record<IdDaTorre, Torre>> = {
  classica: torreClassica(),
  ...(Object.fromEntries(arcosDaTorre.map((d) => [d.id, montarTorre(d)])) as Record<Exclude<IdDaTorre, "classica">, Torre>),
};

/** Torre clássica primeiro e, depois, as torres de anime na ordem de src/dados/torres/conteudo.ts. */
export const idsDasTorres: readonly IdDaTorre[] = ["classica", ...arcosDaTorre.map((d) => d.id)];

/** Obras que têm torre própria (destaque no índice e conquistas de mestre). */
export const obrasDasTorres: readonly string[] = arcosDaTorre.map((d) => d.obra);

export function ehIdDeTorre(valor: unknown): valor is IdDaTorre {
  return typeof valor === "string" && (idsDasTorres as readonly string[]).includes(valor);
}

export function torreDe(estado: Pick<EstadoDaPartida, "torre">): Torre {
  return torres[estado.torre] ?? torres.classica;
}

export function andarDaTorre(estado: Pick<EstadoDaPartida, "torre" | "andar">, andar = estado.andar): AndarDaTorre {
  const torre = torreDe(estado);
  const dados = torre.andares[andar - 1];
  if (!dados) throw new Error(`Andar ${andar} não existe na ${torre.nome}.`);
  return dados;
}

/** Inimigo do andar com a força em vigor (na torre clássica, ajustada por regras()). */
export function inimigoDaPartida(estado: Pick<EstadoDaPartida, "torre" | "andar">): Inimigo {
  const inimigo = andarDaTorre(estado).inimigo;
  const forca = regras().forcaDaTorreClassica;
  const torre = torreDe(estado);
  if (torre.id !== "classica" || (forca.pv === 1 && forca.ataque === 1)) return inimigo;
  // 1 no primeiro andar, a força inteira no último.
  const t = Math.sqrt((estado.andar - 1) / (torre.total - 1));
  const pv = 1 + (forca.pv - 1) * t;
  const ataque = 1 + (forca.ataque - 1) * t;
  return {
    ...inimigo,
    pv: Math.round(inimigo.pv * pv),
    ataque: Math.round(inimigo.ataque * ataque),
    ataquePesado: Math.round(inimigo.ataquePesado * ataque),
  };
}

/** Salas que o jogador pode escolher ao sair do andar atual (vazio no último andar). */
export function rotasDaPartida(estado: Pick<EstadoDaPartida, "torre" | "andar">): TipoDeSala[] {
  return estado.andar >= torreDe(estado).total ? [] : salasDoAndar(estado.andar + 1);
}

/** Andar equivalente na curva de raridade da Torre clássica (1 a 20). */
export function andarDeRaridade(estado: Pick<EstadoDaPartida, "torre">, andar: number): number {
  if (estado.torre === "classica") return andar;
  return 1 + Math.round(((andar - 1) * 19) / 49);
}

/** Inimigos de todas as torres que deixam cair a chave (para a ficha do item). */
export function origensDoDrop(chave: string): { torre: Torre; inimigo: Inimigo }[] {
  const vistos = new Set<string>();
  const origens: { torre: Torre; inimigo: Inimigo }[] = [];
  for (const torre of Object.values(torres)) {
    for (const andar of torre.andares) {
      const id = torre.id + andar.inimigo.nome;
      if (andar.inimigo.drop === chave && !vistos.has(id)) {
        vistos.add(id);
        origens.push({ torre, inimigo: andar.inimigo });
      }
    }
  }
  return origens;
}
