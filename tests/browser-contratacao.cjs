const assert = require("node:assert/strict");
const { clicarCalculo } = require("./helpers/calculo.cjs");
module.exports = async ({ browser, baseURL }) => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.evaluate((s) => localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(s)), criarCenariosSegmentos()[0].drafts[2].state);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-gerar"]').click();
    await clicarCalculo(page, "#btn-converter");
    const sugestao = page.locator("[data-conv-sugestao-contratacao]");
    assert.match(await sugestao.innerText(), /Contratação sugerida: 1 Atendente \(21h\), 1 Caixa \(21h\)/);
    // Resumo das horas descobertas por função, com a sugestão de carga e horário.
    const resumo = page.locator("[data-conv-descoberto]");
    assert.equal(await page.locator("[data-conv-simular-contratacao]").evaluate((d) => d.open), true);
    assert.match(await resumo.innerText(), /Atendente[\s\S]*1 pessoa de 21h\/semana \(Seg a Sex 1\d:\d\d–1\d:\d\d; Sáb 08:00–14:00\)/);
    await clicarCalculo(page, "[data-conv-contratar]");
    await page.locator("[data-conv-contratados]").waitFor();
    assert.match(await page.locator("[data-conv-contratados]").innerText(), /A contratar 1 — Atendente \(21h\)[\s\S]*A contratar 2 — Caixa \(21h\)/);
    assert.match(await page.locator("#resultado-proposta").innerText(), /A contratar 1 — Atendente/);
    let salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 2);
    assert.equal(salvo.escalaGerada.resultado.length, 2, "escala atual sem as contratações");
    // Remover uma pessoa mantém as demais.
    assert.equal(await page.locator("[data-conv-sem-contratacao]").innerText(), "Remover todas");
    await clicarCalculo(page, '[data-conv-remover-contratado="0"]');
    await page.locator('[data-conv-contratado="0"]').waitFor();
    assert.equal(await page.locator("[data-conv-contratado]").count(), 1);
    assert.match(await page.locator("[data-conv-contratados]").innerText(), /A contratar 1 — Caixa \(21h\)/);
    assert.equal(await page.locator("[data-conv-sem-contratacao]").count(), 0, "\"Remover todas\" só com mais de uma");
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.deepEqual(salvo.destinoConversao.contratacoes.map((x) => x.funcao), ["Caixa"]);
    await clicarCalculo(page, '[data-conv-remover-contratado="0"]');
    await page.locator("[data-conv-sugestao-contratacao]").waitFor();
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 0);
    // Simulação manual, sempre disponível no resumo da proposta.
    const simular = page.locator("[data-conv-simular-contratacao]");
    if (!(await simular.evaluate((d) => d.open))) await simular.locator("summary").click();
    await simular.locator("[data-conv-simular-funcao]").selectOption("Caixa");
    await simular.locator("[data-conv-simular-horas]").fill("30");
    await clicarCalculo(page, "[data-conv-simular-incluir]");
    await page.locator("[data-conv-contratados]").waitFor();
    assert.match(await page.locator("[data-conv-contratados]").innerText(), /A contratar 1 — Caixa \(30h\)/);
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.deepEqual(salvo.destinoConversao.contratacoes, [{ funcao: "Caixa", horasSemana: 30 }]);
    // "Incluir sugestão" de uma função leva a carga e os horários sugeridos.
    await clicarCalculo(page, '[data-conv-remover-contratado="0"]');
    await page.locator("[data-conv-sugestao-contratacao]").waitFor();
    await clicarCalculo(page, '[data-conv-descoberto] [data-conv-simular-sugestao="0"]');
    await page.locator("[data-conv-contratados]").waitFor();
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 1);
    assert.equal(salvo.destinoConversao.contratacoes[0].horasSemana, 21);
    assert.ok(salvo.destinoConversao.contratacoes[0].horarios.some((h) => h.dia === 6 && h.entrada === "08:00"));
    // Folguista (coringa): cobre as folgas das funções marcadas.
    await clicarCalculo(page, '[data-conv-remover-contratado="0"]');
    await page.locator("[data-conv-sugestao-contratacao]").waitFor();
    const folg = page.locator("[data-conv-simular-contratacao] [data-conv-folguista]");
    if (!(await page.locator("[data-conv-simular-contratacao]").evaluate((d) => d.open))) await page.locator("[data-conv-simular-contratacao] summary").click();
    const marcas = folg.locator("[data-conv-folguista-funcao]");
    assert.ok((await marcas.count()) >= 2);
    for (let i = 0; i < (await marcas.count()); i++) await marcas.nth(i).uncheck();
    await folg.locator("[data-conv-folguista-incluir]").click();
    assert.match(await folg.locator("[data-conv-folguista-erro]").innerText(), /Marque ao menos uma função/);
    await folg.locator('[data-conv-folguista-funcao][value="Caixa"]').check();
    await folg.locator('[data-conv-folguista-funcao][value="Atendente"]').check();
    await clicarCalculo(page, "[data-conv-folguista-incluir]");
    await page.locator("[data-conv-contratados]").waitFor();
    assert.match(await page.locator("[data-conv-contratados]").innerText(), /A contratar 1 — Folguista \(intermitente, cobre (Atendente e Caixa|Caixa e Atendente); \d+h(\d\d)? convocadas em \d+ dias no mês\)/);
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 1);
    assert.equal(salvo.destinoConversao.contratacoes[0].folguista, true);
    assert.equal(salvo.destinoConversao.contratacoes[0].horasSemana, undefined);
    const folguista = salvo.conversao.proposta.config.escalaGerada.resultado.find((r) => r.colaborador.folguista);
    assert.ok(folguista.dias.filter((d) => d.status === "T").every((d) => ["Caixa", "Atendente"].includes(d.funcaoAlocada)));
    assert.ok(folguista.dias.some((d) => d.naoConvocado));
    assert.match(await page.locator("[data-conv-folguista]").textContent(), /intermitente/);
    assert.deepEqual(errors, []);
    console.log("OK: contratação sugerida incluída na proposta com horário na grade e removida em seguida; simulação manual e sugestão por função (horas descobertas, carga e horário); folguista que cobre as folgas das funções marcadas");
  } finally {
    await ctx.close();
  }
};
