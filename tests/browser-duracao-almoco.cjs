const assert = require("node:assert/strict");
const { irParaEtapa } = require("./helpers/etapas.cjs");
const { clicarCalculo } = require("./helpers/calculo.cjs");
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
      s.colaboradores = [1, 2, 3].map((i) => ({ id: i, nome: `Pessoa ${i}`, sexo: "feminino", cargo: "Recepção", horasSemana: 44 }));
      s.proximoId = 4;
      s.jornada = { entrada: "06:30", intInicio: "", intFim: "", saida: "17:00" };
      s.horarioPorDia = true;
      s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:00", intInicio: "", intFim: "", saida: "11:00" } : { ...s.jornada }]));
      s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
      s.escalaGerada = null;
      s.destinoConversao = { periodo: "2027-02", fase: "automatico", folgas: "distribuir" };
      localStorage.setItem(key, JSON.stringify(s));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    await irParaEtapa(page, "#duracao-almoco");
    assert.equal(await page.locator("#duracao-almoco").inputValue(), "");
    // Abaixo de 1h sem intervalo reduzido no ACT/CCT: aviso.
    await page.locator("#duracao-almoco").selectOption("45");
    assert.match(await page.locator("#duracao-almoco-aviso").textContent(), /usa 1h/);
    await page.locator("#duracao-almoco").selectOption("120");
    assert.equal(await page.locator("#duracao-almoco-aviso").textContent(), "");
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).duracaoAlmoco), 120);
    // A escolha volta após recarregar.
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    assert.equal(await page.locator("#duracao-almoco").inputValue(), "120");
    // Intervalo diferente no sábado: 15 min (dia curto).
    const dias = page.locator("#duracao-almoco-dias-wrap");
    assert.equal(await dias.evaluate((d) => d.open), false);
    await dias.locator("summary").click();
    assert.equal(await page.locator("[data-duracao-almoco-dia]").count(), 6, "um por dia de funcionamento");
    await page.locator('[data-duracao-almoco-dia="6"]').selectOption("15");
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).duracaoAlmocoPorDia), { 6: 15 });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    assert.equal(await dias.evaluate((d) => d.open), true, "aberto quando há dia definido");
    assert.equal(await page.locator('[data-duracao-almoco-dia="6"]').inputValue(), "15");
    await page.locator('[data-etapa-link="sec-gerar"]').click();
    await clicarCalculo(page, "#btn-converter");
    const diasUteis = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado
      .flatMap((r) => r.dias).filter((d) => d.status === "T" && d.weekday >= 1 && d.weekday <= 5));
    assert.ok(diasUteis.length && diasUteis.every((d) => d.intervaloMin === 120 && d.saidaMin <= 1020), "almoço de 2h na proposta");
    const sabados = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado
      .flatMap((r) => r.dias).filter((d) => d.status === "T" && d.weekday === 6));
    assert.ok(sabados.every((d) => d.intervaloMin <= 15), "sábado sem o almoço de 2h");
    assert.deepEqual(errors, []);
    console.log("OK: duração do almoço da empresa — campo na Jornada, aviso abaixo de 1h, persistência, almoço de 2h na proposta e intervalo diferente no sábado");
  } finally {
    await context.close();
  }
};
