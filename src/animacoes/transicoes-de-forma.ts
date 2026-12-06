// Transições de ativação e saída das formas no corpo do herói.
//
// vestirForma liga a forma (data-camadas, cores, pose, escala) e faz cada traço novo
// crescer a partir do ponto do corpo onde nasce: caudas do quadril, orelhas e cabelo
// do alto da cabeça, punho gigante da mão. Cores, aura do contorno, pose e escala
// mudam por transição CSS (src/estilos/formas.css), então o corpo e os traços mudam juntos.
// despirForma faz o caminho inverso e devolve o corpo à outra forma ativa, se houver.
import type { Camada } from "../dados/arsenal/definicao.ts";
import { aplicarFormas, camadasNoHeroi, combinarFormas, formasNoHeroi } from "../interface/visual-das-formas.ts";
import type { Cena } from "./cena.ts";
import { juntos } from "./diretor.ts";

/** Ponto do corpo (coordenadas do viewBox do herói) de onde cada traço nasce. */
const ANCORAS: Readonly<Record<Camada, string>> = {
  "cabelo-dourado": "62px 33px",
  "cabelo-erguido": "62px 33px",
  "cabelo-nuvem": "62px 33px",
  orelhas: "62px 32px",
  chifre: "57px 30px",
  sabio: "68px 41px",
  sobrancelhas: "68px 36px",
  bigodes: "67px 47px",
  marcas: "62px 76px",
  manchas: "62px 76px",
  "punho-gigante": "103px 66px",
  garras: "104px 66px",
  serra: "62px 30px",
  asa: "50px 64px",
  kagune: "52px 88px",
  caudas: "53px 91px",
  chamas: "62px 56px",
  vapor: "62px 80px",
  "vapor-ombros": "62px 56px",
  faiscas: "62px 80px",
  espiral: "62px 78px",
  tambores: "62px 80px",
  nuvens: "62px 134px",
};

function ancora(el: Element, camada: Camada): string {
  if (el.classList.contains("serra-braco")) return "86px 68px";
  if (el.classList.contains("chamas-cabeca")) return "62px 32px";
  return ANCORAS[camada];
}

function elementos(c: Cena, camada: Camada): SVGElement[] {
  return [...c.heroi.querySelectorAll<SVGElement>(`.acc-${camada}`)];
}

/** Animações criadas aqui (as animações e transições do CSS ficam intactas). */
function soDoScript(a: Animation): boolean {
  return !("animationName" in a) && !("transitionProperty" in a);
}

function crescer(c: Cena, el: SVGElement, camada: Camada, duracao: number, atraso: number): Promise<void> {
  const origem = ancora(el, camada);
  return c.d.animar(
    el,
    [
      { transformOrigin: origem, transformBox: "view-box", transform: "scale(0)", opacity: 0 },
      { transformOrigin: origem, transformBox: "view-box", transform: "scale(1.15)", opacity: 1, offset: 0.7 },
      { transformOrigin: origem, transformBox: "view-box", transform: "scale(1)", opacity: 1 },
    ],
    { duration: duracao, delay: atraso, easing: "cubic-bezier(.2,.9,.3,1.3)", fill: "backwards" },
  );
}

function recolher(c: Cena, el: SVGElement, camada: Camada, duracao: number): Promise<void> {
  const origem = ancora(el, camada);
  return c.d.animar(
    el,
    [
      { transformOrigin: origem, transformBox: "view-box", transform: "scale(1)", opacity: 1 },
      { transformOrigin: origem, transformBox: "view-box", transform: "scale(0)", opacity: 0 },
    ],
    { duration: duracao, easing: "ease-in", fill: "forwards" },
  );
}

/**
 * Liga a forma no corpo (somando-se à que já estiver ativa) e faz os traços novos
 * crescerem de onde nascem. Resolve quando os traços terminam de crescer.
 */
export async function vestirForma(c: Cena, id: string, duracao = 460): Promise<void> {
  const antes = new Set(camadasNoHeroi(c.heroi));
  const formas = formasNoHeroi(c.heroi).filter((f) => f !== id);
  formas.push(id);
  aplicarFormas(c.heroi, formas);
  const novas = camadasNoHeroi(c.heroi).filter((camada) => !antes.has(camada));
  await juntos(...novas.flatMap((camada, i) => elementos(c, camada).map((el) => crescer(c, el, camada, duracao, i * 70))));
}

/**
 * Recolhe os traços que só essa forma mantinha e devolve o corpo à forma que sobrar
 * (ou ao normal). Resolve depois que cores, pose e escala voltam.
 */
export async function despirForma(c: Cena, id: string, duracao = 420): Promise<void> {
  const restantes = formasNoHeroi(c.heroi).filter((f) => f !== id);
  const ficam = new Set(combinarFormas(restantes)?.camadas ?? []);
  const somem = camadasNoHeroi(c.heroi).filter((camada) => !ficam.has(camada));
  const alvos = somem.flatMap((camada) => elementos(c, camada).map((el) => ({ el, camada })));
  await juntos(...alvos.map(({ el, camada }) => recolher(c, el, camada, duracao)));
  aplicarFormas(c.heroi, restantes);
  for (const { el } of alvos) for (const a of el.getAnimations()) if (soDoScript(a)) a.cancel();
  await c.d.esperar(380);
}

/** Troca imediata, sem animação (modo de animações reduzidas). */
export function vestirSemAnimacao(c: Cena, id: string): void {
  const formas = formasNoHeroi(c.heroi).filter((f) => f !== id);
  formas.push(id);
  aplicarFormas(c.heroi, formas);
}

export function despirSemAnimacao(c: Cena, id: string): void {
  aplicarFormas(
    c.heroi,
    formasNoHeroi(c.heroi).filter((f) => f !== id),
  );
}
