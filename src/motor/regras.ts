// Regras que mudaram depois da versão original. O jogo usa REGRAS_ATUAIS; o teste
// de equivalência troca para REGRAS_ORIGINAIS e confere, passo a passo, que o motor
// ainda reproduz o jogo original com as regras de antes.
export interface Regras {
  /** Vida máxima a mais por ponto de atributo gasto em defesa. */
  pvPorPontoDeDefesa: number;
  /** Energia máxima a mais por ponto de atributo gasto em defesa. */
  energiaPorPontoDeDefesa: number;
  /** Quantos poderes podem ficar equipados ao mesmo tempo. */
  espacosDePoder: number;
  /** Quantas transformações podem ficar ativas ao mesmo tempo (de itens diferentes). */
  formasSimultaneas: number;
  /** Chance de crítico e de esquiva dos itens (Haki da Observação, Byakugan…). */
  criticoEEsquiva: boolean;
}

export const REGRAS_ATUAIS: Readonly<Regras> = {
  pvPorPontoDeDefesa: 10,
  energiaPorPontoDeDefesa: 3,
  espacosDePoder: 3,
  formasSimultaneas: 2,
  criticoEEsquiva: true,
};

export const REGRAS_ORIGINAIS: Readonly<Regras> = {
  pvPorPontoDeDefesa: 0,
  energiaPorPontoDeDefesa: 0,
  espacosDePoder: 1,
  formasSimultaneas: 1,
  criticoEEsquiva: false,
};

let atuais: Readonly<Regras> = REGRAS_ATUAIS;

export function regras(): Readonly<Regras> {
  return atuais;
}

/** Só para testes: troca as regras em vigor e devolve as anteriores. */
export function usarRegras(novas: Readonly<Regras>): Readonly<Regras> {
  const antes = atuais;
  atuais = novas;
  return antes;
}

/** Crítico multiplica o dano do golpe por 1,5. */
export const MULTIPLICADOR_DO_CRITICO = 1.5;
/** Limites de chance somando todos os itens e formas. */
export const CRITICO_MAXIMO = 50;
export const ESQUIVA_MAXIMA = 40;
