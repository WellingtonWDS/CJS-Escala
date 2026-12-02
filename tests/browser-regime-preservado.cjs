const assert = require("node:assert/strict");
const { clicarCalculo } = require("./helpers/calculo.cjs");
module.exports = async function ({ browser, baseURL }) {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const estado = criarCenariosSegmentos()[2].drafts[0].state;
  const context = await browser.newContext({ timezoneId: "America/Sao_Paulo" });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://**/*", (route) => route.abort());
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.evaluate((s) => localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(s)), estado);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-gerar"]').click();
    await clicarCalculo(page, "#btn-converter");
    const aviso = page.locator("[data-regimes-preservados]");
    await aviso.waitFor();
    const texto = await aviso.innerText();
    const ciclos = estado.colaboradores.filter((c) => c.quadroDominio?.tipo === "ciclo").length;
    assert.match(texto, new RegExp(`Fora do 6×1 — regime atual mantido \\(${ciclos} pessoas\\)`));
    assert.match(texto, /Regime em ciclo, ex\.: 12×36/);
    assert.match(texto, /e mais \d+/);
    // Plantões mantidos na proposta; o administrativo foi convertido (duas folgas na semana).
    const r = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado
      .map((x) => ({ ciclo: x.colaborador.quadroDominio?.tipo === "ciclo", folgas: x.dias.filter((d) => d.data >= "2027-01-11" && d.data <= "2027-01-17" && !["T", "FE"].includes(d.status)).length })));
    assert.ok(r.filter((x) => !x.ciclo).every((x) => x.folgas >= 2), "administrativo convertido para 5×2");
    assert.deepEqual(errors, []);
    console.log("OK: regime fora do 6×1 mantido na proposta, com aviso agrupado, e restante da equipe convertido");
  } finally {
    await context.close();
  }
};
