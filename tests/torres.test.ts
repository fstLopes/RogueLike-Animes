// Torres de anime: estrutura de 50 andares, chefes, mecânicas, ofertas, save e uma
// partida completa jogada pelo jogador automático.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { catalogo, exclusivos } from "../src/dados/catalogo.ts";
import { itensSoDasTorres } from "../src/dados/arsenal/index.ts";
import { idsDasTorres, rotasDaPartida, torres } from "../src/dados/torres.ts";
import { aleatorioComSemente } from "../src/motor/aleatorio.ts";
import { intencao } from "../src/motor/combate.ts";
import { equiparMelhores } from "../src/motor/equipamentos.ts";
import { aplicarComando, entrarNaSala, estadoInicial } from "../src/motor/jornada.ts";
import { sortearOferta } from "../src/motor/recompensas.ts";
import { importarSave } from "../src/salvamento/save.ts";
import { comandoEsperto } from "./ajudantes/jogador-esperto.ts";

const torresDeAnime = idsDasTorres.filter((id) => id !== "classica");

describe("estrutura das torres", () => {
  test("torres de anime com 50 andares e cinco arcos", () => {
    assert.deepEqual(torresDeAnime, ["one-piece", "naruto", "demon-slayer", "dragon-ball", "jujutsu-kaisen", "bleach", "hunter-x-hunter", "attack-on-titan"]);
    for (const id of torresDeAnime) {
      const torre = torres[id];
      assert.equal(torre.total, 50);
      assert.equal(torre.regioes.length, 5);
      assert.equal(torre.andares.filter((a) => a.chefeDoArco).length, 5);
      assert.equal(torre.andares.filter((a) => a.chefe).length, 10);
    }
  });

  test("a torre clássica tem 20 andares de cada anime com torre, na ordem das torres", () => {
    const classica = torres.classica;
    assert.equal(classica.total, 20 * torresDeAnime.length);
    assert.equal(classica.regioes.length, 4 * torresDeAnime.length);
    assert.equal(classica.andares.filter((a) => a.chefe).length, classica.total / 5);
    torresDeAnime.forEach((id, secao) => {
      for (let k = 1; k <= 20; k++) assert.equal(classica.obraDoAndar(secao * 20 + k), torres[id].obra, `${id} ${k}`);
      assert.equal(classica.inicioDaObra.get(torres[id].obra!), secao * 20 + 1);
      // O chefe de cada seção é um chefe de arco da torre daquele anime (ou um chefe da jornada original).
      const chefe = classica.andares[secao * 20 + 19]!.inimigo.nome;
      assert.ok(torres[id].andares.some((a) => a.chefeDoArco && a.inimigo.nome === chefe) || ["Vegeta", "Kokushibo"].includes(chefe), chefe);
    });
    // As quatro regiões da jornada original continuam lá, com os mesmos chefes.
    for (const chefe of ["Buggy", "Zabuza", "Kokushibo", "Vegeta"]) assert.ok(classica.andares.some((a) => a.chefe && a.inimigo.nome === chefe), chefe);
    assert.equal(classica.andares.at(-1)!.inimigo.nome, "Titã Fundador");
  });

  test("todo drop exclusivo da jornada original ainda cai de algum inimigo da clássica", () => {
    const drops = new Set(torres.classica.andares.map((a) => a.inimigo.drop));
    const semOrigem = [...exclusivos].filter((chave) => !itensSoDasTorres.has(chave) && !drops.has(chave));
    assert.deepEqual(semOrigem, []);
    for (const a of torres.classica.andares) {
      assert.ok(catalogo[a.inimigo.drop], `clássica ${a.numero}: drop ${a.inimigo.drop}`);
      if (a.treino) assert.ok(catalogo[a.treino], `clássica ${a.numero}: treino ${a.treino}`);
    }
  });

  test("inimigos ficam mais fortes a cada volta e todo drop existe no catálogo", () => {
    for (const id of torresDeAnime) {
      const andares = torres[id].andares;
      for (const a of andares) {
        assert.ok(catalogo[a.inimigo.drop], `${id} ${a.numero}: drop ${a.inimigo.drop}`);
        if (a.treino) assert.ok(catalogo[a.treino], `${id} ${a.numero}: treino ${a.treino}`);
      }
      // O mesmo inimigo comum aparece no andar k e no k+5 do arco, mais forte.
      for (let arco = 0; arco < 5; arco++) {
        for (let k = 1; k <= 4; k++) {
          const antes = andares[arco * 10 + k - 1]!;
          const depois = andares[arco * 10 + k + 4]!;
          assert.equal(antes.inimigo.nome, depois.inimigo.nome);
          assert.ok(depois.inimigo.pv > antes.inimigo.pv);
          assert.ok(depois.inimigo.ataque >= antes.inimigo.ataque);
        }
      }
      // O chefe do arco é mais forte que o comum do andar anterior.
      for (const a of andares.filter((x) => x.chefeDoArco)) assert.ok(a.inimigo.ataque > andares[a.numero - 2]!.inimigo.ataque);
    }
  });

  test("todo item exclusivo do arsenal cai de algum inimigo", () => {
    const drops = new Set(Object.values(torres).flatMap((t) => t.andares.map((a) => a.inimigo.drop)));
    const semOrigem = [...exclusivos].filter((chave) => itensSoDasTorres.has(chave) && !drops.has(chave));
    assert.deepEqual(semOrigem, []);
  });

  test("treinos caem em andares de evento", () => {
    for (const id of idsDasTorres) {
      for (const a of torres[id].andares.filter((x) => x.treino)) {
        const estado = estadoInicial(id);
        estado.andar = a.numero - 1;
        assert.ok(rotasDaPartida(estado).includes("evento"), `${id} andar ${a.numero}`);
      }
    }
  });
});

describe("regras nas torres", () => {
  test("mecânica de esquiva vem dos dados (Crocodile escapa de cortes e projéteis)", () => {
    const estado = estadoInicial("one-piece");
    estado.andar = 20;
    const i = intencao(estado, 2);
    assert.equal(i.separa, true);
    assert.deepEqual(i.falham, ["corte", "projetil"]);
    assert.equal(intencao(estado, 3).tipo, "pesado");
  });

  test("técnicas dos chefes das torres têm preparação e golpe", () => {
    const estado = estadoInicial("dragon-ball");
    estado.andar = 30;
    assert.equal(intencao(estado, 2).tipo, "preparacao");
    assert.match(intencao(estado, 3).rotulo, /Supernova/);
  });

  test("ofertas das torres favorecem o anime da torre e usam o arsenal novo", () => {
    let doAnime = 0;
    let total = 0;
    let doArsenal = 0;
    for (let i = 0; i < 300; i++) {
      const estado = estadoInicial("naruto");
      const itens = sortearOferta(estado, 1 + (i % 50), aleatorioComSemente(i));
      total += itens.length;
      doAnime += itens.filter((c) => catalogo[c]?.obra === "Naruto").length;
      doArsenal += itens.filter((c) => itensSoDasTorres.has(c)).length;
      assert.equal(new Set(itens).size, itens.length);
    }
    assert.ok(doAnime / total > 0.55, `fração do anime: ${doAnime / total}`);
    assert.ok(doArsenal > 0);
  });

  test("a torre clássica só oferece o arsenal do anime da seção e favorece esse anime", () => {
    let doAnime = 0;
    let total = 0;
    for (let i = 0; i < 400; i++) {
      const estado = estadoInicial("classica");
      const andar = 1 + ((i * 7) % 160);
      const obra = torres.classica.obraDoAndar(andar);
      for (const c of sortearOferta(estado, andar, aleatorioComSemente(i))) {
        total++;
        if (catalogo[c]?.obra === obra) doAnime++;
        if (itensSoDasTorres.has(c)) assert.equal(catalogo[c]?.obra, obra, `${c} no andar ${andar}`);
      }
    }
    assert.ok(doAnime / total > 0.5, `fração do anime: ${doAnime / total}`);
  });

  test("iniciar com uma torre e vencer o último andar leva à vitória daquela torre", () => {
    const estado = estadoInicial();
    assert.equal(aplicarComando(estado, { tipo: "iniciar", torre: "demon-slayer" }, aleatorioComSemente(1), []), null);
    assert.equal(estado.torre, "demon-slayer");
    assert.equal(estado.andar, 1);
    assert.equal(estado.batalha?.pvInimigo, torres["demon-slayer"].andares[0]!.inimigo.pv);
    estado.andar = 50;
    entrarNaSala(estado, "chefe", aleatorioComSemente(2));
    estado.batalha!.pvInimigo = 1;
    assert.equal(aplicarComando(estado, { tipo: "turno", acaoId: "soco" }, aleatorioComSemente(3), []), null);
    assert.equal(aplicarComando(estado, { tipo: "continuar" }, aleatorioComSemente(3), []) ?? "ok", "Escolha uma recompensa.");
    const item = estado.sala.itens?.[0];
    if (item) aplicarComando(estado, { tipo: "pegar", chave: item }, aleatorioComSemente(3), []);
    else aplicarComando(estado, { tipo: "continuar" }, aleatorioComSemente(3), []);
    assert.equal(estado.tela, "vitoria");
  });

  test("o nível vai além do 10 nas torres de anime", () => {
    const estado = estadoInicial("one-piece");
    estado.xp = 0;
    const eventos: never[] = [];
    for (let i = 0; i < 40; i++) {
      estado.andar = 9;
      entrarNaSala(estado, "combate", aleatorioComSemente(i));
      estado.batalha!.pvInimigo = 1;
      aplicarComando(estado, { tipo: "turno", acaoId: "soco" }, aleatorioComSemente(i), eventos);
    }
    assert.ok(estado.nivel > 10, `nível ${estado.nivel}`);
    assert.ok(estado.nivel <= 30);
  });
});

describe("save das torres", () => {
  test("save v2 (antes das torres) migra para a torre clássica", () => {
    const estado = estadoInicial();
    const { torre: _torre, ...semTorre } = estado;
    const r = importarSave(JSON.stringify({ formato: "torre-do-eclipse", versao: 2, salvoEm: new Date().toISOString(), estado: semTorre }));
    assert.ok(r.ok);
    if (r.ok) {
      assert.equal(r.estado.torre, "classica");
      assert.equal(r.migrado, true);
    }
  });

  test("save v3 guarda a torre e aceita andares até 50", () => {
    const estado = estadoInicial("naruto");
    estado.andar = 47;
    estado.tela = "rota";
    const r = importarSave(JSON.stringify({ formato: "torre-do-eclipse", versao: 3, salvoEm: new Date().toISOString(), estado }));
    assert.ok(r.ok, r.ok ? "" : r.erro);
    if (r.ok) assert.equal(r.estado.torre, "naruto");
  });

  test("recusa torre desconhecida e andar além do total da torre", () => {
    const base = { formato: "torre-do-eclipse", versao: 3, salvoEm: new Date().toISOString() };
    const desconhecida = { ...estadoInicial(), torre: "torre-inexistente" };
    assert.equal(importarSave(JSON.stringify({ ...base, estado: desconhecida })).ok, false);
    const alem = { ...estadoInicial("classica"), andar: 161, tela: "rota" };
    assert.equal(importarSave(JSON.stringify({ ...base, estado: alem })).ok, false);
  });

  test("vitória antiga da clássica (20 andares) pode seguir para o andar 21", () => {
    const estado = estadoInicial("classica");
    estado.andar = 20;
    estado.tela = "vitoria";
    assert.equal(aplicarComando(estado, { tipo: "rota", destino: "combate" }, aleatorioComSemente(1), []), null);
    assert.equal(estado.andar, 21);
    assert.equal(estado.batalha?.pvInimigo, torres.classica.andares[20]!.inimigo.pv);
  });
});

test("o jogador automático conquista cada torre de anime em pelo menos uma de 12 partidas", () => {
  for (const torre of torresDeAnime) {
    let venceu = false;
    for (let i = 0; i < 12 && !venceu; i++) {
      const estado = estadoInicial(torre);
      aplicarComando(estado, { tipo: "iniciar", torre }, aleatorioComSemente(i), []);
      const rng = aleatorioComSemente(1000 + i);
      const decisao = aleatorioComSemente(5000 + i);
      for (let passo = 0; passo < 6000; passo++) {
        const comando = comandoEsperto(estado, decisao, 0.9);
        assert.equal(aplicarComando(estado, comando, rng, []), null, JSON.stringify(comando));
        if (["recompensa", "rota", "evento", "loja", "descanso"].includes(estado.tela)) equiparMelhores(estado);
        if (estado.tela === "derrota") break;
        if (estado.tela === "vitoria") {
          assert.equal(estado.andar, 50);
          venceu = true;
          break;
        }
      }
    }
    assert.ok(venceu, `ninguém venceu a torre ${torre}`);
  }
});
