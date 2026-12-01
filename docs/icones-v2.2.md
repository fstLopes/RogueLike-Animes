# Ícones da Torre do Eclipse v2.2

## Arquivos

- `public/icones/index.html` abre a galeria diretamente no navegador. Busque por nome, ID ou arco e filtre por anime ou categoria.
- `public/icones/itens/` contém 381 ícones em WebP, com o ID do catálogo no nome do arquivo.
- `public/icones/inimigos/` contém 240 retratos em WebP, agrupados por torre. O arquivo leva o número do primeiro andar da aparição. As duas aparições de um inimigo comum compartilham o retrato.
- `public/icones/manifesto.json` mapeia os arquivos para os IDs dos itens e para os andares dos inimigos.

As imagens medem 176 × 176 pixels. A galeria abre o arquivo individual quando você clica na imagem. No jogo, os itens aparecem no inventário, no perfil e nas recompensas, e os retratos aparecem na arena das torres de anime.

## Referências visuais

| Obra | Elementos consultados | Referências |
| --- | --- | --- |
| One Piece | Akuma no Mi, visual de Crocodile e elenco das ilhas | [Guia de Akuma no Mi](https://one-piece.com/devilfruit/), [Crocodile](https://one-piece.com/character/Crocodile/index.html), [Galeria oficial](https://one-piece.com/character/) |
| Naruto | Máscara de Haku, visual de Zabuza, cabaça de Gaara, Itachi, Sasuke e Madara | [Haku e Zabuza](https://naruto-official.com/en/news/01_2635), [Gaara](https://naruto-official.com/en/news/01_1688), [Itachi](https://naruto-official.com/en/news/01_1814), [Sasuke](https://naruto-official.com/en/news/01_1856), [Madara](https://naruto-official.com/en/news/01_1663) |
| Demon Slayer | Nichirin, máscara de Inosuke, respirações, Akaza, Kokushibo e outros demônios | [Trem Infinito](https://demonslayer-anime.com/mugentrain/character/), [Distrito do Entretenimento](https://demonslayer-anime.com/eda/character/?id=04), [Vila dos Ferreiros](https://demonslayer-anime.com/sva/character/), [Castelo Infinito](https://demonslayer-anime.com/infinitycastle/character/) |
| Dragon Ball | Nyoibo, Nuvem Voadora, Radar do Dragão, Esferas e elenco | [Itens de Dragon Ball](https://en.dragon-ball-official.com/news/01_1644.html), [Galeria oficial de personagens](https://en.dragon-ball-official.com/search.php?tag=WeeklyCharacterShowcase) |

## Ícones provisórios das torres novas

Os itens e inimigos das torres novas (a partir de Jujutsu Kaisen) ainda não têm
ilustração. `ferramentas/icones/provisorios.ts` desenha um emblema para cada um: a forma
do slot (lâmina, orbe, insígnia, roupa ou frasco) na cor do item, com o símbolo do
catálogo e uma marca por raridade; os inimigos viram um busto em silhueta com o símbolo
no peito, e chefes ganham uma coroa de energia. Essas entradas têm `"provisorio": true`
no manifesto. Para pôr a arte definitiva, salve o WebP (176 × 176) com o mesmo nome e
apague o campo `provisorio`.

```bash
CHROME_PATH=/caminho/do/chromium npx tsx ferramentas/icones/provisorios.ts jujutsu-kaisen
```

As ilustrações foram geradas para o jogo com base nessas referências e nas descrições do catálogo. Nos casos em que o visual varia ou o jogo descreve um inimigo genérico, o arquivo usa uma interpretação estilizada.
