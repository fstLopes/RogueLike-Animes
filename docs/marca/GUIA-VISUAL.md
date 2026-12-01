# Torre do Eclipse · Guia visual "Eclipse Astral"

Direção escolhida: **Eclipse Astral** (azul-noite, violeta e ouro, halo do eclipse). Ela funciona no menu e no combate porque o fundo escuro deixa PV, energia e raridades legíveis, e o ouro fica reservado à ação principal. Os quadros de mangá entram só nos momentos decisivos (crítico, transformação e golpe final).

Abra `guia-visual.html` para ver a marca, a paleta e as capturas.

## Marca

| Arquivo | Uso |
|---|---|
| `logo-icon.svg` | Ícone isolado em fundo escuro (cabeçalho no celular) |
| `logo-icon-claro.svg` | Ícone em fundo claro |
| `logo-icon-mono.svg` | Ícone em uma cor |
| `logo-horizontal.svg` / `-claro` | Cabeçalho |
| `logo-vertical.svg` / `-claro` | Tela de título (empilhado) |
| `logo-mono.svg` / `logo-mono-marfim.svg` | Logo em uma cor (escuro / marfim) |
| `favicon.svg` | Favicon simplificado, legível em 16 e 32 px |

Todos têm `viewBox`, texto convertido em curvas e nenhuma dependência externa.

## Paleta (papéis)

| Papel | Variável | HEX |
|---|---|---|
| Fundo | `--fundo` / `--noite` | #0B0D1A / #070915 |
| Superfícies | `--painel` / `--painel-2` / `--painel-3` | #12152A / #1A1E3A / #232849 |
| Bordas | `--borda` / `--borda-forte` | #2E3460 / #474F86 |
| Texto | `--texto` / `--texto-2` / `--texto-3` | #F4EFE3 / #B4B8D6 / #858AB0 |
| Ação principal | `--ouro` / `--ouro-forte` | #F2C46D / #E9A84C |
| Magia, halo | `--magia` / `--halo` | #A08CFF / #8E7CFF |
| Vida | `--vida` | #FF5D73 |
| Energia | `--energia` | #5BC0FF |
| Cura, ganho | `--cura` | #6ADFA6 |
| Ataque / Defesa / Técnica | `--acao-*` | #FF7A4D / #7DA2FF / #A88BFF |
| Especial / Forma / Consumível | `--acao-*` | #57D6C8 / #F2C46D / #6ADFA6 |
| Raridades | `--r-*` | ● Comum #AEB4CF · ◆ Rara #4FA3FF · ✦ Épica #A67CFF · ★ Lendária #FFB23F · ✺ Mítica #FF4FA3 |
| Salas | `--sala-*` | Combate #FF7A4D · Elite #FF9D5C · Chefe #FF4F6D · Evento #57D6C8 · Loja #F2C46D · Descanso #6ADFA6 |
| One Piece | `--torre-1/2` | #2B8FE0 + #D98A4E |
| Naruto | `--torre-1/2` | #FFA21F + #3FB26C |
| Demon Slayer | `--torre-1/2` | #5B5FF0 + #E0304A |
| Dragon Ball | `--torre-1/2` | #2F6BFF + #FFC531 |

## Fontes

- **Títulos:** Anton (caixa alta), `--fonte-titulo`
- **Interface:** Inter 400/600/800, `--fonte-texto`
- **Números de combate:** Archivo Black, `--fonte-numero`

As três são OFL e vão embutidas no jogo. Espaçamentos (`--espaco-1…6`), raios (`--raio`, `--raio-pequeno`), sombras e brilhos (`--sombra`, `--brilho-ouro`, `--halo-eclipse`) e cortes (`--corte`) também ficam em `tema.css`.

## Prompts (inglês)

### Símbolo 1024×1024

```
Flat vector emblem for a fantasy anime roguelike game called "Torre do Eclipse", 1024x1024, centered on a deep night-blue background (#0B0D1A). A slender stepped stone tower in ivory (#F4EFE3) rises from the center of a dark eclipse disc; behind it, a thick crescent corona in warm gold gradient (#FFE3A3 to #E9A84C) wraps the right and lower edge of the disc, and a thin violet halo ring (#8E7CFF) glows around the whole circle. A small four-pointed spark sits on the tower tip. Two tiny dark windows and an arched door on the tower. Bold, clean silhouettes, minimal detail, strong contrast, readable when scaled down to 32x32 and 16x16. No text, no letters, no characters, no gradients on the background, no 3D, no photorealism, generous safe margin around the emblem.
```

### Fundo da tela de título 16:9

```
Cinematic 16:9 title-screen background for an anime-inspired turn-based roguelike, 3840x2160. A lone, impossibly tall stepped tower silhouette rises in the center under a total solar eclipse: a black disc with a blazing gold corona (#F2C46D) and a soft violet halo (#8E7CFF) spreading into a deep night-blue sky (#0B0D1A to #1A1E3A). Faint manga-style radial speed lines burst from the eclipse, subtle star dust, layered mountain silhouettes and drifting clouds at the bottom in dark indigo. Painterly anime key-visual lighting with crisp shapes, rim light in gold along the tower edges. Keep the center-top third calm and darker so a logo can sit over it, and keep the lower third dark for UI cards. No text, no logos, no recognizable characters from any existing franchise, no people.
```
