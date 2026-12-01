// Animações dos itens das torres de anime e das técnicas dos chefes dessas torres.
// Cada ação recebe a própria sequência, montada a partir do "desenho" (trajetória),
// da cor, do tempo de preparo e do peso definidos em src/dados/arsenal.
import { acoesDoArsenal, formasDoArsenal } from "../dados/arsenal/index.ts";
import { catalogo } from "../dados/catalogo.ts";
import type { Desenho, EstiloDeEspecial, ParametrosDeAnimacao, VisualDeForma } from "../dados/arsenal/definicao.ts";
import { torres } from "../dados/torres.ts";
import { aplicarFormaGerada, removerFormaGerada } from "../interface/heroi.ts";
import type { Cena, Ponto } from "./cena.ts";
import type { AnimacaoDeForma, AnimacaoDeGolpe, AnimacaoInimiga, ContextoDeGolpe } from "./contexto.ts";
import { juntos } from "./diretor.ts";
import {
  anel,
  angulo,
  arco,
  ceu,
  circulo,
  clarao,
  esticar,
  fantasmaDoHeroi,
  feixe,
  luz,
  marcas,
  mover,
  murchar,
  numero,
  onda,
  particulas,
  projetil,
  raio,
  rastro,
  reacaoDoHeroi,
  rotulo,
  tremor,
} from "./efeitos.ts";

type Parametros = ParametrosDeAnimacao & { estilo?: EstiloDeEspecial };

function deslocado(p: Ponto, dx: number, dy: number): Ponto {
  return { x: p.x + dx, y: p.y + dy };
}

/** Explosão de chegada: anel e faíscas na cor do golpe. */
function chegada(c: Cena, p: Ponto, cor: string, peso: number, forma: "faisca" | "brasa" | "estilhaco" | "bolha" | "floco" = "faisca") {
  return juntos(
    anel(c, p, { cor, raio: 34 + peso * 30, espessura: 3 + peso * 2, duracao: 260 + peso * 80 }),
    particulas(c, p, { cor, forma, quantidade: Math.round(8 + peso * 8), distancia: 50 + peso * 30, abertura: 360, duracao: 520 }),
  );
}

/** Desenha a trajetória de um golpe do herói. Chama `acertar` no instante do contato. */
async function desenhar(c: Cena, d: Desenho, cor: string, peso: number, acertar: () => void): Promise<void> {
  const alvo = c.inimigoCentro;
  const de = c.mao;
  const ang = angulo(de, alvo);
  switch (d) {
    case "corte": {
      const ida = mover(c, c.heroi, { dx: c.direcao.x * 0.45, dy: c.direcao.y * 0.45, duracao: 300, pausa: 0.3 });
      await c.d.esperar(150);
      await marcas(c, alvo, { cor, quantidade: 1, angulo: -38, comprimento: 90 + peso * 30, espessura: 3 + peso * 2, duracao: 170 });
      acertar();
      await juntos(ida, chegada(c, alvo, cor, peso * 0.6));
      return;
    }
    case "arco":
      await arco(c, alvo, { raio: 60 + peso * 30, de: -140, ate: 190, cor, espessura: 8 + peso * 4, duracao: 260 });
      acertar();
      await chegada(c, alvo, cor, peso, "brasa");
      return;
    case "triplo": {
      const ida = mover(c, c.heroi, { dx: c.direcao.x * 0.5, dy: c.direcao.y * 0.5, duracao: 420, pausa: 0.4 });
      for (const [i, a] of [-35, 25, 90].entries()) {
        await marcas(c, deslocado(alvo, (i - 1) * 10, 0), { cor, quantidade: 1, angulo: a, comprimento: 95, espessura: 3 + peso * 2, duracao: 110 });
      }
      acertar();
      await juntos(ida, chegada(c, alvo, cor, peso));
      return;
    }
    case "estocada": {
      const ida = mover(c, c.heroi, { dx: c.direcao.x * 0.55, dy: c.direcao.y * 0.55, duracao: 260, pausa: 0.3 });
      await rastro(c, de, alvo, { cor, espessura: 2 + peso * 3, duracao: 160 });
      acertar();
      await juntos(ida, particulas(c, alvo, { cor, forma: "faisca", quantidade: 10, distancia: 70, direcao: ang, abertura: 50, duracao: 420 }));
      return;
    }
    case "onda":
      await onda(c, de, alvo, { cor, largura: 45 + peso * 30, duracao: 280 });
      acertar();
      await chegada(c, alvo, cor, peso);
      return;
    case "raio":
      await juntos(raio(c, de, alvo, { cor, espessura: 4 + peso * 4, duracao: 160, desvio: 14 }), clarao(c, cor, 160, 0.25));
      acertar();
      await chegada(c, alvo, cor, peso);
      return;
    case "raio-ceu": {
      void ceu(c, "#0b1020", 700, 0.6);
      const topo = { x: alvo.x + 12, y: -20 };
      await c.d.esperar(160);
      await juntos(raio(c, topo, alvo, { cor, espessura: 8 + peso * 6, segmentos: 12, desvio: 26, duracao: 220 }), clarao(c, cor, 220, 0.5));
      acertar();
      await juntos(tremor(c, 4 + peso * 4, 260), chegada(c, alvo, cor, peso));
      return;
    }
    case "feixe": {
      const disparo = feixe(c, de, alvo, { cor, espessura: 16 + peso * 22, duracao: 340 });
      await c.d.esperar(110);
      acertar();
      await juntos(disparo, chegada(c, alvo, cor, peso));
      return;
    }
    case "esfera":
      await projetil(c, de, alvo, { cor, forma: "esfera", tamanho: 34 + peso * 36, fantasmas: 2, duracao: 320, altura: 10 });
      acertar();
      await juntos(luz(c, alvo, { cor, raio: 50 + peso * 30, duracao: 320 }), chegada(c, alvo, cor, peso), tremor(c, 3 + peso * 3, 220));
      return;
    case "disco":
      await projetil(c, de, alvo, { cor, forma: "esfera", tamanho: 26 + peso * 10, giro: 5, fantasmas: 3, duracao: 300 });
      acertar();
      await juntos(marcas(c, alvo, { cor, quantidade: 1, angulo: 0, comprimento: 110, espessura: 4, duracao: 160 }), chegada(c, alvo, cor, peso));
      return;
    case "espiral": {
      const disparo = feixe(c, de, alvo, { cor, espessura: 12 + peso * 10, duracao: 330 });
      void raio(c, de, alvo, { cor: "#fff3d6", segmentos: 18, desvio: 18, duracao: 300 });
      await c.d.esperar(120);
      acertar();
      await juntos(disparo, arco(c, alvo, { raio: 40, de: 0, ate: 340, cor, espessura: 4, duracao: 260 }));
      return;
    }
    case "garras":
      await marcas(c, alvo, { cor, quantidade: 3 + Math.round(peso), angulo: 42, comprimento: 100, espessura: 3 + peso * 2, duracao: 140 });
      acertar();
      await chegada(c, alvo, cor, peso, "estilhaco");
      return;
    case "punhos": {
      for (let i = 0; i < 5; i++) {
        void projetil(c, de, deslocado(alvo, ((i * 37) % 50) - 25, ((i * 23) % 40) - 20), { cor, forma: "mao", tamanho: 20 + peso * 8, duracao: 200, atraso: i * 70 });
      }
      await c.d.esperar(220);
      acertar();
      await juntos(tremor(c, 3 + peso * 3, 320), chegada(c, alvo, cor, peso));
      return;
    }
    case "chuva": {
      for (let i = 0; i < 8; i++) {
        const x = alvo.x + ((i * 29) % 90) - 45;
        void projetil(c, { x: x - 30, y: -10 }, { x, y: alvo.y + ((i * 13) % 30) - 15 }, { cor, forma: "agulha", tamanho: 16, orientar: true, duracao: 260, atraso: i * 45 });
      }
      await c.d.esperar(300);
      acertar();
      await chegada(c, alvo, cor, peso);
      return;
    }
    case "pilar": {
      const chao = { x: alvo.x, y: c.altura + 10 };
      await juntos(anel(c, deslocado(alvo, 0, 40), { cor, raio: 50, espessura: 4, achatado: 0.3, duracao: 220 }), tremor(c, 3, 200));
      const subida = feixe(c, chao, deslocado(alvo, 0, -60), { cor, espessura: 40 + peso * 20, duracao: 360 });
      await c.d.esperar(120);
      acertar();
      await juntos(subida, particulas(c, alvo, { cor, forma: "estilhaco", quantidade: 14, distancia: 80, direcao: -90, abertura: 120 }));
      return;
    }
    case "explosao":
      await luz(c, alvo, { cor, raio: 30, duracao: 160 });
      acertar();
      await juntos(
        luz(c, alvo, { cor, raio: 70 + peso * 40, duracao: 380, pico: 0.9 }),
        clarao(c, cor, 220, 0.45),
        tremor(c, 4 + peso * 4, 300),
        chegada(c, alvo, cor, peso, "brasa"),
      );
      return;
    case "tiro":
      await projetil(c, de, alvo, { cor, forma: "bala", tamanho: 10 + peso * 6, orientar: true, fantasmas: 3, duracao: 150 });
      acertar();
      await chegada(c, alvo, cor, peso * 0.7);
      return;
    case "arremesso":
      await projetil(c, de, alvo, { cor, forma: "kunai", tamanho: 18 + peso * 6, orientar: true, altura: 24, giro: 1, duracao: 300 });
      acertar();
      await chegada(c, alvo, cor, peso * 0.8);
      return;
    case "investida": {
      await mover(c, c.heroi, { dx: c.direcao.x * 0.75, dy: c.direcao.y * 0.75, duracao: 220, pausa: 0 });
      acertar();
      await juntos(chegada(c, alvo, cor, peso), tremor(c, 3 + peso * 3, 240));
      await mover(c, c.heroi, { dx: 0, dy: 0, duracao: 240 });
      return;
    }
    case "esticar":
      await esticar(c, de, alvo, { cor, espessura: 8 + peso * 4, duracao: 520, aoChegar: acertar });
      await chegada(c, alvo, cor, peso * 0.6);
      return;
    case "chamas": {
      const jato = particulas(c, de, { cor, forma: "brasa", quantidade: 22, distancia: Math.hypot(alvo.x - de.x, alvo.y - de.y), direcao: ang, abertura: 22, duracao: 420, tamanho: 12 });
      await c.d.esperar(260);
      acertar();
      await juntos(jato, luz(c, alvo, { cor, raio: 60 + peso * 30, duracao: 360 }), chegada(c, alvo, cor, peso, "brasa"));
      return;
    }
    case "tremor":
      await mover(c, c.heroi, { dy: -16, duracao: 220, pausa: 0.2 });
      acertar();
      await juntos(
        tremor(c, 8 + peso * 6, 420),
        anel(c, deslocado(alvo, 0, 36), { cor, raio: 110, espessura: 5, achatado: 0.25, duracao: 420 }),
        particulas(c, alvo, { cor, forma: "estilhaco", quantidade: 16, distancia: 90, direcao: -90, abertura: 160 }),
        clarao(c, cor, 200, 0.3),
      );
      return;
    case "vortice":
      await juntos(
        arco(c, alvo, { raio: 70, de: 0, ate: 330, cor, espessura: 4, duracao: 320 }),
        arco(c, alvo, { raio: 46, de: 180, ate: 520, cor, espessura: 3, duracao: 320 }),
        particulas(c, alvo, { cor, forma: "ponto", quantidade: 16, distancia: 80, convergir: true, duracao: 380 }),
      );
      acertar();
      await chegada(c, alvo, cor, peso);
      return;
    case "fios": {
      for (let i = 0; i < 4; i++) void rastro(c, de, deslocado(alvo, (i - 1.5) * 18, (i % 2 ? -1 : 1) * 22), { cor, espessura: 1.5, duracao: 220, atraso: i * 50 });
      await c.d.esperar(320);
      acertar();
      await marcas(c, alvo, { cor, quantidade: 4, angulo: 12, comprimento: 100, espessura: 2, duracao: 160 });
      return;
    }
    case "veneno":
      await projetil(c, de, alvo, { cor, forma: "esfera", tamanho: 30, altura: 34, duracao: 360 });
      acertar();
      await juntos(chegada(c, alvo, cor, peso, "bolha"), particulas(c, alvo, { cor, forma: "bolha", quantidade: 12, distancia: 40, direcao: -90, abertura: 80, duracao: 800 }));
      return;
    case "mordida":
      await juntos(
        marcas(c, deslocado(alvo, 0, -14), { cor, quantidade: 3, angulo: 18, comprimento: 80, espessura: 4, duracao: 150 }),
        marcas(c, deslocado(alvo, 0, 14), { cor, quantidade: 3, angulo: -18, comprimento: 80, espessura: 4, duracao: 150 }),
      );
      acertar();
      await juntos(tremor(c, 4, 200), chegada(c, alvo, cor, peso, "estilhaco"));
      return;
  }
}

function acaoDeAtaque(p: Parametros, habilidade: boolean): AnimacaoDeGolpe {
  return async ({ c, impacto, final }: ContextoDeGolpe) => {
    if (habilidade) await luz(c, c.mao, { cor: p.cor, raio: 20 + p.preparo / 14, duracao: p.preparo });
    else await c.d.esperar(Math.min(120, p.preparo / 2));
    await desenhar(c, p.desenho, p.cor, p.peso, () => impacto(final ? 1.5 : 1));
  };
}

function acaoDeConsumivel(p: Parametros): AnimacaoDeGolpe {
  return async ({ c, impacto }) => {
    await juntos(
      particulas(c, c.heroiCentro, { cor: p.cor, forma: "ponto", quantidade: 10, distancia: 50, convergir: true, duracao: 380 }),
      luz(c, c.heroiCentro, { cor: p.cor, raio: 40, duracao: 380 }),
    );
    impacto();
    await anel(c, c.heroiCentro, { cor: "#8efdc7", raio: 50 + p.peso * 20, espessura: 4, duracao: 380 });
  };
}

/** Ativação de um especial: mostra o recurso ficando pronto ao redor do herói. */
function ativacao(nome: string, p: Parametros): AnimacaoDeGolpe {
  return async ({ c, impacto }) => {
    impacto();
    const h = c.heroiCentro;
    const efeito: Promise<void> =
      p.estilo === "fumaca" || p.estilo === "areia"
        ? particulas(c, h, { cor: p.cor, forma: p.estilo === "areia" ? "ponto" : "fumaca", quantidade: 18, distancia: 60, abertura: 360, duracao: 700, tamanho: p.estilo === "areia" ? 6 : 16 })
        : p.estilo === "luz"
          ? juntos(clarao(c, p.cor, 260, 0.6), luz(c, h, { cor: p.cor, raio: 70, duracao: 520 }))
          : p.estilo === "sombra"
            ? juntos(ceu(c, "#0a0612", 700, 0.6), circulo(c, h, { cor: p.cor, raio: 60, duracao: 640, achatado: 0.35 }))
            : p.estilo === "clone"
              ? juntos(fantasmaDoHeroi(c, { dx: -34, cor: p.cor, duracao: 560 }), fantasmaDoHeroi(c, { dx: 34, cor: p.cor, duracao: 560, atraso: 80 }))
              : p.estilo === "teleporte"
                ? juntos(c.d.animar(c.heroi, [{ opacity: 1 }, { opacity: 0.15 }, { opacity: 1 }], { duration: 480 }), anel(c, h, { cor: p.cor, raio: 46, duracao: 480 }))
                : p.estilo === "gelo"
                  ? particulas(c, h, { cor: p.cor, forma: "floco", quantidade: 16, distancia: 64, convergir: true, duracao: 560 })
                  : p.estilo === "intimidacao"
                    ? juntos(ceu(c, "#2a0610", 600, 0.5), anel(c, h, { cor: p.cor, raio: 120, espessura: 6, duracao: 520 }), tremor(c, 6, 360))
                    : circulo(c, h, { cor: p.cor, raio: 66, duracao: 620 });
    await juntos(efeito, rotulo(c, nome, p.cor));
  };
}

/** Quando o especial evita o golpe: o inimigo avança e erra, cada estilo de um jeito. */
function evasiva(p: Parametros): (c: Cena) => Promise<void> {
  return async (c) => {
    const ida = mover(c, c.inimigo, {
      dx: (c.heroiCentro.x - c.inimigoCentro.x) * 0.45,
      dy: (c.heroiCentro.y - c.inimigoCentro.y) * 0.45,
      duracao: 420,
      pausa: 0.3,
    });
    await c.d.esperar(180);
    const h = c.heroiCentro;
    const texto =
      p.estilo === "escudo" ? "BLOQUEADO" : p.estilo === "teleporte" ? "SUMIU" : p.estilo === "intimidacao" ? "PARALISADO" : p.estilo === "sombra" ? "PRESO" : "EVITADO";
    void numero(c, h, texto, "evitado");
    const reacao: Promise<void> =
      p.estilo === "escudo"
        ? anel(c, h, { cor: p.cor, raio: 58, espessura: 6, duracao: 380 })
        : p.estilo === "teleporte"
          ? juntos(mover(c, c.heroi, { dx: -40, dy: -10, duracao: 380, pausa: 0.4 }), fantasmaDoHeroi(c, { dx: 0, cor: p.cor, duracao: 380 }))
          : p.estilo === "clone"
            ? juntos(fantasmaDoHeroi(c, { dx: 0, cor: p.cor, duracao: 300 }), particulas(c, h, { cor: "#f2f2f2", forma: "fumaca", quantidade: 10, distancia: 40, abertura: 360 }))
            : p.estilo === "fumaca" || p.estilo === "areia"
              ? juntos(c.d.animar(c.heroi, [{ opacity: 1 }, { opacity: 0.25 }, { opacity: 1 }], { duration: 420 }), particulas(c, h, { cor: p.cor, forma: p.estilo === "areia" ? "ponto" : "fumaca", quantidade: 14, distancia: 50, abertura: 360 }))
              : p.estilo === "gelo"
                ? juntos(particulas(c, c.inimigoCentro, { cor: p.cor, forma: "floco", quantidade: 12, distancia: 40, convergir: true }), c.d.animar(c.inimigo, [{ filter: "brightness(1)" }, { filter: "brightness(1.6) hue-rotate(160deg)" }, { filter: "brightness(1)" }], { duration: 520 }))
                : p.estilo === "intimidacao" || p.estilo === "sombra"
                  ? juntos(anel(c, c.inimigoCentro, { cor: p.cor, raio: 50, espessura: 4, duracao: 420 }), tremor(c, 3, 260))
                  : juntos(clarao(c, p.cor, 200, 0.4), mover(c, c.heroi, { dx: -28, duracao: 380, pausa: 0.3 }));
    await juntos(ida, reacao);
  };
}

// ---- Formas geradas ----------------------------------------------------------

function animacaoDeForma(nome: string, v: VisualDeForma & { cor: string }): AnimacaoDeForma {
  return {
    entrada: async (c, id) => {
      await mover(c, c.heroi, { dy: 6, escala: 0.95, duracao: 240, pausa: 0.4 });
      await juntos(
        particulas(c, c.heroiCentro, { cor: v.aura, forma: v.particula, quantidade: 16, distancia: 70, convergir: true, duracao: 420 }),
        luz(c, c.heroiCentro, { cor: v.aura, raio: 60, duracao: 420, pico: 0.8 }),
      );
      c.heroi.dataset.forma = id;
      aplicarFormaGerada(c.heroi, id);
      await juntos(
        anel(c, c.heroiCentro, { cor: v.aura, raio: 80 * (v.escala ?? 1), espessura: 5, duracao: 460 }),
        particulas(c, c.heroiCentro, { cor: v.aura, forma: v.particula, quantidade: 14, distancia: 80, direcao: -90, abertura: 200, duracao: 760 }),
        (v.escala ?? 1) > 1.1 ? tremor(c, 6, 320) : clarao(c, v.aura, 180, 0.35),
        rotulo(c, nome, v.aura),
      );
    },
    saida: async (c) => {
      await juntos(
        ...v.camadas.map((camada) => murchar(c, ".acc-" + camada, 380)),
        particulas(c, c.heroiCentro, { cor: v.aura, forma: v.particula, quantidade: 10, distancia: 56, direcao: -90, abertura: 160, duracao: 700 }),
      );
      c.heroi.dataset.forma = "";
      removerFormaGerada(c.heroi);
      await juntos(mover(c, c.heroi, { dy: 4, escala: 0.97, duracao: 340, pausa: 0.3 }), rotulo(c, "Forma encerrada", "#cdbbe0", 700));
    },
  };
}

// ---- Registro ----------------------------------------------------------------

export const acoesDoArsenalAnimadas: Record<string, AnimacaoDeGolpe> = {};
export const evasivasDoArsenal: Record<string, (c: Cena) => Promise<void>> = {};
export const formasDoArsenalAnimadas: Record<string, AnimacaoDeForma> = {};


for (const [id, p] of acoesDoArsenal) {
  if (id.startsWith("golpe:")) acoesDoArsenalAnimadas[id] = acaoDeAtaque(p, false);
  else if (id.startsWith("habilidade:")) acoesDoArsenalAnimadas[id] = acaoDeAtaque(p, true);
  else if (id.startsWith("consumivel:")) acoesDoArsenalAnimadas[id] = acaoDeConsumivel(p);
  else if (id.startsWith("especial:")) {
    const chave = id.slice("especial:".length);
    const nome = catalogo[chave]?.efeitos.especial?.nome ?? "Especial";
    acoesDoArsenalAnimadas[id] = ativacao(nome, p);
    evasivasDoArsenal[id] = evasiva(p);
  }
}

for (const [id, visual] of formasDoArsenal) {
  const nome = Object.values(catalogo)
    .flatMap((i) => i.efeitos.formas ?? [])
    .find((f) => f.id === id)?.nome;
  formasDoArsenalAnimadas[id] = animacaoDeForma(nome ?? "Transformação", visual);
}

// ---- Técnicas dos chefes das torres --------------------------------------------

/** Cor da técnica a partir do símbolo e do nome (estável entre execuções). */
function corDaTecnica(nome: string): string {
  const cores = ["#ff6b6b", "#ffb347", "#ffe066", "#7cff9a", "#6fd3ff", "#9b8cff", "#ff8fd8", "#f2f2f2"];
  let h = 0;
  for (const ch of nome) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return cores[h % cores.length] ?? "#ffffff";
}

function preparacaoDoChefe(cor: string, variante: number): AnimacaoInimiga {
  return async ({ c, impacto }) => {
    impacto();
    const centro = c.inimigoCentro;
    if (variante % 3 === 0) await luz(c, centro, { cor, raio: 64, duracao: 460 });
    else if (variante % 3 === 1) await arco(c, centro, { cor, raio: 56, de: 0, ate: 300, espessura: 5, duracao: 420 });
    else await particulas(c, centro, { cor, forma: "faisca", quantidade: 18, distancia: 70, convergir: true, duracao: 460 });
  };
}

function golpeDoChefe(cor: string, variante: number): AnimacaoInimiga {
  return async ({ c, impacto }) => {
    const de = c.inimigoCentro;
    const alvo = c.heroiCentro;
    switch (variante % 4) {
      case 0: {
        const disparo = feixe(c, de, alvo, { cor, espessura: 44, duracao: 480 });
        await c.d.esperar(150);
        impacto();
        await juntos(disparo, reacaoDoHeroi(c, 1.4));
        return;
      }
      case 1:
        await onda(c, de, alvo, { cor, largura: 80, duracao: 300 });
        impacto();
        await juntos(marcas(c, alvo, { cor, quantidade: 3, angulo: -30, comprimento: 90 }), reacaoDoHeroi(c, 1.3));
        return;
      case 2:
        await projetil(c, de, alvo, { cor, forma: "esfera", tamanho: 60, altura: 30, duracao: 400 });
        impacto();
        await juntos(luz(c, alvo, { cor, raio: 80, duracao: 380 }), tremor(c, 8, 320), reacaoDoHeroi(c, 1.4));
        return;
      default: {
        const ida = mover(c, c.inimigo, { dx: (alvo.x - de.x) * 0.6, dy: (alvo.y - de.y) * 0.6, duracao: 420, pausa: 0.25 });
        await c.d.esperar(200);
        impacto();
        await juntos(ida, anel(c, alvo, { cor, raio: 70, espessura: 6, duracao: 360 }), tremor(c, 7, 300), reacaoDoHeroi(c, 1.4));
      }
    }
  };
}

export const inimigosDasTorres: Record<string, AnimacaoInimiga> = {};
for (const torre of Object.values(torres)) {
  if (torre.id === "classica") continue;
  for (const andar of torre.andares) {
    const m = andar.inimigo.mecanica;
    if (m?.tipo !== "tecnica") continue;
    const cor = corDaTecnica(m.nome);
    const variante = andar.numero + m.nome.length;
    inimigosDasTorres[m.animacao + ":preparacao"] = preparacaoDoChefe(cor, variante);
    inimigosDasTorres[m.animacao + ":pesado"] = golpeDoChefe(cor, variante);
  }
}
