const assert = require("node:assert/strict");
const { clicarCalculo } = require("./helpers/calculo.cjs");
module.exports = async ({ browser, baseURL }) => {
  const { criarEstadoDemo } = await import("../database/demo/state.mjs");
  const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    const s = criarEstadoDemo();
    s.destinoConversao = { periodo: "2028-02", fase: "definitivo40", folgas: "fim_semana" };
    await page.evaluate((st) => localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(st)), s);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-gerar"]').click();
    await clicarCalculo(page, "#btn-converter");
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado);
    const r = (await saved())[0];
    const di = r.dias.findIndex((d) => d.data === "2028-02-07"); // segunda
    await page.locator(`#resultado-proposta [data-ri="0"][data-di="${di}"]`).click();
    const prompt = page.locator('dialog[data-app-dialog="prompt"][open]');
    await prompt.waitFor();
    await prompt.locator("select").selectOption("T");
    await prompt.locator("[data-dialog-accept]").click();
    const form = page.locator('dialog[data-app-dialog="form"][open]');
    await form.waitFor();
    for (const [k, v] of Object.entries({ entrada: "09:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" }))
      await form.locator(`[data-dialog-time="${k}"]`).fill(v);
    await form.locator("[data-dialog-accept]").click();
    const rep = page.locator('dialog[data-app-dialog="replicar"][open]');
    await rep.waitFor();
    // Dias com o mesmo horário anterior já vêm marcados; sábado e domingo são folga e não aparecem.
    for (const w of [2, 3, 4, 5]) assert.equal(await rep.locator(`[data-replicar-dia="${w}"]`).isChecked(), true, String(w));
    assert.equal(await rep.locator('[data-replicar-dia="6"], [data-replicar-dia="0"]').count(), 0);
    // Todos os dias tinham o mesmo horário: o padrão é "todos os dias de trabalho do mês".
    assert.equal(await rep.locator('[name="replicar-escopo"][value="todos"]').isChecked(), true);
    assert.equal(await rep.locator('[data-replicar-dia="5"]').isDisabled(), true);
    await rep.locator('[name="replicar-escopo"][value="mes"]').check();
    await rep.locator('[data-replicar-dia="5"]').uncheck();
    await rep.locator("[data-replicar-sim]").click();
    await rep.waitFor({ state: "detached" });
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado[0].dias.find((d) => d.data === "2028-02-22").entradaMin === 540);
    const dias = (await saved())[0].dias.filter((d) => d.data.startsWith("2028-02") && d.status === "T");
    for (const d of dias) {
      const esperado = d.weekday === 5 ? 480 : 540; // sexta desmarcada mantém 08:00
      assert.equal(d.entradaMin, esperado, d.data);
    }
    // Revezamento quinzenal: semanas com folgas em dias diferentes e sábado reduzido (08:00–12:00).
    await page.locator("#conversao-periodo").fill("2027-02");
    await page.locator("#conversao-periodo").dispatchEvent("change");
    await page.locator("#conversao-fase").selectOption("automatico");
    await page.locator("#conversao-folgas").selectOption("quinzenal");
    await clicarCalculo(page, "#btn-converter");
    const q = (await saved())[0];
    const terca = q.dias.findIndex((d) => d.data.startsWith("2027-02") && d.weekday === 2 && d.status === "T");
    await page.locator(`#resultado-proposta [data-ri="0"][data-di="${terca}"]`).click();
    await prompt.waitFor();
    await prompt.locator("select").selectOption("T");
    await prompt.locator("[data-dialog-accept]").click();
    await form.waitFor();
    for (const [k, v] of Object.entries({ entrada: "08:00", intInicio: "12:30", intFim: "13:30", saida: "17:30" }))
      await form.locator(`[data-dialog-time="${k}"]`).fill(v);
    await form.locator("[data-dialog-accept]").click();
    await rep.waitFor();
    assert.match(await rep.locator("[data-replicar-reduzidos]").innerText(), /Sábado: 08:00–12:00 \(sem intervalo\)/);
    assert.equal(await rep.locator('[data-replicar-dia="6"]').isChecked(), true, "o sábado reduzido é do mesmo padrão");
    await rep.locator('[name="replicar-escopo"][value="todos"]').check();
    await rep.locator("[data-replicar-sim]").click();
    const aviso = page.locator('dialog[data-app-dialog="alert"][open]');
    await aviso.waitFor();
    assert.match(await aviso.innerText(), /Encaixado no funcionamento reduzido/);
    await aviso.locator("[data-dialog-accept]").click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).conversao.proposta.config.escalaGerada.resultado[0].dias.find((d) => d.data === "2027-02-26").saidaMin === 1050);
    const depois = (await saved())[0].dias.filter((d) => d.data.startsWith("2027-02") && d.status === "T");
    assert(depois.some((d) => d.weekday === 6));
    for (const d of depois)
      assert.deepEqual([d.entradaMin, d.saidaMin], d.weekday === 6 ? [480, 720] : [480, 1050], d.data);
    assert.deepEqual(errors, []);
    console.log("OK: replicar horário editado para os dias escolhidos em todas as semanas do mês, sem mexer nos demais; todos os dias de trabalho com semanas diferentes e sábado reduzido encaixado");
  } finally {
    await ctx.close();
  }
};
