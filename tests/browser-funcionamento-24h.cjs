const assert = require("node:assert/strict");
module.exports = async function ({ browser, baseURL }) {
  const context = await browser.newContext({ timezoneId: "America/Sao_Paulo" });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://**/*", (route) => route.abort());
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    assert.equal(await page.locator("#tg-24h").isChecked(), false);
    assert.equal(await page.locator("#aviso-24h").isHidden(), true);
    // 00:00 em todos os campos: aviso orienta a usar a opção de 24 horas.
    for (const id of ["#j-entrada", "#j-int-ini", "#j-int-fim", "#j-saida"]) {
      await page.locator(id).fill("00:00");
      await page.locator(id).dispatchEvent("change");
    }
    assert.match(await page.locator("[data-aviso-jornada-zero]").textContent(), /não representa 24 horas/);
    // Liga 24 horas: explicação, resumo com o turno padrão e estado salvo.
    await page.locator("#tg-24h").check();
    assert.equal(await page.locator("#aviso-24h").isVisible(), true);
    assert.match(await page.locator("[data-aviso-jornada-zero]").textContent(), /Informe o turno padrão/);
    for (const [id, v] of [["#j-entrada", "07:00"], ["#j-int-ini", "12:00"], ["#j-int-fim", "13:00"], ["#j-saida", "19:00"]]) {
      await page.locator(id).fill(v);
      await page.locator(id).dispatchEvent("change");
    }
    assert.equal(await page.locator("[data-aviso-jornada-zero]").count(), 0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).funcionamento24h), true);
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-folgas"]').click();
    const resumo = await page.locator("#resumo-grid").innerText();
    assert.match(resumo, /24 horas/);
    assert.match(resumo, /FUNCIONAMENTO DA EMPRESA/);
    assert.match(resumo, /ENTRADA DO TURNO PADRÃO/);
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    assert.equal(await page.locator("#tg-24h").isChecked(), true);
    assert.deepEqual(errors, []);
    console.log("OK: funcionamento 24 horas — opção na Jornada, explicação, aviso para 00:00 a 00:00, turno padrão e persistência");
  } finally {
    await context.close();
  }
};
