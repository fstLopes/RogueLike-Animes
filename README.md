# Torre do Eclipse

Roguelike de navegador com combate por turnos: nove torres (560 andares no total),
rotas, eventos, lojas, descanso, maestria de itens, transformações e 605 itens.

**[Jogue no navegador](https://fstlopes.github.io/RogueLike-Animes/)**

## Jogue localmente

Na raiz do projeto, instale as dependências e inicie o servidor de desenvolvimento.

```bash
npm install
npm run dev
```

Abra [http://localhost:5173](http://localhost:5173) no navegador. Consulte [Requisitos](#requisitos) para ver as versões e dependências.

## Torre clássica: 20 andares de cada anime

- A Torre clássica agora tem **160 andares**: 20 de cada um dos 8 animes com torre,
  na ordem das torres (One Piece, Naruto, Demon Slayer, Dragon Ball, Jujutsu Kaisen,
  Bleach, Hunter × Hunter e Attack on Titan). Cada anime tem 4 regiões de 5 andares;
  o último chefe é o Titã Fundador.
- Cada região é um arco da torre daquele anime (os três últimos inimigos comuns, o
  subchefe e o chefe do arco, com retratos e técnicas) ou uma das quatro regiões da
  jornada original (East Blue, País das Ondas, Castelo Infinito e Arena do Ki), que
  continuam com os mesmos inimigos, drops exclusivos e treinos. A lista fica em
  `src/dados/torres/classica.ts`.
- A força segue a curva das torres de 50 andares esticada para 160, com reforço de
  10% de vida e 8% de ataque (`FORCA_DA_CLASSICA`). Nível máximo 30; cada nível custa
  o triplo do XP de uma torre de anime.
- Na seção de cada anime, as ofertas favorecem aquele anime e incluem o arsenal dele.
- A trilha lateral mostra a região atual aberta e resume os outros animes numa linha.
- O teste de equivalência continua jogando a jornada original de 20 andares: as regras
  originais ligam `torreClassicaOriginal` em `src/motor/regras.ts`.
- Vitórias antigas da Torre clássica (20 andares) podem continuar no andar 21.

## Outros animes: 10 itens novos para cada

- As 17 obras sem torre própria (My Hero Academia, Tokyo Ghoul, Fullmetal Alchemist,
  Berserk, Fate, JoJo, Solo Leveling, Black Clover, Sword Art Online, Nanatsu no
  Taizai, Gachiakuta, Frieren, Chainsaw Man, Mob Psycho 100, Yu-Gi-Oh!, Record of
  Ragnarok e One Punch Man) ganharam 10 itens cada (170 no total), em
  `src/dados/outros-animes.ts`. Agora toda obra tem pelo menos 10 itens.
- Usam o formato compacto do arsenal (descrição e animação geradas) e aparecem nas
  ofertas de todas as torres. Transformações novas: Full Cowl 100% e 8%, Kakuja
  Centopeia, Transmutação sem Círculo, Fúria do Berserker, Forma Demônio Negro, Modo
  Assalto, Forma Híbrida, Modo ???% de Mob e Garou Monstro.
- **Ícones provisórios** gerados com `npx tsx ferramentas/icones/provisorios.ts outros`.

## Torres novas

| Torre | Arcos (chefe de cada um) | Itens |
|---|---|---|
| **Jujutsu Kaisen** | Ventre Amaldiçoado (Mahito) · Intercâmbio de Kyoto (Hanami) · Inventário Oculto (Toji) · Incidente de Shibuya (Kenjaku) · Jogo do Abate (Sukuna) | 40 novos + Nuvem Brincalhona |
| **Bleach** | Cidade de Karakura (Menos Grande) · Soul Society (Byakuya) · Hueco Mundo (Ulquiorra) · Karakura Falsa (Aizen) · Guerra Sangrenta (Yhwach) | 40 novos + Zangetsu e Sode no Shirayuki |
| **Hunter × Hunter** | Exame Hunter (Illumi) · Arena Celestial (Hisoka) · Leilão de Yorknew (Chrollo) · Greed Island (Genthru) · Formigas Quimera (Meruem) | 40 novos + Ten e Botas do uniforme de caçador |
| **Attack on Titan** | Batalha de Trost (Titã Colossal) · Floresta Gigante (Titã Fêmea) · Golpe de Estado (Titã de Rod Reiss) · Retomada de Shiganshina (Titã Bestial) · O Estrondo (Titã Fundador) | 40 novos + Calça, Cachecol e Ração da Tropa |

- Mesma estrutura das outras torres de anime: 50 andares, 5 arcos, subchefe no 5º e
  chefe no 10º andar de cada arco, nível máximo 30.
- Os itens que a obra já tinha na torre clássica continuam com as mesmas chaves e
  agora também contam para o "Mestre de …" e para a barra da obra no índice.
- Transformações novas: Receptáculo de Sukuna e Rei das Maldições (Dedo de Sukuna);
  Hollowficação, Resurrección: Pantera, Segunda Etapa, Getsuga Final, Vollständig e
  Fusão com o Hōgyoku (Bleach); Terpsichora, Emperor Time e Gon Adulto (Hunter × Hunter);
  Titã de Ataque, Fêmea, Blindado, Colossal, Bestial e Fundador (Attack on Titan).
- **Ícones provisórios:** os itens e retratos das torres novas são emblemas gerados
  por `ferramentas/icones/provisorios.ts` (marcados com `"provisorio": true` no
  manifesto). Para trocar por uma ilustração, sobrescreva o `.webp` com o mesmo nome.

## Ajustes de equilíbrio

- **Torres de anime:** os chefes dos arcos (andares 10, 20, 30 e 40) e os inimigos dos
  arcos finais ficaram mais fortes, e o chefe do andar 50 um pouco mais fraco. Antes,
  quase toda derrota acontecia no último andar.
- **Nível:** subir pede 3 XP até o nível 5 e 1 XP a mais a cada 5 níveis. Quem luta em
  quase todo andar termina a torre perto do nível 25 (antes, por volta do 17).
- **Torre clássica:** usa a curva das torres de anime esticada para 160 andares, com
  `FORCA_DA_CLASSICA` em `src/dados/torres.ts` (veja a seção da Torre clássica acima).

## Novidades da v2.5 · regras de combate

- **Melhoria de armas e poderes:** cada nível soma 25% do dano base do golpe, até +4
  (+100%). Armaduras seguem com +2 de defesa por nível, sem limite.
- **Defender** também cura 10% da vida máxima.
- **Vida e energia pela defesa:** a defesa dos itens equipados agora conta junto com a dos
  pontos (cada 2 de defesa = +10 de vida e +3 de energia máximas).
- **5 passivas** equipadas ao mesmo tempo.
- **Energia do golpe pela raridade da arma:** Comum 2, Rara 3, Épica 4, Lendária 5, Mítica 6.
- **Transformar:** imune ao inimigo naquele turno e cura 30% da vida máxima.
- Inimigos das torres de 50 andares reajustados para compensar as curas.
- Os filtros do índice de itens não afetam mais a mochila.

## Novidades da v2.4 · identidade "Eclipse Astral"

- **Marca nova:** símbolo da torre dentro do eclipse, logo horizontal (cabeçalho),
  empilhado (título), ícone (celular) e favicon. SVGs em `public/marca/`, guia em
  `docs/marca/guia-visual.html` e gerador em `ferramentas/marca/gerar.py`.
- **Tokens:** cores, fontes, espaçamentos, raios, sombras e cortes em `src/estilos/tema.css`;
  a aplicação nas telas fica em `src/estilos/astral.css`. Acento por torre via `data-torre`.
- **Fontes embutidas (OFL):** Anton (títulos), Inter (interface), Archivo Black (números).
- **Título:** logo empilhado; cartas de torre com o acento de cada anime e o chefe final.
- **Combate:** placas de PV do inimigo e do herói dentro da arena, selo do turno, cor por
  tipo de ação, custo de energia nas categorias e quadros de mangá no crítico, na
  transformação e no golpe final (respeitam o modo de animação reduzido).
- **Rota:** mapa do arco com ícones de combate, elite, chefe, loja, evento e descanso,
  posição atual e rotas abertas.
- **Mochila e ficha:** símbolo de raridade junto da cor, molduras por raridade, espaços de
  equipamento, "Equipar melhores" em destaque e comparação com o item equipado.
- **Recompensas:** lendárias e míticas aparecem em etapas (ícone, nome, raridade, efeito),
  com botão para pular.

IDs de itens, regras de combate e saves não mudaram.

## Novidades da v2.3

- **Defesa:** cada ponto de atributo em defesa dá +2 de defesa, +10 de vida máxima
  e +3 de energia máxima.
- **Três poderes:** o slot de poder tem 3 espaços (como as passivas). Todas as
  habilidades, especiais e transformações dos poderes equipados ficam no combate.
- **Duas transformações ao mesmo tempo:** de itens diferentes (ex.: Selo
  Amaldiçoado + Modo Sábio); os bônus somam. Cada item transforma uma vez por luta.
- **Combate em menus:** primeiro a categoria (Atacar, Transformar, Consumível,
  Especial; Defender fica direto no menu), depois a ação. Esc ou Backspace volta.
- **Crítico, esquiva e regeneração:** Haki da Observação (15% de esquiva),
  Sharingan (10% de esquiva), Byakugan (15% de crítico), Mundo Transparente (20%
  de crítico e 8% de esquiva), Óculos de Atirador e Scouter (crítico), Rokushiki e
  Teletransporte (esquiva), Células de Regeneração (8 PV por turno), Marca do
  Caçador e Kaioken x20 (crítico na forma), Ultra Instinto (30% de esquiva na
  forma). Cada nível de maestria soma +2%. Crítico até 50% (1,5× de dano),
  esquiva até 40%. As chances aparecem no painel do personagem.
- **Mochila:** filtros por anime e raridade e ordem por raridade (maior → menor
  ou o contrário).
- **Ficha de arma e poder:** lista todas as habilidades (ataque, técnica,
  especial, transformações e efeitos passivos), se já estão liberadas e como
  desbloquear (maestria, nível).
- **Índice de itens** no menu principal: todos os itens, os já obtidos em
  qualquer jornada revelados e os que faltam como silhuetas, com progresso por
  anime, filtros e ficha. O índice fica no save (e na conta online) e não zera.
- **Save v4:** `formas`/`formasUsadas` no combate e `colecao` (índice). Saves
  antigos migram sozinhos; o índice começa com os itens da jornada salva.
- As regras novas ficam em `src/motor/regras.ts`. O teste de equivalência roda com
  as regras originais e confere que o resto do motor ainda bate com o jogo original.

## Torres de anime (v2.2)

Na tela inicial você escolhe a torre:

| Torre | Arcos (chefe de cada um) |
|---|---|
| **One Piece** | East Blue (Arlong) · Alabasta (Crocodile) · Enies Lobby (Rob Lucci) · Marineford (Akainu) · Wano (Kaido) |
| **Naruto** | País das Ondas (Zabuza) · Exame Chūnin (Gaara) · Resgate do Sasuke (Sasuke) · Akatsuki (Itachi) · Quarta Guerra (Madara) |
| **Demon Slayer** | Monte Fujikasane (Kyogai) · Natagumo (Rui) · Trem Infinito (Akaza) · Distrito e Vila (Gyutaro) · Castelo Infinito (Muzan) |
| **Dragon Ball** | Clássico (Piccolo Daimaoh) · Saiyajin (Vegeta) · Namek (Freeza) · Androides (Cell) · Majin Buu (Majin Buu) |
| **Torre clássica** | 20 andares de cada anime com torre (160 no total) |

- Cada torre de anime tem **50 andares em 5 arcos de 10**. Os andares 1–4 e 6–9 de
  cada arco usam quatro inimigos do arco (a segunda volta é mais forte), o 5º é um
  subchefe e o 10º é o chefe do arco.
- Chefes têm mecânicas: Crocodile, Gaara, Kizaru e Obito escapam de certos tipos de
  golpe num turno a cada três; outros preparam uma técnica antes do golpe pesado.
- **191 itens novos** (One Piece 53, Naruto 52, Demon Slayer 47, Dragon Ball 39),
  cada um com ícone, animação e, em vários, transformações (Asura, Ifrit Jambe,
  Susanoo, Oito Portões, Marca do Caçador, Kaioken, Super Saiyajin 2 e 3, Blue,
  Ultra Instinto, Vegetto, Gotenks, Oozaru…).
- Nas ofertas de uma torre, cada item tem 60% de chance de vir daquele anime; o
  resto vem do catálogo inteiro. Na torre clássica, só o arsenal do anime da seção atual aparece.
- Nível máximo 30 nas torres de anime, com XP crescente por nível.
- Saves antigos continuam funcionando e abrem na torre clássica (save v3).

### Ícones e retratos

- `public/icones/` tem 381 ícones de itens e 240 retratos de inimigos (WebP,
  176 × 176), listados em `public/icones/manifesto.json`. `public/icones/index.html`
  é uma galeria para conferir tudo no navegador. Veja `docs/icones-v2.2.md`.
- Os ícones aparecem nas recompensas, na mochila, na ficha, no perfil e nos botões
  de ação do combate. Itens sem ilustração usam o recorte do atlas original.
- Os retratos ficam no lugar do símbolo do inimigo, no disco do eclipse. O inimigo
  comum que volta nos andares 6–9 do arco usa o mesmo retrato. Na torre clássica,
  quem também aparece nas torres de anime (Buggy, Zabuza, Kokushibo, Vegeta…)
  usa o mesmo retrato; os demais mantêm o símbolo.
- `src/dados/icones-ilustrados.ts` liga os IDs às imagens; `tests/icones.test.ts`
  confere o manifesto contra o catálogo, as torres e os arquivos.

## Expansão v2.1

- **11–15 · Castelo Infinito:** capítulo de Demon Slayer com Kokushibo como chefe.
- **16–20 · Arena do Ki:** capítulo de Dragon Ball com Vegeta como chefe.
- São 30 itens novos, incluindo dez Respirações. Equipe cada Respiração no slot
  **Poder** para usar seu golpe. Técnicas como Kamehameha, Kienzan e Genki Dama
  também ocupam esse slot.
- O evento do 12º andar oferece a Respiração da Água e o do 17º, Kamehameha, se
  ainda não foram obtidos. Kokushibo deixa a Respiração da Lua.
- Um save já concluído no 10º andar pode entrar na expansão pelo botão
  **Continuar no andar 11**.
- Consulte [as fichas da expansão](docs/animacoes.md#expansao-21).

A versão 2 reescreve o jogo original (um único arquivo HTML) em **Vite + TypeScript**
com as mesmas regras, adiciona uma **animação própria para cada ataque e
transformação** e uma **API PHP + MySQL** opcional para contas e saves online.

- O jogo funciona sem servidor: o progresso é salvo no navegador.
- Com a API rodando, dá para criar uma conta e sincronizar o save entre aparelhos.
- As regras foram verificadas contra o jogo original (veja [Testes](#testes)).

## Requisitos

| Para | Precisa de |
|---|---|
| Jogar e desenvolver | Node.js 22 ou mais novo e npm |
| Modo online | PHP 8.2+ com `pdo_mysql` e MySQL 8 (ou MariaDB 10.6+) |
| Modo online sem MySQL (desenvolvimento) | PHP 8.2+ com `pdo_sqlite` |
| Testes no navegador | `npx playwright install chromium` |

## Rodar localmente (sem servidor)

```bash
npm install
npm run dev
```

Abra http://localhost:5173. O jogo salva em `localStorage`; o painel **Save** mostra
"Salvo neste aparelho · modo offline" quando a API não está rodando.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento do Vite (porta 5173), com proxy de `/api` para a porta 8080 |
| `npm run typecheck` | Verifica os tipos (TypeScript em modo `strict`) |
| `npm test` | Testes de regras, saves, recompensas, formas e cobertura das animações |
| `npm run verificar` | Tipos + testes |
| `npm run build` | Verifica tipos e gera `dist/` |
| `npm run preview` | Serve `dist/` em http://localhost:4173 |
| `npm run api:migrar` | Cria ou atualiza as tabelas do banco |
| `npm run api` | API PHP em http://localhost:8080 |
| `npm run api:test` | Teste de integração da API (usa SQLite temporário) |
| `npm run servir:completo` | Serve `dist/` e a API juntos em http://localhost:8080 (como em produção) |
| `npm run test:navegador` | Testa todas as animações no Chromium (precisa do `preview` rodando) |
| `npm run test:online` | Testa conta, sincronização e conflito entre dois aparelhos (precisa do `servir:completo`) |
| `npm run test:fluxo` | Joga pela interface em 360 px e 1440 px: jornada, luta, recompensa, ficha do item, save e Recomeçar |
| `npm run capturar-telas -- <pasta> 1440,768,360` | Captura as telas principais e aponta rolagem horizontal ou botões cortados |

## Modo online

### 1. Banco MySQL

```sql
CREATE DATABASE torre_do_eclipse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'torre_app'@'localhost' IDENTIFIED BY 'uma-senha-forte';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES
  ON torre_do_eclipse.* TO 'torre_app'@'localhost';
```

### 2. Configuração

```bash
cp server/.env.example server/.env
# edite DB_USUARIO, DB_SENHA e, se preciso, DB_HOST e DB_PORTA
npm run api:migrar
```

Sem MySQL instalado, use SQLite para desenvolver: no `server/.env`, troque para
`DB_DRIVER=sqlite` e `DB_ARQUIVO=server/dados/torre.sqlite`.

Se o PHP não conseguir gravar sessões na pasta padrão, defina `SESSAO_PASTA` no `.env`.

### 3. Rodar

Em dois terminais:

```bash
npm run api   # API em :8080
npm run dev   # jogo em :5173; /api vai para :8080 pelo proxy do Vite
```

No jogo, abra **Conta e save**, crie uma conta e jogue. O painel **Save** mostra:

- **Salvo neste aparelho**: sem conta (ou servidor fora do ar). O jogo continua normal.
- **Salvo localmente · aguardando envio** / **Sincronizando…**: há mudanças a enviar.
- **Sincronizado com a conta**: o servidor tem o mesmo progresso.
- **Conflito entre aparelhos**: outro aparelho salvou um progresso mais novo. O jogo
  mostra os dois e você escolhe qual manter.

Para apontar o proxy para outra porta, defina `API_PROXY_TARGET` (ex.: `API_PROXY_TARGET=http://localhost:9000 npm run dev`).
Se a API ficar em outro caminho do mesmo domínio (por exemplo `/jogo/api`), defina `VITE_API_URL` antes do build. A API não aceita outro domínio: a sessão depende de cookie na mesma origem.

### Produção

1. `npm run build` gera `dist/`.
2. Sirva `dist/` e `server/public/` no **mesmo domínio**, encaminhando `/api/*` para
   `server/public/index.php`. Exemplo com nginx:

   ```nginx
   root /var/www/torre/dist;
   location / { try_files $uri /index.html; }
   location /api/ {
     include fastcgi_params;
     fastcgi_param SCRIPT_FILENAME /var/www/torre/server/public/index.php;
     fastcgi_pass unix:/run/php/php8.3-fpm.sock;
   }
   ```

3. No `server/.env`: `APP_AMBIENTE=producao` e `SESSAO_SEGURA=true` (exige HTTPS).

### API

| Rota | Descrição |
|---|---|
| `GET /api/session` | Diz se há conta conectada e devolve o token CSRF |
| `POST /api/register` | `{ usuario, senha }` · cria a conta e entra |
| `POST /api/login` | `{ usuario, senha }` |
| `POST /api/logout` | Encerra a sessão |
| `GET /api/save` | `{ save: null }` ou `{ save: { revisao, dados, atualizado_em } }` |
| `PUT /api/save` | `{ revisao_base, dados }` · grava só se `revisao_base` for a revisão atual; senão responde 409 com o save atual |

Segurança: PDO com consultas parametrizadas, `password_hash()` / `password_verify()`,
sessão em cookie `HttpOnly` + `SameSite=Lax` (+ `Secure` em produção), id de sessão
trocado no login, token CSRF no cabeçalho `X-CSRF-Token` em toda escrita, checagem
de `Origin`, validação de entrada no servidor, limite de tentativas de login e
limite de tamanho do save. O id da conta vem sempre da sessão, nunca do pedido,
então cada conta só acessa o próprio save.

### Por que não há ranking

O servidor guarda o save, mas não joga a partida: o resultado é calculado no
navegador e pode ser editado. Um ranking competitivo exigiria rodar o motor de
combate no servidor (receber as ações, não o estado) para validar cada partida.
O motor já é isolado do DOM (`src/motor/`), o que facilita esse passo no futuro.

## Saves

- O save fica em `localStorage["torre-do-eclipse:save"]` no formato versionado
  `{ formato: "torre-do-eclipse", versao: 4, salvoEm, estado }` (o estado guarda a
  torre da jornada, as transformações ativas e o índice de itens; saves v2 e v3
  são migrados).
- **Conta e save → Exportar save** baixa um `.json`; **Importar save** aceita esse
  arquivo e também o save do jogo original.
- Todo save carregado, importado ou vindo do servidor é migrado e validado
  (`src/salvamento/`); um arquivo inválido é recusado sem quebrar o jogo.

### Trazer o save da versão antiga

O jogo original gravava em `localStorage["torre-do-eclipse-1"]`. Se a versão nova
for aberta **no mesmo endereço** em que você jogava a antiga, o save é encontrado,
migrado e mantido (o antigo não é apagado).

Normalmente a versão antiga era aberta direto do disco (`file://…/Torre_do_Eclipse.html`)
e a nova roda em outro endereço (`http://localhost:5173`). Cada endereço tem o
próprio `localStorage`, então é preciso exportar:

1. Abra o `Torre_do_Eclipse.html` antigo **no mesmo navegador** em que você jogava.
2. Abra o console (F12 → Console), cole e aperte Enter:

   ```js
   (() => {
     const dados = localStorage.getItem("torre-do-eclipse-1");
     if (!dados) return console.log("Nenhum save encontrado neste endereço.");
     const link = document.createElement("a");
     link.href = URL.createObjectURL(new Blob([dados], { type: "application/json" }));
     link.download = "torre-do-eclipse-save-antigo.json";
     link.click();
   })();
   ```

3. No jogo novo, abra **Conta e save → Importar save** e escolha o arquivo baixado.

## Estrutura

```
torre-do-eclipse/
├── index.html                  marcação da página
├── package.json · vite.config.ts
├── tsconfig.json               tipos do jogo e dos testes (tsconfig.navegador.json: testes de navegador)
├── src/
│   ├── main.ts                 ponto de entrada
│   ├── dominio/tipos.ts        Item, Inimigo, AcaoDeCombate, ResultadoDoTurno, EstadoDaPartida…
│   ├── dados/                  catálogo, torres (torres.ts + torres/conteudo.ts e um arquivo por torre nova), arsenal das torres de anime, textos
│   ├── motor/                  regras sem DOM
│   │   ├── combate.ts          turnos, dano, energia, formas, vitória e derrota → eventos
│   │   ├── jornada.ts          salas, rotas, loja, evento, descanso e despachante de comandos
│   │   ├── inventario.ts · equipamentos.ts · progressao.ts · recompensas.ts · consultas.ts
│   │   └── aleatorio.ts        sorteio do navegador e gerador com semente (testes)
│   ├── salvamento/             save.ts (único acesso ao localStorage), migrações e validação
│   ├── online/                 cliente da API e sincronização com revisões
│   ├── interface/              controlador, telas, silhueta do herói e utilitários de HTML
│   ├── animacoes/              registro por id, reprodutor, golpes, formas, inimigos e efeitos
│   ├── estilos/                tema (cores e fontes), layout, combate, salas, mochila, itens, animações, formas e conta
│   └── assets/
│       ├── atlas/              as 4 folhas de sprites extraídas do HTML original
│       └── itens/              ícone individual de cada item (arte-fonte das folhas)
├── server/
│   ├── public/index.php        entrada da API
│   ├── src/                    Api, Sessao, Contas, Saves, Validacao, Banco, Http, Configuracao
│   ├── migrations/mysql/       migrações do MySQL (e sqlite/ para desenvolvimento e testes)
│   ├── bin/migrar.php          aplica migrações pendentes
│   ├── tests/executar.php      teste de integração da API
│   └── .env.example
├── tests/                      testes do motor, saves, formas, itens e animações
│   ├── navegador/              testes no Chromium (animações e modo online)
│   └── referencia/             código do jogo original, usado no teste de equivalência
└── docs/
    ├── animacoes.md            inventário de todas as animações e sprites sugeridos
    ├── testes.md               o que foi testado
    └── capturas/               capturas tiradas nos testes
```

## Interface

Tema "Eclipse": base preto-azulada, violeta para energia e magia, dourado para
ações principais e conquistas. Todas as cores ficam em variáveis no início de
`src/estilos/tema.css`:

| Variável | Uso | Cor |
|---|---|---|
| `--fundo` | Fundo geral | `#0B0E18` |
| `--painel`, `--painel-2` | Painéis e superfícies elevadas | `#141929`, `#1C2236` |
| `--borda` | Bordas e divisórias | `#303850` |
| `--texto`, `--texto-2` | Texto principal e secundário | `#F4F1FF`, `#B7BDD4` |
| `--ouro` | Ações principais e XP | `#FFC779` |
| `--magia` | Energia e magia | `#A995FF` |
| `--vida` | Vida e dano recebido | `#FF727E` |
| `--cura` | Cura e sucesso | `#68DDB3` |
| `--r-comum` … `--r-mitica` | Raridades (Lendária dourada, Mítica magenta) | |

Títulos usam **Barlow Condensed** e o restante usa **Inter**, carregadas do Google
Fonts no `index.html`. Sem internet, o jogo usa fontes condensadas do sistema.

Comparações de antes e depois e capturas em 360 px e 768 px estão em `docs/redesign/`.

## Arquitetura

```
clique → Aplicacao.comandar(comando)
           │
           ├─ motor/executarComando(estado, comando, aleatorio)   (puro, sem DOM)
           │     └─ { aceito, estado novo, eventos do turno }
           ├─ save.ts salva o estado novo  →  sincronização (se houver conta)
           ├─ animacoes/tocarTurno(eventos)  (entrada bloqueada até terminar ou pular)
           └─ redesenha a tela com o estado novo
```

Para expandir:

- **Item novo**: entrada em `src/dados/catalogo.ts` + animação em `src/animacoes/`
  (veja `docs/animacoes.md`). Os testes avisam se faltar animação.
- **Item de anime novo**: uma linha em `src/dados/arsenal/<anime>.ts` (efeitos, ícone,
  desenho da animação); a animação e a descrição são geradas.
- **Torre, arco ou inimigo novo**: `src/dados/torres/conteudo.ts` (a força vem da
  curva em `src/dados/torres.ts`). A torre clássica junta arcos das torres de anime e as
  regiões originais (`inimigos.ts` e `andares.ts`) em `src/dados/torres/classica.ts`.
- **Mudança no formato do save**: aumente `VERSAO_ATUAL` e adicione a migração em
  `src/salvamento/migracoes.ts`.

## Testes

Veja o resumo em [`docs/testes.md`](docs/testes.md).

```bash
npm run verificar           # tipos + 96 testes
npm run api:test            # 34 verificações da API
npm run build && npm run preview          # e, em outro terminal:
npm run test:icones         # ícones da recompensa ao perfil e retratos das torres (1440 e 390 px)
npm run test:navegador      # 66 animações + 10 cenários no Chromium
```
