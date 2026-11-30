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
    assert.match(await sugestao.innerText(), /Contratação sugerida: 1 Atendente \(21h45\), 1 Caixa \(21h45\)/);
    // Resumo das horas descobertas por função, com a sugestão de carga e horário.
    const resumo = page.locator("[data-conv-descoberto]");
    assert.equal(await page.locator("[data-conv-simular-contratacao]").evaluate((d) => d.open), true);
    assert.match(await resumo.innerText(), /Atendente[\s\S]*1 pessoa de 21h45\/semana \(Seg a Sex 1\d:\d\d–1\d:\d\d; Sáb 08:00–14:00\)/);
    await clicarCalculo(page, "[data-conv-contratar]");
    await page.locator("[data-conv-contratados]").waitFor();
    assert.match(await page.locator("[data-conv-contratados]").innerText(), /A contratar 1 — Atendente \(21h45\), A contratar 2 — Caixa \(21h45\)/);
    assert.match(await page.locator("#resultado-proposta").innerText(), /A contratar 1 — Atendente/);
    let salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 2);
    assert.equal(salvo.escalaGerada.resultado.length, 2, "escala atual sem as contratações");
    await clicarCalculo(page, "[data-conv-sem-contratacao]");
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
    await clicarCalculo(page, "[data-conv-sem-contratacao]");
    await page.locator("[data-conv-sugestao-contratacao]").waitFor();
    await clicarCalculo(page, '[data-conv-descoberto] [data-conv-simular-sugestao="0"]');
    await page.locator("[data-conv-contratados]").waitFor();
    salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.destinoConversao.contratacoes.length, 1);
    assert.equal(salvo.destinoConversao.contratacoes[0].horasSemana, 21.75);
    assert.ok(salvo.destinoConversao.contratacoes[0].horarios.some((h) => h.dia === 6 && h.entrada === "08:00"));
    assert.deepEqual(errors, []);
    console.log("OK: contratação sugerida incluída na proposta com horário na grade e removida em seguida; simulação manual e sugestão por função (horas descobertas, carga e horário)");
  } finally {
    await ctx.close();
  }
};
