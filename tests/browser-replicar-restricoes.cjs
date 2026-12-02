const assert = require("node:assert/strict");
const { irParaEtapa } = require("./helpers/etapas.cjs");
module.exports = async function ({ browser, baseURL }) {
  const context = await browser.newContext({ timezoneId: "America/Sao_Paulo" });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://**/*", (route) => route.abort());
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.evaluate(() => {
      const key = "fintria-escala-dp-v2", s = JSON.parse(localStorage.getItem(key));
      s.colaboradores = [
        { id: 1, nome: "Pessoa Um", sexo: "feminino", cargo: "Caixa", horasSemana: 44,
          restricoes: { periodos: [{ tipo: "ferias", inicio: "2026-10-05", fim: "2026-10-09" }], diasIndisponiveis: [0], folgasObrigatorias: [3], horariosPermitidos: [{ dia: 6, entrada: "08:00", saida: "12:00" }] } },
        { id: 2, nome: "Pessoa Dois", sexo: "masculino", cargo: "Caixa", horasSemana: 44, restricoes: { periodos: [], diasIndisponiveis: [1], folgasObrigatorias: [], horariosPermitidos: [] } },
        { id: 3, nome: "Pessoa Três", sexo: "feminino", cargo: "Repositor", horasSemana: 44,
          restricoes: { periodos: [{ tipo: "afastamento", inicio: "2026-10-06", fim: "2026-10-20" }], diasIndisponiveis: [], folgasObrigatorias: [], horariosPermitidos: [] } },
        { id: 4, nome: "Pessoa Quatro", sexo: "masculino", cargo: "Repositor", horasSemana: 44 },
      ];
      s.proximoId = 5;
      s.escalaGerada = null;
      localStorage.setItem(key, JSON.stringify(s));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    const quadro = page.locator('[data-restricoes="1"]');
    await irParaEtapa(page, '[data-restricoes="1"] > summary');
    await quadro.locator("summary").click();
    assert.equal(await page.locator('[data-restricoes="4"] [data-restricoes-replicar]').count(), 0, "sem restrições, nada a replicar");
    await quadro.locator("[data-restricoes-replicar]").click();
    const dialog = page.locator("dialog[data-replicar-restricoes][open]");
    await dialog.waitFor();
    assert.equal(await dialog.locator("[data-replicar-parte]").count(), 4);
    assert.equal(await dialog.locator("[data-replicar-pessoa]").count(), 3, "só os outros colaboradores");
    // Sem destino: pede escolha.
    await dialog.locator("[data-replicar-aplicar]").click();
    assert.match(await dialog.locator("[data-replicar-erro]").textContent(), /ao menos um colaborador/);
    await dialog.locator('[data-sel-acao="todos"]').click();
    await dialog.locator('[data-replicar-parte="horariosPermitidos"]').uncheck();
    await dialog.locator("[data-replicar-aplicar]").click();
    await dialog.waitFor({ state: "detached" });
    const s = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).colaboradores);
    const r = (id) => s.find((c) => c.id === id).restricoes || {};
    // Acrescentar: soma sem repetir e preserva o que a pessoa já tinha.
    assert.deepEqual(r(2).diasIndisponiveis, [0, 1]);
    assert.deepEqual(r(2).folgasObrigatorias, [3]);
    assert.equal(r(2).periodos.length, 1);
    assert.deepEqual(r(2).horariosPermitidos, [], "parte desmarcada não é copiada");
    assert.deepEqual(r(4).diasIndisponiveis, [0]);
    // Férias sobre afastamento: a pessoa não é alterada e o motivo aparece.
    assert.equal(r(3).periodos.length, 1);
    assert.equal(r(3).periodos[0].tipo, "afastamento");
    const msg = await page.locator('[data-restricoes="1"] [data-restricoes-mensagem]').textContent();
    assert.match(msg, /replicadas para 2 colaborador/);
    assert.match(msg, /Pessoa Três: não alterado/);
    // Substituir: troca só as partes escolhidas.
    await page.locator('[data-restricoes="1"] [data-restricoes-replicar]').click();
    await dialog.waitFor();
    for (const p of ["periodos", "folgasObrigatorias", "horariosPermitidos"]) await dialog.locator(`[data-replicar-parte="${p}"]`).uncheck();
    await dialog.locator('[name="replicar-modo"][value="substituir"]').check();
    await dialog.locator('[data-replicar-pessoa="2"]').check();
    await dialog.locator("[data-replicar-aplicar]").click();
    await dialog.waitFor({ state: "detached" });
    const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).colaboradores);
    const r2 = s2.find((c) => c.id === 2).restricoes;
    assert.deepEqual(r2.diasIndisponiveis, [0]);
    assert.deepEqual(r2.folgasObrigatorias, [3], "partes não escolhidas ficam");
    assert.deepEqual(errors, []);
    console.log("OK: replicar restrições individuais — partes, acrescentar/substituir, seleção em massa, recusa de conflito e resumo");
  } finally {
    await context.close();
  }
};
