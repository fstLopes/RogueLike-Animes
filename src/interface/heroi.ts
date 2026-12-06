// Silhueta do herói na arena, montada como um esqueleto de grupos SVG:
//
//   h-escala ─ h-ritmo ─ h-pose ─┬ h-aura (brilho difuso)
//                                ├ h-entorno-tras (tambores, espiral)
//                                ├ h-silhueta  ← filtro #f-forma: aura que contorna o corpo
//                                │   ├ h-costas (asa, kagune, caudas: atrás do corpo)
//                                │   └ h-corpo
//                                │       ├ pernas, braço de trás
//                                │       ├ h-tronco-g  (marcas, manchas, chamas dos ombros)
//                                │       ├ h-cabeca-g  (orelhas, chifre, cabelos, olhos, marcas do rosto)
//                                │       └ h-braco-g   (punho, punho gigante, garras, lâmina)
//                                └ h-entorno (vapor, faíscas, nuvens: na frente do corpo)
//
// Cada traço de forma (classe `acc acc-<camada>`) fica dentro do grupo da parte do
// corpo onde nasce, então herda a escala, a pose, o ritmo e todo deslocamento do
// herói. O que liga cada traço é o atributo data-camadas (src/interface/visual-das-formas.ts
// e src/estilos/formas.css). Os desenhos são originais e genéricos, não sprites oficiais.
import { htmlDasFormas } from "./visual-das-formas.ts";

/** Uma cauda em meia-lua presa ao quadril (53, 91); as outras são cópias giradas. */
const CAUDA = "M55 94 C46 84 34 84 25 76 C16 68 15 55 22 47 C24 57 28 65 36 69 C44 73 51 80 53 88 Z";
/** Ângulo de cada cauda, na ordem em que aparecem (1 cauda usa só a primeira). */
const ANGULOS_DAS_CAUDAS = [0, -24, 16, -46, -12, 8, -34, -58, 24];

function caudas(): string {
  return ANGULOS_DAS_CAUDAS.map(
    (a, i) => `<g class="cauda" style="--i:${i}"><path d="${CAUDA}" transform="rotate(${a} 53 91)"/></g>`,
  ).join("");
}

export function heroiSvg(): string {
  return `<svg class="heroi-svg" viewBox="0 0 140 150" aria-hidden="true">
  <defs>
    <radialGradient id="g-aura" cx="50%" cy="55%" r="50%">
      <stop offset="0%" stop-color="var(--aura, #f3bd76)" stop-opacity=".85"/>
      <stop offset="60%" stop-color="var(--aura, #f3bd76)" stop-opacity=".28"/>
      <stop offset="100%" stop-color="var(--aura, #f3bd76)" stop-opacity="0"/>
    </radialGradient>
    <filter id="f-forma" x="-45%" y="-35%" width="190%" height="170%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="justo"/>
      <feGaussianBlur in="justo" stdDeviation="2.4" result="justo-borrado"/>
      <feFlood class="ff-brilho" result="cor-brilho"/>
      <feComposite in="cor-brilho" in2="justo-borrado" operator="in" result="brilho"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius="4.2" result="casca"/>
      <feGaussianBlur in="casca" stdDeviation="0.9" result="casca-suave"/>
      <feFlood class="ff-manto" result="cor-manto"/>
      <feComposite in="cor-manto" in2="casca-suave" operator="in" result="manto"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="miolo"/>
      <feComposite in="casca-suave" in2="miolo" operator="out" result="aro-forma"/>
      <feFlood class="ff-aro" result="cor-aro"/>
      <feComposite in="cor-aro" in2="aro-forma" operator="in" result="aro"/>
      <feMorphology in="SourceAlpha" operator="dilate" radius="8" result="halo-forma"/>
      <feGaussianBlur in="halo-forma" stdDeviation="2.6" result="halo-borrado"/>
      <feFlood class="ff-halo" result="cor-halo"/>
      <feComposite in="cor-halo" in2="halo-borrado" operator="in" result="halo"/>
      <feMerge>
        <feMergeNode in="halo"/>
        <feMergeNode in="brilho"/>
        <feMergeNode in="manto"/>
        <feMergeNode in="aro"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
  </defs>
  <g class="h-escala">
  <ellipse class="h-sombra" cx="62" cy="145" rx="34" ry="4.5"/>
  <g class="h-ritmo"><g class="h-pose">
  <ellipse class="h-aura" cx="62" cy="86" rx="52" ry="64" fill="url(#g-aura)"/>

  <g class="h-entorno-tras">
    <g class="acc acc-tambores">
      <circle cx="62" cy="80" r="50" class="anel-tambores"/>
      <circle cx="62" cy="30" r="7"/><circle cx="105" cy="55" r="7"/><circle cx="105" cy="105" r="7"/>
      <circle cx="62" cy="130" r="7"/><circle cx="19" cy="105" r="7"/><circle cx="19" cy="55" r="7"/>
    </g>
    <g class="acc acc-espiral"><ellipse cx="62" cy="78" rx="44" ry="18"/><ellipse cx="62" cy="78" rx="36" ry="54"/></g>
  </g>

  <g class="h-silhueta">
    <g class="h-costas">
      <path class="acc acc-asa" d="M50 60 C30 34 6 38 2 64 C14 58 18 66 14 78 C24 70 30 76 30 88 C38 76 44 74 52 74 Z"/>
      <g class="acc acc-kagune">
        <path d="M52 88 C30 70 34 40 20 22"/><path d="M54 90 C36 82 18 70 6 74"/>
        <path d="M56 90 C42 104 20 110 10 128"/><path d="M50 86 C40 58 50 34 44 10"/>
      </g>
      <g class="acc acc-caudas">${caudas()}</g>
    </g>

    <g class="h-corpo">
      <path class="h-membro h-perna-tras" d="M57 94 L49 118 L42 141"/>
      <path class="h-membro h-braco-tras" d="M52 62 L41 80 L47 94"/>
      <path class="h-membro h-perna-frente" d="M67 94 L77 117 L85 141"/>
      <g class="h-tronco-g">
        <g class="acc acc-chamas chamas-tronco">
          <path class="lingua" d="M47 58 C42 52 42 46 44 39 C46 46 50 50 53 54 Z"/>
          <path class="lingua" d="M75 56 C79 50 80 44 79 37 C76 44 72 49 70 54 Z"/>
          <path class="lingua" d="M48 72 C40 68 35 61 35 52 C40 58 44 62 50 64 Z"/>
        </g>
        <path class="h-tronco" d="M47 57 Q62 49 76 57 L73 97 L51 97 Z"/>
        <g class="acc acc-marcas"><path d="M56 66 L68 66 M54 74 L70 74 M57 82 L67 82"/><circle cx="62" cy="88" r="3"/></g>
        <g class="acc acc-manchas"><circle cx="56" cy="68" r="2.4"/><circle cx="66" cy="76" r="2.2"/><circle cx="58" cy="86" r="2"/><circle cx="68" cy="64" r="1.8"/></g>
      </g>
      <g class="h-cabeca-g">
        <g class="acc acc-chamas chamas-cabeca">
          <path class="lingua" d="M53 34 C51 26 55 20 57 13 C59 19 61 22 62 26 C64 20 67 17 70 11 C71 19 73 26 71 34 Z"/>
        </g>
        <path class="acc acc-chifre" d="M54 31 L48 16 L58 28 Z"/>
        <circle class="h-cabeca" cx="62" cy="41" r="11.5"/>
        <path class="h-cabelo" d="M50 37 L53 26 L57 31 L61 21 L65 30 L70 25 L73 36 Z"/>
        <g class="acc acc-orelhas">
          <path class="orelha" d="M50.5 38 L43 17 L58 30.5 Z"/>
          <path class="orelha" d="M66 30.5 L79.5 17 L73.5 38 Z"/>
          <path class="orelha-dentro" d="M50.6 32.6 L46.4 21.6 L54.6 29.6 Z"/>
          <path class="orelha-dentro" d="M70 29.8 L76.6 22.4 L73.4 33.4 Z"/>
        </g>
        <path class="acc acc-cabelo-dourado" d="M48 40 L42 20 L53 28 L55 6 L63 25 L72 9 L71 28 L84 20 L75 40 Z"/>
        <path class="acc acc-cabelo-nuvem" d="M46 36 Q38 18 52 18 Q56 4 68 14 Q84 8 80 28 Q90 34 76 40 Z"/>
        <path class="acc acc-cabelo-erguido" d="M50 34 L48 12 L56 26 L60 4 L64 26 L72 10 L72 34 Z"/>
        <g class="acc acc-serra serra-cabeca">
          <path d="M58 30 L58 6 L66 6 L66 30 Z"/>
          <path class="dentes" d="M58 8 L54 10 L58 13 L54 16 L58 19 L54 22 L58 25 M66 8 L70 10 L66 13 L70 16 L66 19 L70 22 L66 25"/>
        </g>
        <rect class="h-olho" x="66" y="39" width="5" height="2.6" rx="1.2"/>
        <path class="acc acc-sabio" d="M64 36 L73 36 L73 38 L64 38 Z M64 43 L72 43 L72 45 L64 45 Z"/>
        <path class="acc acc-sobrancelhas" d="M64.5 36.8 Q68 34.3 72.5 36.2"/>
        <path class="acc acc-bigodes" d="M64.5 44.6 L71 43.6 M64.5 47.2 L71.5 47.6 M65 49.8 L70.5 51.2"/>
      </g>
      <g class="h-braco-g">
        <path class="h-membro h-braco" d="M72 62 L87 72 L100 67"/>
        <g class="acc acc-serra serra-braco"><path d="M84 66 L98 54 L101 58 L88 70 Z"/></g>
        <circle class="h-punho" cx="103" cy="66" r="5.5"/>
        <circle class="acc acc-punho-gigante" cx="111" cy="64" r="17"/>
        <g class="acc acc-garras"><path d="M106 60 L116 55 M107 66 L118 65 M106 71 L116 76"/></g>
      </g>
    </g>
  </g>

  <g class="h-entorno">
    <g class="acc acc-vapor"><circle cx="36" cy="60" r="7"/><circle cx="90" cy="46" r="6"/><circle cx="48" cy="24" r="5"/><circle cx="80" cy="96" r="6"/></g>
    <g class="acc acc-vapor-ombros">
      <circle class="sopro" cx="48" cy="56" r="5.5" style="--i:0"/><circle class="sopro" cx="48" cy="56" r="4" style="--i:1"/>
      <circle class="sopro direita" cx="76" cy="55" r="5.5" style="--i:2"/><circle class="sopro direita" cx="76" cy="55" r="4" style="--i:3"/>
    </g>
    <g class="acc acc-faiscas">
      <path style="--i:0" d="M47 31 l-5 -4 l3 0 l-5 -5"/>
      <path style="--i:1" d="M80 50 l6 -5 l-2 4 l6 -3"/>
      <path style="--i:2" d="M40 68 l-6 2 l3 2 l-6 3"/>
      <path style="--i:3" d="M46 118 l-6 4 l3 1 l-5 5"/>
      <path style="--i:4" d="M78 98 l6 3 l-3 1 l6 4"/>
      <path style="--i:5" d="M64 22 l2 -6 l1 4 l3 -6"/>
    </g>
    <g class="acc acc-nuvens"><ellipse cx="62" cy="134" rx="40" ry="8"/><circle cx="28" cy="40" r="6"/><circle cx="98" cy="30" r="5"/></g>
  </g>
  </g></g>
  </g>
</svg>`;
}

/** O elemento do herói na arena, já com as formas ativas (na ordem de ativação). */
export function heroiDaArena(formas: readonly string[]): string {
  return `<div class="heroi" data-heroi${htmlDasFormas(formas)}>${heroiSvg()}</div>`;
}
