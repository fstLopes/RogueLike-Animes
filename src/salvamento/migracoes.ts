// Migração dos formatos antigos de save para o formato atual.
//
// Versão 1: o jogo original (arquivo HTML único) gravava o objeto `state` inteiro em
// localStorage["torre-do-eclipse-1"], com campos em inglês e `version: 1`.
// Versão 2: envelope { formato, versao, salvoEm, estado } com o estado em português.
//
// Versão 3: o estado ganhou `torre` (torres de anime de 50 andares). Saves antigos
// continuam na Torre clássica.
//
// Versão 4: até duas transformações ao mesmo tempo e o índice de itens (`colecao`).
//
// Versão 5: arsenal de Attack on Titan revisto. O Equipamento de Manobra 3D virou arma
// (com o Ataque Giratório), o Martelo de Cristal virou o poder Titã Martelo de Guerra
// e o Ataque Giratório (poder) e o Plano de Armin saíram do catálogo.
//
// Para criar a versão 6: aumente VERSAO_ATUAL, escreva `migrarV5ParaV6` e registre em `migracoes`.
import { catalogo } from "../dados/catalogo.ts";
import type { EstadoDaPartida, FormaAtiva, Slot, Tela, TipoDeSala } from "../dominio/tipos.ts";
import { SaveInvalido } from "./validacao.ts";

export const FORMATO = "torre-do-eclipse";
export const VERSAO_ATUAL = 5;

export interface ArquivoDeSave {
  formato: typeof FORMATO;
  versao: number;
  salvoEm: string;
  estado: unknown;
}

const telasV1: Record<string, Tela> = {
  fight: "combate",
  reward: "recompensa",
  route: "rota",
  event: "evento",
  shop: "loja",
  rest: "descanso",
  win: "vitoria",
  lose: "derrota",
};
const slotsV1: Record<string, Slot> = {
  head: "cabeca",
  body: "tronco",
  legs: "calca",
  feet: "pes",
  weapon: "arma",
  power: "poder",
  passive: "passiva",
  consumable: "consumivel",
};
const salasV1: Record<string, TipoDeSala> = { fight: "combate", event: "evento", shop: "loja", rest: "descanso", boss: "chefe" };

type Objeto = Record<string, any>;

/** O jogo original só carregava saves com version 1 e uma destas telas. */
export function pareceSaveV1(dados: unknown): dados is Objeto {
  const o = dados as Objeto | null;
  return !!o && typeof o === "object" && o.version === 1 && typeof o.view === "string" && o.view in telasV1;
}

/** Converte o `state` do jogo original para o estado da versão 2. */
export function migrarV1(antigo: Objeto): EstadoDaPartida {
  const itens = Array.isArray(antigo.items)
    ? antigo.items.map((i: Objeto) => ({
        id: i.id,
        chave: i.key,
        slot: slotsV1[i.slot] ?? i.slot,
        xp: i.xp ?? 0,
        melhoria: i.upgrade ?? 0,
      }))
    : [];
  const equipados: Objeto = {};
  for (const [slot, ids] of Object.entries((antigo.equipped ?? {}) as Objeto)) {
    const novo = slotsV1[slot];
    if (novo && novo !== "consumivel" && Array.isArray(ids)) equipados[novo] = ids;
  }
  // Mesma correção que o jogo original fazia ao carregar: obtidos inclui a mochila
  // e a sala não oferece de novo o que já foi obtido.
  const obtidos = [...new Set([...(Array.isArray(antigo.obtained) ? antigo.obtained : []), ...itens.map((i: Objeto) => i.chave)])];
  const sala: Objeto = { ...(antigo.room ?? {}) };
  if (Array.isArray(sala.items)) sala.itens = sala.items.filter((chave: string) => !obtidos.includes(chave));
  delete sala.items;
  if (sala.money !== undefined) sala.moedas = sala.money;
  if (sala.earnedXp !== undefined) sala.xpGanho = sala.earnedXp;
  delete sala.money;
  delete sala.earnedXp;

  const tela = telasV1[antigo.view] ?? "titulo";
  let batalha: EstadoDaPartida["batalha"] = null;
  const b = antigo.battle as Objeto | undefined;
  if (tela === "combate" && b) {
    const usados = (b.used ?? {}) as Objeto;
    let forma: FormaAtiva | null = null;
    if (b.form) {
      const item = itens.find((i: Objeto) => i.id === b.form.item);
      const definida = item ? catalogo[item.chave]?.efeitos.formas?.find((f) => f.nome === b.form.name) : undefined;
      if (definida) {
        forma = { id: definida.id, nome: definida.nome, atk: b.form.atk, def: b.form.def, turnos: b.form.turns, itemId: b.form.item };
      }
    }
    batalha = {
      pv: b.hp,
      energia: b.energy,
      pvInimigo: b.enemyHp,
      turno: b.turn,
      pratica: { ...(b.practice ?? {}) },
      primeiroGolpe: !!b.firstHit,
      defendeuAntes: !!b.blockedLast,
      combo: b.combo ?? 0,
      formas: forma ? [forma] : [],
      // No jogo original só havia uma transformação por luta.
      formasUsadas: forma ? [forma.itemId] : usados.form ? equipadosV1(antigo) : [],
      especiaisUsados: Object.keys(usados)
        .filter((k) => /^\d+$/.test(k) && usados[k])
        .map(Number),
      veu: null,
    };
  }

  return {
    torre: "classica",
    colecao: [...obtidos],
    tela,
    andar: antigo.floor,
    nivel: antigo.level,
    xp: antigo.xp,
    moedas: antigo.coins,
    proximoId: antigo.nextId,
    itens,
    historico: Array.isArray(antigo.history)
      ? antigo.history.map((h: Objeto) => ({ andar: h.floor, tipo: salasV1[h.kind] ?? h.kind }))
      : [],
    equipados,
    pontos: antigo.points ?? 0,
    bonus: { atk: antigo.bonus?.atk ?? 0, def: antigo.bonus?.def ?? 0, res: antigo.bonus?.res ?? 0 },
    registro: Array.isArray(antigo.log) ? antigo.log : [],
    ultimoDerrotado: antigo.lastDefeated ?? null,
    obtidos,
    sala,
    batalha,
  } as EstadoDaPartida;
}

/** Migrações de envelope: cada função leva da versão N para N+1. */
const migracoes: Record<number, (estado: unknown) => unknown> = {
  2: (estado) => migrarV2ParaV3(estado),
  3: (estado) => migrarV3ParaV4(estado),
  4: (estado) => migrarV4ParaV5(estado),
};

function equipadosV1(antigo: Objeto): number[] {
  const e = (antigo.equipped ?? {}) as Record<string, unknown>;
  return Object.values(e).flatMap((v) => (Array.isArray(v) ? v : v == null ? [] : [v])).filter((v): v is number => typeof v === "number");
}

/** Itens que mudaram de chave ou de slot na v5; `null` = saiu do catálogo. */
const MUDANCAS_V5: Record<string, { chave: string; slot: Slot } | null> = {
  at_manobra: { chave: "at_manobra", slot: "arma" },
  at_martelo: { chave: "at_titan_martelo", slot: "poder" },
  at_giro: null,
  at_plano_armin: null,
};

/**
 * v4 → v5: aplica MUDANCAS_V5. Itens removidos somem da mochila e das listas; itens
 * que trocaram de slot continuam na mochila, mas saem do equipamento (o jogador
 * equipa de novo no slot novo).
 */
export function migrarV4ParaV5(estado: unknown): unknown {
  if (!estado || typeof estado !== "object" || Array.isArray(estado)) return estado;
  const e = { ...(estado as Objeto) };
  const trocar = (chave: unknown): unknown => {
    if (typeof chave !== "string" || !Object.hasOwn(MUDANCAS_V5, chave)) return chave;
    return MUDANCAS_V5[chave]?.chave ?? null;
  };
  const trocarLista = (valor: unknown): unknown =>
    Array.isArray(valor) ? [...new Set(valor.map(trocar).filter((c) => c !== null))] : valor;

  const tirarDoEquipamento = new Set<unknown>();
  if (Array.isArray(e.itens)) {
    e.itens = e.itens.flatMap((valor: unknown) => {
      if (!valor || typeof valor !== "object") return [valor];
      const item = valor as Objeto;
      if (typeof item.chave !== "string" || !Object.hasOwn(MUDANCAS_V5, item.chave)) return [item];
      tirarDoEquipamento.add(item.id);
      const destino = MUDANCAS_V5[item.chave];
      return destino ? [{ ...item, chave: destino.chave, slot: destino.slot }] : [];
    });
  }
  const restantes = new Set(Array.isArray(e.itens) ? e.itens.map((i: Objeto) => i?.id) : []);
  if (e.equipados && typeof e.equipados === "object" && !Array.isArray(e.equipados)) {
    e.equipados = Object.fromEntries(
      Object.entries(e.equipados as Objeto).map(([slot, ids]) => [slot, Array.isArray(ids) ? ids.filter((id) => !tirarDoEquipamento.has(id)) : ids]),
    );
  }
  e.obtidos = trocarLista(e.obtidos);
  e.colecao = trocarLista(e.colecao);
  if (e.sala && typeof e.sala === "object" && !Array.isArray(e.sala)) {
    const sala = { ...(e.sala as Objeto) };
    if (Array.isArray(sala.itens)) sala.itens = trocarLista(sala.itens);
    if (sala.drop !== undefined && sala.drop !== null) sala.drop = trocar(sala.drop);
    e.sala = sala;
  }
  const b = e.batalha as Objeto | null | undefined;
  if (b && typeof b === "object" && !Array.isArray(b)) {
    const existe = (id: unknown) => restantes.has(id);
    e.batalha = {
      ...b,
      pratica: b.pratica && typeof b.pratica === "object" ? Object.fromEntries(Object.entries(b.pratica as Objeto).filter(([id]) => existe(Number(id)))) : b.pratica,
      formasUsadas: Array.isArray(b.formasUsadas) ? b.formasUsadas.filter(existe) : b.formasUsadas,
      especiaisUsados: Array.isArray(b.especiaisUsados) ? b.especiaisUsados.filter(existe) : b.especiaisUsados,
    };
  }
  return e;
}

/**
 * v3 → v4: até duas transformações ao mesmo tempo (`forma` vira `formas`, `formaUsada`
 * vira a lista de itens que já transformaram) e o índice de itens (`colecao`), que
 * começa com tudo o que a jornada salva já obteve.
 */
export function migrarV3ParaV4(estado: unknown): unknown {
  if (!estado || typeof estado !== "object" || Array.isArray(estado)) return estado;
  const e = { ...(estado as Objeto) };
  if (!Array.isArray(e.colecao)) e.colecao = Array.isArray(e.obtidos) ? [...e.obtidos] : [];
  const b = e.batalha as Objeto | null | undefined;
  if (b && typeof b === "object" && !Array.isArray(b.formas)) {
    const { forma, formaUsada, ...resto } = b;
    const ativa = forma && typeof forma === "object" ? (forma as Objeto) : null;
    const equipados = Object.values((e.equipados ?? {}) as Record<string, unknown>).flatMap((v) => (Array.isArray(v) ? v : []));
    e.batalha = {
      ...resto,
      formas: ativa ? [ativa] : [],
      formasUsadas: ativa ? [ativa.itemId] : formaUsada ? equipados : [],
    };
  }
  return e;
}

/** v2 → v3: toda jornada salva antes das torres de anime pertence à Torre clássica. */
export function migrarV2ParaV3(estado: unknown): unknown {
  if (!estado || typeof estado !== "object" || Array.isArray(estado)) return estado;
  return { torre: "classica", ...(estado as Objeto) };
}

/** Aceita um envelope (qualquer versão até a atual) ou o state cru do jogo original. */
export function paraVersaoAtual(dados: unknown): unknown {
  if (pareceSaveV1(dados)) return migrarV1(dados);
  const envelope = dados as Partial<ArquivoDeSave> | null;
  if (!envelope || typeof envelope !== "object" || envelope.formato !== FORMATO) {
    throw new SaveInvalido("Arquivo não é um save da Torre do Eclipse.");
  }
  const versao = envelope.versao;
  if (typeof versao !== "number" || !Number.isInteger(versao) || versao < 2) throw new SaveInvalido("Versão de save desconhecida.");
  if (versao > VERSAO_ATUAL) throw new SaveInvalido("Este save foi criado por uma versão mais nova do jogo.");
  let estado = envelope.estado;
  for (let v = versao; v < VERSAO_ATUAL; v++) {
    const migrar = migracoes[v];
    if (!migrar) throw new SaveInvalido(`Falta a migração da versão ${v}.`);
    estado = migrar(estado);
  }
  return estado;
}
