// Gera ícones PROVISÓRIOS (176 × 176, WebP) para os itens e os inimigos de uma torre
// de anime que ainda não têm ilustração em public/icones/.
//
// Uso: npx tsx ferramentas/icones/provisorios.ts <id-da-torre> [<id-da-torre>…]
//      npx tsx ferramentas/icones/provisorios.ts outros   (itens dos outros animes, sem torre)
// (CHROME_PATH aponta para outro Chromium, como nos testes de navegador.)
//
// Cada item vira um emblema na cor do item, com a forma do slot (lâmina, orbe,
// insígnia, roupa ou frasco) e o símbolo do catálogo. Cada inimigo vira um busto em
// silhueta com o símbolo dele no peito; chefes ganham uma coroa de energia.
// O script também acrescenta as entradas ao manifesto (marcadas com "provisorio": true),
// refaz a galeria public/icones/index.html e a lista de src/dados/icones-ilustrados.ts.
// Quando a ilustração definitiva chegar, basta sobrescrever o .webp com o mesmo nome
// e apagar o "provisorio" do manifesto.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { iconesDoArsenal, itensDoArsenal, itensDosOutrosAnimes } from "../../src/dados/arsenal/index.ts";
import { catalogo, raridades } from "../../src/dados/catalogo.ts";
import { torres } from "../../src/dados/torres.ts";
import type { IdDaTorre, Slot } from "../../src/dominio/tipos.ts";

const RAIZ = new URL("../../", import.meta.url);
const PUBLICO = new URL("public/icones/", RAIZ);
const caminho = (u: URL) => decodeURIComponent(u.pathname);

interface ItemDoManifesto {
  chave: string;
  nome: string;
  obra: string;
  slot: Slot;
  raridade: number;
  arquivo: string;
  provisorio?: boolean;
}
interface InimigoDoManifesto {
  nome: string;
  torre: IdDaTorre;
  obra: string;
  /** Ausentes nos retratos inéditos da torre clássica. */
  arco?: string;
  andares: number[];
  papel?: "comum" | "subchefe" | "chefe";
  arquivo: string;
  provisorio?: boolean;
}
interface Manifesto {
  itens: Record<string, ItemDoManifesto>;
  inimigos: InimigoDoManifesto[];
  /** Ícones das torres (hoje só a clássica) e o retrato de cada andar dela. */
  torres?: Record<string, { nome: string; arquivo: string }>;
}

const textoDoManifesto = readFileSync(new URL("manifesto.json", PUBLICO), "utf8");
const manifesto = JSON.parse(textoDoManifesto) as Manifesto;
/** Os arquivos de public/icones usam CRLF; mantém o fim de linha original. */
const comFimDeLinha = (original: string, texto: string) => (original.includes("\r\n") ? texto.replace(/\r?\n/g, "\r\n") : texto);

// ---- Cores ----------------------------------------------------------------------

function hexParaHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}
const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${Math.round(s)}% ${Math.round(l)}%)`;
function hash(texto: string): number {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return h >>> 0;
}
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FONTE = `"WenQuanYi Zen Hei", "Noto Sans CJK JP", "Noto Sans JP", "DejaVu Sans", sans-serif`;

// ---- Itens ----------------------------------------------------------------------

/** Silhueta do slot, desenhada em torno do centro (88, 88). */
const FORMAS_DE_SLOT: Record<Slot, (claro: string, cor: string, escuro: string) => string> = {
  arma: (claro, cor, escuro) =>
    `<g transform="rotate(-45 88 88)">` +
    `<path d="M80 22 L88 6 L96 22 L96 112 L80 112 Z" fill="url(#lamina)" stroke="${escuro}" stroke-width="2"/>` +
    `<path d="M88 10 L88 110" stroke="${claro}" stroke-width="2" opacity=".7"/>` +
    `<rect x="64" y="112" width="48" height="10" rx="4" fill="${cor}" stroke="${escuro}" stroke-width="2"/>` +
    `<rect x="82" y="122" width="12" height="34" rx="3" fill="${escuro}" stroke="${cor}" stroke-width="2"/>` +
    `<circle cx="88" cy="160" r="6" fill="${cor}"/></g>`,
  poder: (claro, cor) =>
    `<circle cx="88" cy="88" r="54" fill="url(#orbe)"/>` +
    `<path d="M40 96 C52 40 128 36 138 82" fill="none" stroke="${claro}" stroke-width="4" stroke-linecap="round" opacity=".75"/>` +
    `<path d="M136 80 C124 136 48 140 38 94" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round" opacity=".8"/>`,
  passiva: (claro, cor, escuro) =>
    `<path d="M88 26 L142 57 L142 119 L88 150 L34 119 L34 57 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3"/>` +
    `<path d="M88 40 L130 64 L130 112 L88 136 L46 112 L46 64 Z" fill="none" stroke="${escuro}" stroke-width="2" opacity=".6"/>` +
    `<circle cx="88" cy="88" r="30" fill="${cor}" opacity=".18"/>`,
  cabeca: (claro, cor, escuro) =>
    `<path d="M32 112 C32 58 60 34 88 34 C116 34 144 58 144 112 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3"/>` +
    `<rect x="26" y="108" width="124" height="18" rx="7" fill="${cor}" stroke="${escuro}" stroke-width="2"/>`,
  tronco: (claro, _cor, escuro) =>
    `<path d="M58 30 L88 44 L118 30 L152 52 L138 84 L124 78 L124 150 L52 150 L52 78 L38 84 L24 52 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M88 44 L88 150" stroke="${escuro}" stroke-width="2" opacity=".5"/>`,
  calca: (claro, cor, escuro) =>
    `<path d="M50 30 L126 30 L134 152 L100 152 L88 74 L76 152 L42 152 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="48" y="28" width="80" height="12" rx="3" fill="${cor}" stroke="${escuro}" stroke-width="2"/>`,
  pes: (claro, cor, escuro) =>
    `<path d="M58 30 L98 30 L98 104 C120 106 146 114 150 140 L150 150 L42 150 L42 132 L58 120 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="40" y="140" width="112" height="12" rx="4" fill="${cor}" stroke="${escuro}" stroke-width="2"/>`,
  consumivel: (claro, cor, escuro) =>
    `<path d="M74 24 L102 24 L102 54 C130 66 142 88 142 112 C142 140 118 154 88 154 C58 154 34 140 34 112 C34 88 46 66 74 54 Z" fill="url(#placa)" stroke="${claro}" stroke-width="3"/>` +
    `<rect x="70" y="16" width="36" height="14" rx="4" fill="${cor}" stroke="${escuro}" stroke-width="2"/>`,
};

/** Onde o símbolo fica em cada slot (y do centro e tamanho da fonte). */
const SIMBOLO_DO_SLOT: Record<Slot, [number, number]> = {
  arma: [92, 0],
  poder: [90, 52],
  passiva: [90, 50],
  cabeca: [86, 40],
  tronco: [104, 42],
  calca: [72, 30],
  pes: [76, 32],
  consumivel: [114, 42],
};

function svgDoItem(chave: string): string {
  const item = catalogo[chave]!;
  const { simbolo, cor } = iconesDoArsenal.get(chave)!;
  const [h, s, l] = hexParaHsl(cor);
  const claro = hsl(h, Math.min(100, s + 10), Math.min(94, l + 18));
  const escuro = hsl(h, Math.min(60, s), 14);
  const medio = hsl(h, s, Math.max(30, l - 18));
  const [y, tamanho] = SIMBOLO_DO_SLOT[item.slot];
  const brilho = 0.32 + item.raridade * 0.1;
  const estrelas = Array.from({ length: item.raridade + 1 }, (_, i) => {
    const x = 88 + (i - item.raridade / 2) * 12;
    return `<path d="M${x} 162 l3 -6 l3 6 l-3 6 z" fill="${claro}"/>`;
  }).join("");
  const texto =
    tamanho > 0
      ? `<text x="88" y="${y}" text-anchor="middle" dominant-baseline="central" font-family='${FONTE}' font-size="${tamanho}" font-weight="700" fill="#fff" stroke="${escuro}" stroke-width="3" paint-order="stroke" filter="url(#luz)">${esc(simbolo)}</text>`
      : `<g transform="translate(128 46)"><circle r="20" fill="${escuro}" stroke="${claro}" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" font-family='${FONTE}' font-size="24" font-weight="700" fill="#fff">${esc(simbolo)}</text></g>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="176" viewBox="0 0 176 176">` +
    `<defs>` +
    `<radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="${cor}" stop-opacity="${brilho}"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="orbe" cx="40%" cy="36%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${claro}"/><stop offset=".75" stop-color="${cor}"/><stop offset="1" stop-color="${medio}"/></radialGradient>` +
    `<linearGradient id="placa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${claro}"/><stop offset=".55" stop-color="${cor}"/><stop offset="1" stop-color="${medio}"/></linearGradient>` +
    `<linearGradient id="lamina" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${medio}"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="${cor}"/></linearGradient>` +
    `<filter id="luz" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="${cor}"/></filter>` +
    `<filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000" flood-opacity=".6"/></filter>` +
    `</defs>` +
    `<rect width="176" height="176" fill="#14111d"/>` +
    `<circle cx="88" cy="88" r="84" fill="url(#halo)"/>` +
    `<g filter="url(#sombra)">${FORMAS_DE_SLOT[item.slot](claro, cor, escuro)}</g>` +
    texto +
    estrelas +
    `</svg>`
  );
}

// ---- Inimigos -------------------------------------------------------------------

function svgDoInimigo(nome: string, simbolo: string, papel: "comum" | "subchefe" | "chefe", corDoArco: string, corDaTorre: string): string {
  const [h0, s0] = hexParaHsl(corDoArco);
  const desvio = (hash(nome) % 60) - 30;
  const h = h0 + desvio;
  const cor = hsl(h, Math.max(55, s0), 62);
  const claro = hsl(h, 90, 82);
  const [ht] = hexParaHsl(corDaTorre);
  const fundo1 = hsl(ht, 35, 13);
  const fundo2 = hsl(h, 40, 22);
  const pele = hsl(h, 18, 12);
  const largura = papel === "chefe" ? 1.12 : papel === "subchefe" ? 1.05 : 1;
  const coroa =
    papel === "comum"
      ? ""
      : `<g opacity="${papel === "chefe" ? 0.95 : 0.6}">` +
        Array.from({ length: papel === "chefe" ? 9 : 5 }, (_, i) => {
          const raios = papel === "chefe" ? 9 : 5;
          const ang = -160 + (140 / (raios - 1)) * i;
          const rad = (ang * Math.PI) / 180;
          const x1 = 88 + Math.cos(rad) * 44;
          const y1 = 66 + Math.sin(rad) * 44;
          const x2 = 88 + Math.cos(rad) * (papel === "chefe" ? 80 : 66);
          const y2 = 66 + Math.sin(rad) * (papel === "chefe" ? 80 : 66);
          return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${cor}" stroke-width="${papel === "chefe" ? 5 : 4}" stroke-linecap="round"/>`;
        }).join("") +
        `</g>`;
  const olhos = (hash(nome + "olhos") % 3) as 0 | 1 | 2;
  const formaDosOlhos = [
    `<path d="M70 66 l14 3 l-14 3 z M106 66 l-14 3 l14 3 z" fill="${claro}"/>`,
    `<circle cx="77" cy="68" r="4" fill="${claro}"/><circle cx="99" cy="68" r="4" fill="${claro}"/>`,
    `<rect x="68" y="66" width="16" height="4" rx="2" fill="${claro}"/><rect x="92" y="66" width="16" height="4" rx="2" fill="${claro}"/>`,
  ][olhos];
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="176" height="176" viewBox="0 0 176 176">` +
    `<defs>` +
    `<linearGradient id="fundo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fundo2}"/><stop offset="1" stop-color="${fundo1}"/></linearGradient>` +
    `<radialGradient id="aura" cx="50%" cy="40%" r="55%"><stop offset="0" stop-color="${cor}" stop-opacity=".55"/><stop offset="1" stop-color="${cor}" stop-opacity="0"/></radialGradient>` +
    `<filter id="brilho" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="${cor}"/></filter>` +
    `</defs>` +
    `<rect width="176" height="176" fill="url(#fundo)"/>` +
    `<text x="88" y="92" text-anchor="middle" dominant-baseline="central" font-family='${FONTE}' font-size="150" font-weight="700" fill="${cor}" opacity=".13">${esc(simbolo)}</text>` +
    `<circle cx="88" cy="74" r="76" fill="url(#aura)"/>` +
    coroa +
    `<g transform="translate(88 0) scale(${largura} 1) translate(-88 0)" filter="url(#brilho)">` +
    `<path d="M14 176 C18 134 44 116 66 110 L72 98 C58 90 54 78 54 64 C54 40 70 26 88 26 C106 26 122 40 122 64 C122 78 118 90 104 98 L110 110 C132 116 158 134 162 176 Z" fill="${pele}" stroke="${cor}" stroke-width="3"/>` +
    `</g>` +
    formaDosOlhos +
    `<circle cx="88" cy="146" r="22" fill="${fundo1}" stroke="${cor}" stroke-width="3"/>` +
    `<text x="88" y="147" text-anchor="middle" dominant-baseline="central" font-family='${FONTE}' font-size="26" font-weight="700" fill="${claro}">${esc(simbolo)}</text>` +
    `</svg>`
  );
}

// ---- Arquivos -------------------------------------------------------------------

const NOMES_DE_SLOT: Record<Slot, string> = {
  arma: "Arma",
  poder: "Poder",
  passiva: "Passiva",
  cabeca: "Cabeça",
  tronco: "Tronco",
  calca: "Calça",
  pes: "Pés",
  consumivel: "Consumível",
};
const NOMES_DE_PAPEL = { comum: "Comum", subchefe: "Subchefe", chefe: "Chefe" } as const;

const artigoDeTorre = (t: { nome: string; arquivo: string }) =>
  `<article data-tipo="torre" data-obra="${esc(t.nome)}"><a href="${t.arquivo}"><img src="${t.arquivo}" alt="" width="96" height="96" loading="lazy" decoding="async"><strong>${esc(t.nome)}</strong></a><small>Ícone da torre</small></article>`;

function refazerGaleria(): void {
  const arquivo = new URL("index.html", PUBLICO);
  const original = readFileSync(arquivo, "utf8");
  let html = original;
  const artigos = [
    ...Object.values(manifesto.itens).map(
      (i) =>
        `<article data-tipo="item" data-obra="${esc(i.obra)}"><a href="${i.arquivo}"><img src="${i.arquivo}" alt="" width="96" height="96" loading="lazy" decoding="async"><strong>${esc(i.nome)}</strong></a><small>${NOMES_DE_SLOT[i.slot]} · ${raridades[i.raridade]} · ${i.chave}</small></article>`,
    ),
    ...manifesto.inimigos.flatMap((m, i) => [
      // O ícone de uma torre vem logo antes do primeiro retrato dela.
      ...Object.entries(manifesto.torres ?? {})
        .filter(([id]) => manifesto.inimigos.findIndex((n) => n.torre === id) === i)
        .map(([, t]) => artigoDeTorre(t)),
      `<article data-tipo="inimigo" data-obra="${esc(m.obra)}"><a href="${m.arquivo}"><img src="${m.arquivo}" alt="" width="96" height="96" loading="lazy" decoding="async"><strong>${esc(m.nome)}</strong></a><small>${m.arco && m.papel ? `${esc(m.arco)} · ${NOMES_DE_PAPEL[m.papel]}` : esc(m.obra)} · Andar ${m.andares.join(" / ")}</small></article>`,
    ]),
    ...Object.entries(manifesto.torres ?? {})
      .filter(([id]) => !manifesto.inimigos.some((n) => n.torre === id))
      .map(([, t]) => artigoDeTorre(t)),
  ];
  html = html.replace(/<main>[\s\S]*<\/main>/, `<main>${artigos.join("")}</main>`);
  const obrasDasTorres = [...new Set(manifesto.inimigos.map((m) => m.obra))];
  const obras = [...obrasDasTorres, ...new Set(Object.values(manifesto.itens).map((i) => i.obra).filter((o) => !obrasDasTorres.includes(o)))];
  const iconesDeTorre = Object.values(manifesto.torres ?? {}).map((t) => `o ícone da ${t.nome}`);
  html = html.replace(
    /<header><h1>Ícones da Torre do Eclipse<\/h1><p>[^<]*<\/p><\/header>/,
    `<header><h1>Ícones da Torre do Eclipse</h1><p>${Object.keys(manifesto.itens).length} itens${iconesDeTorre.length ? ", " : " e "}${manifesto.inimigos.length} retratos de inimigos${iconesDeTorre.length ? ` e ${iconesDeTorre.join(", ")}` : ""}.</p></header>`,
  );
  if (manifesto.torres && !html.includes(`<option value="torre">`))
    html = html.replace(/(<select id="tipo">[\s\S]*?)(<\/select>)/, `$1<option value="torre">Torres</option>$2`);
  html = html.replace(/(<select id="obra"><option value="">Todos<\/option>)[\s\S]*?(<\/select>)/, `$1${obras.map((o) => `<option>${esc(o)}</option>`).join("")}$2`);
  writeFileSync(arquivo, comFimDeLinha(original, html));
}

function refazerListaDoCodigo(): void {
  const arquivo = new URL("src/dados/icones-ilustrados.ts", RAIZ);
  const ts = readFileSync(arquivo, "utf8");
  const chaves = Object.keys(manifesto.itens).sort();
  const novo = ts.replace(
    /const itensIlustrados: ReadonlySet<string> = new Set\(\[[\s\S]*?\]\);/,
    `const itensIlustrados: ReadonlySet<string> = new Set([\n${chaves.map((c) => `  "${c}"`).join(",\n")}\n]);`,
  );
  writeFileSync(arquivo, novo);
}

async function main(): Promise<void> {
  const argumentos = process.argv.slice(2);
  const outros = argumentos.includes("outros");
  const ids = argumentos.filter((a) => a !== "outros") as IdDaTorre[];
  if ((!ids.length && !outros) || ids.some((id) => !torres[id] || id === "classica")) {
    console.error("Uso: npx tsx ferramentas/icones/provisorios.ts <id-da-torre-de-anime>… | outros");
    process.exit(1);
  }
  const trabalhos: { arquivo: string; svg: string }[] = [];
  if (outros) {
    for (const item of itensDosOutrosAnimes) {
      if (manifesto.itens[item.chave]) continue;
      const arquivo = `itens/${item.chave}.webp`;
      manifesto.itens[item.chave] = { chave: item.chave, nome: item.nome, obra: item.obra, slot: item.slot, raridade: item.raridade, arquivo, provisorio: true };
      trabalhos.push({ arquivo, svg: svgDoItem(item.chave) });
    }
  }
  for (const id of ids) {
    const torre = torres[id];
    const obra = torre.obra!;
    const corDaTorre = torre.cor;
    for (const item of itensDoArsenal.filter((i) => i.obra === obra)) {
      if (manifesto.itens[item.chave]) continue;
      const arquivo = `itens/${item.chave}.webp`;
      manifesto.itens[item.chave] = { chave: item.chave, nome: item.nome, obra, slot: item.slot, raridade: item.raridade, arquivo, provisorio: true };
      trabalhos.push({ arquivo, svg: svgDoItem(item.chave) });
    }
    const coresDosArcos = torre.regioes.map((_, i) => {
      const chefe = torre.andares[i * 10 + 9]!.inimigo;
      return iconesDoArsenal.get(chefe.drop)?.cor ?? corDaTorre;
    });
    for (const andar of torre.andares) {
      const k = ((andar.numero - 1) % 10) + 1;
      if (k >= 6 && k <= 9) continue;
      const arquivo = `inimigos/${id}/${String(andar.numero).padStart(2, "0")}.webp`;
      if (manifesto.inimigos.some((m) => m.arquivo === arquivo)) continue;
      const papel = k === 10 ? "chefe" : k === 5 ? "subchefe" : "comum";
      manifesto.inimigos.push({
        nome: andar.inimigo.nome,
        torre: id,
        obra,
        arco: andar.regiao.nome,
        andares: papel === "comum" ? [andar.numero, andar.numero + 5] : [andar.numero],
        papel,
        arquivo,
        provisorio: true,
      });
      trabalhos.push({ arquivo, svg: svgDoInimigo(andar.inimigo.nome, andar.inimigo.simbolo, papel, coresDosArcos[andar.indiceDaRegiao]!, corDaTorre) });
    }
    mkdirSync(new URL(`inimigos/${id}/`, PUBLICO), { recursive: true });
  }

  const temporario = mkdtempSync(join(tmpdir(), "icones-"));
  const navegador = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--no-sandbox"] });
  const pagina = await navegador.newPage({ viewport: { width: 176, height: 176 }, deviceScaleFactor: 1 });
  const pares: string[] = [];
  for (const [i, t] of trabalhos.entries()) {
    await pagina.setContent(`<!doctype html><html><body style="margin:0;background:#14111d">${t.svg}</body></html>`);
    const png = join(temporario, `${i}.png`);
    await pagina.screenshot({ path: png, clip: { x: 0, y: 0, width: 176, height: 176 } });
    pares.push(png, caminho(new URL(t.arquivo, PUBLICO)));
  }
  await navegador.close();
  // WebP com Pillow (python3), igual à qualidade dos ícones ilustrados.
  if (pares.length)
    execFileSync("python3", ["-I", "-c", "import sys\nfrom PIL import Image\na=sys.argv[1:]\nfor i in range(0,len(a),2): Image.open(a[i]).convert('RGB').save(a[i+1],'WEBP',quality=88,method=6)", ...pares]);
  rmSync(temporario, { recursive: true, force: true });

  writeFileSync(new URL("manifesto.json", PUBLICO), comFimDeLinha(textoDoManifesto, JSON.stringify(manifesto, null, 2) + "\n"));
  refazerGaleria();
  refazerListaDoCodigo();
  const faltando = trabalhos.filter((t) => !existsSync(new URL(t.arquivo, PUBLICO)));
  console.log(`${trabalhos.length} ícones provisórios gerados${faltando.length ? `; faltando: ${faltando.map((f) => f.arquivo).join(", ")}` : "."}`);
}

await main();
