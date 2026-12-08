/* Suíte completa do navegador, em paralelo.
 *
 * Cada módulo recebe { browser, baseURL } e abre o próprio contexto (localStorage,
 * relógio e rotas isolados), então a ordem entre módulos não importa. O processo
 * principal distribui os módulos entre N processos filhos; cada filho tem o próprio
 * servidor e o próprio Chromium e roda um módulo por vez, como antes. Os testes são
 * os mesmos: só deixam de esperar uns pelos outros.
 *
 *   node tests/browser.cjs                      todos (BROWSER_WORKERS=4 por padrão)
 *   node tests/browser.cjs folgas pdf           só os módulos cujo nome contém o texto
 *   BROWSER_WORKERS=1 node tests/browser.cjs    sequencial, como antes
 *   BROWSER_TIMEOUT_MS=30000                    espera padrão do Playwright (90 s em paralelo)
 *
 * Os módulos mais longos começam primeiro (tempos da última execução em
 * test-results/browser-tempos.json), para nenhum processo ficar sozinho no fim. */
const { fork } = require("node:child_process");
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const os = require("node:os");
const path = require("node:path");

// "nome", "nome:/" (baseURL com barra no fim, como cada módulo espera) ou
// "nome@i/n" (parte i de n de um módulo longo, que recebe { parte: [i, n] }).
const MODULOS = [
  "browser-principal",
  "browser-edicao-manual",
  "browser-previas:/",
  "browser-ajustes-cobertura:/",
  "browser-exportar-suporte:/",
  "browser-regime-preservado:/",
  "browser-funcionamento-24h:/",
  "browser-duracao-almoco:/",
  "browser-pausas-extras:/",
  "browser-replicar-restricoes:/",
  "browser-restricoes:/",
  "browser-sexo-nomes",
  "browser-computo-cct",
  "browser-pendencias",
  "browser-etapas",
  "browser-sci:/",
  "browser-dominio:/",
  "browser-conversao:/",
  "browser-importacao:/",
  "browser-demo-segmentos@0/3",
  "browser-demo-segmentos@1/3",
  "browser-demo-segmentos@2/3",
  "browser-marca-demo",
  "browser-seasonal-preview",
  "browser-seasonal",
  "browser-theme",
  "browser-interface",
  "browser-ajuda-colaboradores:/",
  "browser-horarios-compensados",
  "browser-workspace",
  "browser-calculo-loading",
  "browser-filtro-funcao",
  "browser-escala-fixa",
  "browser-avisos-faixas",
  "browser-rolagem-estavel",
  "browser-resumo-folgas",
  "browser-planejamento-flexivel",
  "browser-transicao42-stf",
  "browser-diagnostico-layout",
  "browser-diagnostico5x2",
  "browser-horarios-escala",
  "browser-loading",
  "browser-dialogs",
  "browser-tutorial:/",
  "browser-setores:/",
  "browser-ec141:/",
  "browser-open-quota:/",
  "browser-workspace-results:/",
  "browser-correcoes-interface:/",
  "browser-interacoes:/",
  "browser-dias-fechados:/",
  "browser-explicacao-busca:/",
  "browser-redistribuicao-combinada:/",
  "browser-previa-recolhida:/",
  "browser-sobre:/",
  "browser-ajuda:/",
  "browser-termos:/",
  "browser-termo-aditivo:/",
  "browser-conferencia-diagnostico:/",
  "browser-conversao-layout:/",
  "browser-revezamento-quinzenal:/",
  "browser-replicar-horario:/",
  "browser-margem-act:/",
  "browser-contratacao:/",
  "browser-planos:/",
  "browser-empresas:/",
  "browser-senha:/",
  "browser-convites:/",
  "browser-minha-conta:/",
  "browser-conta-email:/",
  "browser-domingos:/",
  "browser-pdf:/",
  "browser-fim-semana:/",
  "browser-feriado-folga:/",
  "browser-folgas:/",
  "browser-sabado:/",
  "browser-feriados:/",
  "browser-cobertura:/",
];

if (process.env.BROWSER_WORKER) worker();
else main();

async function main() {
  const filtros = process.argv.slice(2);
  const fila = MODULOS.filter((m) => !filtros.length || filtros.some((f) => m.split(/[:@]/)[0].includes(f)));
  if (!fila.length) {
    console.error(`Nenhum módulo corresponde a: ${filtros.join(" ")}`);
    process.exit(1);
  }
  const arqTempos = path.resolve(__dirname, "../test-results/browser-tempos.json");
  let tempos = {};
  try { tempos = JSON.parse(readFileSync(arqTempos, "utf8")); } catch {}
  // Sem histórico, o módulo é tratado como longo (começa cedo).
  fila.sort((a, b) => (tempos[b] ?? Infinity) - (tempos[a] ?? Infinity));
  const padrao = Math.max(1, Math.min(4, os.availableParallelism?.() ?? os.cpus().length));
  const n = Math.max(1, Math.min(Number(process.env.BROWSER_WORKERS) || padrao, fila.length));
  const inicio = Date.now(), falhas = [];
  let feitos = 0;
  console.log(`${fila.length} módulos em ${n} processo(s)`);
  await Promise.all(Array.from({ length: n }, () => new Promise((resolve, reject) => {
    const filho = fork(__filename, [], { env: { ...process.env, BROWSER_WORKER: "1", BROWSER_WORKERS_EFETIVOS: String(n) }, stdio: ["ignore", "inherit", "inherit", "ipc"] });
    let atual = null;
    const proximo = () => {
      atual = fila.shift();
      if (atual) filho.send({ modulo: atual });
      else filho.send({ fim: true });
    };
    filho.on("message", (msg) => {
      if (msg.pronto) return proximo();
      feitos++;
      tempos[msg.modulo] = msg.ms;
      const nome = msg.modulo.split(":")[0].replace(/@(\d+)\/(\d+)$/, (_, i, n) => ` (parte ${+i + 1}/${n})`);
      const saida = msg.saida.trimEnd();
      if (msg.ok) console.log(`${saida ? saida + "\n" : ""}[${feitos}] PASS ${nome} (${(msg.ms / 1000).toFixed(1)}s)`);
      else {
        falhas.push(nome);
        console.log(`${saida ? saida + "\n" : ""}[${feitos}] FAIL ${nome} (${(msg.ms / 1000).toFixed(1)}s)\n${msg.erro}`);
      }
      proximo();
    });
    filho.on("exit", (code) => {
      if (code !== 0) {
        // Processo que caiu (ex.: Chromium que não abriu) nunca conta como sucesso.
        falhas.push(atual ? atual.split(":")[0] : "(processo de teste)");
        console.log(`FAIL ${atual ? atual.split(":")[0] : "processo de teste"}: processo encerrado (código ${code})`);
      }
      resolve();
    });
    filho.on("error", reject);
  })));
  // Módulos que nenhum processo chegou a rodar também são falha.
  for (const m of fila) falhas.push(`${m.split(":")[0]} (não executado)`);
  try { mkdirSync(path.dirname(arqTempos), { recursive: true }); writeFileSync(arqTempos, JSON.stringify(tempos, null, 1)); } catch {}
  const total = ((Date.now() - inicio) / 1000).toFixed(0);
  if (falhas.length) {
    console.log(`\n${falhas.length} módulo(s) falharam em ${total}s: ${falhas.join(" ")}`);
    process.exitCode = 1;
  } else console.log(`\nTodos os ${feitos} módulos passaram em ${total}s`);
}

async function worker() {
  const { chromium } = require("playwright");
  const { createDevServer } = await import("../scripts/serve.js");
  const server = createDevServer({ root: path.resolve(__dirname, "../dist"), auth: false });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
  });
  // Em paralelo, os Chromium disputam as CPUs e o cálculo da proposta (Web Worker da
  // página) pode passar dos 30 s padrão do Playwright. Só a espera padrão aumenta:
  // as asserções e os tempos explícitos de cada teste continuam os mesmos.
  const espera = Number(process.env.BROWSER_TIMEOUT_MS) || (Number(process.env.BROWSER_WORKERS_EFETIVOS) > 1 ? 90000 : 30000);
  const novoContexto = browser.newContext.bind(browser);
  browser.newContext = async (...args) => {
    const contexto = await novoContexto(...args);
    contexto.setDefaultTimeout(espera);
    return contexto;
  };
  const novaPagina = browser.newPage.bind(browser);
  browser.newPage = async (...args) => {
    const pagina = await novaPagina(...args);
    pagina.context().setDefaultTimeout(espera);
    return pagina;
  };
  const base = `http://127.0.0.1:${server.address().port}`;
  // A saída de cada módulo é guardada e impressa junta, sem misturar com os outros processos.
  let saida = [];
  const capturar = (...args) => saida.push(args.map((a) => (typeof a === "string" ? a : require("node:util").inspect(a))).join(" "));
  console.log = capturar;
  console.info = capturar;
  console.warn = capturar;
  process.on("message", async (msg) => {
    if (msg.fim) {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
      process.disconnect();
      return;
    }
    const [nome, sufixo = ""] = msg.modulo.split(":");
    const [arq, fatia] = nome.split("@");
    const parte = fatia ? fatia.split("/").map(Number) : undefined;
    const t = Date.now();
    saida = [];
    try {
      await require(`./${arq}.cjs`)({ browser, baseURL: base + sufixo, ...(parte ? { parte } : {}) });
      process.send({ modulo: msg.modulo, ok: true, ms: Date.now() - t, saida: saida.join("\n") });
    } catch (error) {
      process.send({ modulo: msg.modulo, ok: false, ms: Date.now() - t, saida: saida.join("\n"), erro: error?.stack || String(error) });
    }
  });
  process.send({ pronto: true });
}
