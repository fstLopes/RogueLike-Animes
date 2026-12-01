# Gera os SVGs da marca Torre do Eclipse (Eclipse Astral). Texto convertido em
# curvas a partir de Anton e Inter (OFL), sem dependências externas.
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os, sys

SAIDA = sys.argv[1] if len(sys.argv) > 1 else "."
ANTON = "/usr/share/fonts/truetype/google-fonts/ofl/anton/Anton-Regular.ttf"
INTER = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"

def texto(fonte, s, x, y, tamanho, espaco=0.0):
    """Devolve (path d, largura) do texto com a linha de base em y."""
    f = TTFont(fonte)
    gs = f.getGlyphSet(); cmap = f.getBestCmap(); upm = f["head"].unitsPerEm
    esc = tamanho / upm
    pen = SVGPathPen(gs)
    cx = x
    for ch in s:
        g = cmap.get(ord(ch))
        if g is None: continue
        tp = TransformPen(pen, (esc, 0, 0, -esc, cx, y))
        gs[g].draw(tp)
        cx += gs[g].width * esc + espaco * tamanho
    largura = cx - x - espaco * tamanho
    return pen.getCommands(), largura

PAL = {
    "escuro": dict(fundo="#0B0D1A", disco1="#1C2142", disco2="#0B0D1A", anel1="#FFE3A3", anel2="#E9A84C", torre="#F4EFE3", janela="#12152A", brilho="#FFF4D6", halo="#8E7CFF", texto="#F4EFE3", texto2="#F2C46D", sub="#B4B8D6"),
    "claro": dict(fundo="#F6F1E6", disco1="#232849", disco2="#0B0D1A", anel1="#E9B65A", anel2="#B7802A", torre="#F4EFE3", janela="#12152A", brilho="#FFF4D6", halo="#6A5AE0", texto="#12152A", texto2="#A86F1C", sub="#4A4F75"),
}

TORRE = ("M32 9 L33.6 15 H35 V21 L37.5 23 V33 L40 35.5 V45 L43 48 V50 H21 V48 L24 45 V35.5 L26.5 33 V23 L29 21 V15 H30.4 Z")
JANELAS = ("M31 25 H33 V30 H31 Z M30.8 38 H33.2 V43 H30.8 Z M30 50 V47.5 A2 2 0 0 1 34 47.5 V50 Z")
FAISCA = "M32 1.5 L33.25 6.75 L38.5 8 L33.25 9.25 L32 14.5 L30.75 9.25 L25.5 8 L30.75 6.75 Z"

# Coroa do eclipse: crescente de luz (disco da lua deslocado para cima e à direita),
# grosso embaixo à esquerda e fino no alto, onde a faísca da torre toca o anel.
COROA = "M32 6.1 A25.9 25.9 0 1 1 31.99 6.1 Z M33.3 8.1 A22.6 22.6 0 1 0 33.31 8.1 Z"

def simbolo(id_, p, halo=True, mono=None):
    """Símbolo em 64×64 (sem <svg>)."""
    if mono:
        c = mono
        return (f'<g fill="{c}"><path fill-rule="evenodd" d="{COROA}"/>'
                f'<path fill-rule="evenodd" d="{TORRE} {JANELAS}"/><path d="M14 50 H21 V51.4 H14 Z M43 50 H51 V51.4 H43 Z"/>'
                f'<path d="{FAISCA}"/></g>')
    return (
        f'<defs><radialGradient id="{id_}d" cx="58%" cy="34%" r="66%"><stop offset="0" stop-color="{p["disco1"]}"/><stop offset="1" stop-color="{p["disco2"]}"/></radialGradient>'
        f'<linearGradient id="{id_}a" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["anel1"]}"/><stop offset="1" stop-color="{p["anel2"]}"/></linearGradient>'
        f'<clipPath id="{id_}c"><circle cx="33.3" cy="30.7" r="22.4"/></clipPath></defs>'
        + (f'<circle cx="32" cy="32" r="29.4" fill="none" stroke="{p["halo"]}" stroke-opacity=".5" stroke-width="1.1"/>' if halo else "")
        + f'<circle cx="33.3" cy="30.7" r="22.8" fill="url(#{id_}d)"/>'
        f'<path fill-rule="evenodd" d="{COROA}" fill="url(#{id_}a)"/>'
        f'<g clip-path="url(#{id_}c)"><path d="M10 50 H56 V51.2 H10 Z" fill="{p["anel1"]}" fill-opacity=".75"/>'
        f'<path fill-rule="evenodd" d="{TORRE} {JANELAS}" fill="{p["torre"]}"/></g>'
        f'<path d="{FAISCA}" fill="{p["brilho"]}"/><circle cx="32" cy="8" r="1.4" fill="#FFFFFF"/>'
    )

def svg(w, h, corpo, titulo, fundo=None):
    bg = f'<rect width="{w}" height="{h}" fill="{fundo}"/>' if fundo else ""
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-labelledby="t">'
            f'<title id="t">{titulo}</title>{bg}{corpo}</svg>\n')

def grava(nome, conteudo):
    with open(os.path.join(SAIDA, nome), "w", encoding="utf-8") as f: f.write(conteudo)

# Ícone
for var, p in PAL.items():
    sufixo = "" if var == "escuro" else "-claro"
    grava(f"logo-icon{sufixo}.svg", svg(64, 64, simbolo("i" + var, p), "Torre do Eclipse"))

# Favicon simplificado (sem halo, traços mais grossos para 16 e 32 px)
fav = PAL["escuro"]
grava("favicon.svg", svg(64, 64,
    f'<circle cx="32" cy="32" r="30" fill="{fav["disco2"]}"/><path fill-rule="evenodd" fill="#F2C46D" d="M32 3 A29 29 0 1 1 31.99 3 Z M34 6 A24.5 24.5 0 1 0 34.01 6 Z"/><circle cx="34" cy="30.5" r="24.3" fill="#1A1E3A"/>'
    f'<path fill="{fav["torre"]}" fill-rule="evenodd" d="M32 10 L35 18 H37 V26 L41 29 V40 L45 44 V51 H19 V44 L23 40 V29 L27 26 V18 H29 Z M30.5 31 H33.5 V38 H30.5 Z"/>'
    f'<path d="M32 0 L34.4 6.6 L41 9 L34.4 11.4 L32 18 L29.6 11.4 L23 9 L29.6 6.6 Z" fill="#FFF4D6"/>', "Torre do Eclipse"))

def horizontal(var, p, mono=None):
    d1, w1 = texto(ANTON, "TORRE DO ECLIPSE", 0, 0, 34, 0.045)
    d2, w2 = texto(INTER, "ROGUELIKE DE ANIME", 0, 0, 10.5, 0.32)
    x0 = 80
    h = 76
    corpo = f'<g transform="translate(6 6)">{simbolo("h" + var, p, mono=mono) if mono else simbolo("h" + var, p)}</g>'
    corpo += f'<path transform="translate({x0} 44)" d="{d1}" fill="{mono or p["texto"]}"/>'
    corpo += f'<rect x="{x0}" y="51" width="{w1:.1f}" height="1.6" fill="{mono or p["texto2"]}" opacity=".9"/>'
    corpo += f'<path transform="translate({x0} 66)" d="{d2}" fill="{mono or p["sub"]}"/>'
    return svg(round(x0 + max(w1, w2) + 8), h, corpo, "Torre do Eclipse")

def vertical(var, p, mono=None):
    d1, w1 = texto(ANTON, "TORRE DO", 0, 0, 22, 0.32)
    d2, w2 = texto(ANTON, "ECLIPSE", 0, 0, 58, 0.05)
    d3, w3 = texto(INTER, "ROGUELIKE DE ANIME", 0, 0, 11, 0.34)
    W = round(max(w2, 200) + 40)
    cx = W / 2
    corpo = f'<g transform="translate({cx - 64} 8) scale(2)">{simbolo("v" + var, p, mono=mono) if mono else simbolo("v" + var, p)}</g>'
    corpo += f'<path transform="translate({cx - w1 / 2:.1f} 172)" d="{d1}" fill="{mono or p["texto2"]}"/>'
    corpo += f'<path transform="translate({cx - w2 / 2:.1f} 234)" d="{d2}" fill="{mono or p["texto"]}"/>'
    corpo += f'<path transform="translate({cx - w3 / 2:.1f} 262)" d="{d3}" fill="{mono or p["sub"]}"/>'
    return svg(W, 276, corpo, "Torre do Eclipse")

for var, p in PAL.items():
    sufixo = "" if var == "escuro" else "-claro"
    grava(f"logo-horizontal{sufixo}.svg", horizontal(var, p))
    grava(f"logo-vertical{sufixo}.svg", vertical(var, p))

# Monocromáticas: uma tinta só (preta para impressão; marfim para fundos escuros)
grava("logo-mono.svg", horizontal("m", PAL["escuro"], mono="#0B0D1A"))
grava("logo-mono-marfim.svg", horizontal("mm", PAL["escuro"], mono="#F4EFE3"))
grava("logo-icon-mono.svg", svg(64, 64, simbolo("im", None, mono="#0B0D1A"), "Torre do Eclipse"))
print("ok")
