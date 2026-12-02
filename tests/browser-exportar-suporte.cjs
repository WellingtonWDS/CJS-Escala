const assert = require("node:assert/strict");
module.exports = async function ({ browser, baseURL }) {
  const context = await browser.newContext({ timezoneId: "America/Sao_Paulo", acceptDownloads: true });
  try {
    const page = await context.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("https://**/*", (route) => route.abort());
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    // Sem login de Admin, o botão não aparece.
    assert.equal(await page.locator("#btn-exportar-suporte").isHidden(), true);
    await page.evaluate(async () => {
      const { initExportarSuporte } = await import("/assets/js/ui/exportar-suporte.js");
      initExportarSuporte({ document, window, app: { state: JSON.parse(localStorage.getItem("fintria-escala-dp-v2")) }, session: { user: { id: "x", role: "manager" } } });
    });
    assert.equal(await page.locator("#btn-exportar-suporte").isHidden(), true, "gerente não vê");
    await page.evaluate(async () => {
      const { initExportarSuporte } = await import("/assets/js/ui/exportar-suporte.js");
      const s = JSON.parse(localStorage.getItem("fintria-escala-dp-v2"));
      s.colaboradores = [{ id: 1, nome: "Joana Pereira", sexo: "feminino", cargo: "Caixa", horasSemana: 44 }];
      initExportarSuporte({ document, window, app: { state: s }, session: { user: { id: "x", role: "admin" } } });
    });
    await page.locator("#btn-exportar-suporte").click();
    const dialog = page.locator("dialog[data-exportar-suporte][open]");
    await dialog.waitFor();
    assert.equal(await dialog.locator("[data-exp-anonimizar]").isChecked(), true);
    await dialog.locator("[data-exp-anonimizar]").uncheck();
    assert.match(await dialog.locator("[data-exp-aviso]").textContent(), /dados pessoais reais/);
    await dialog.locator("[data-exp-anonimizar]").check();
    const [download] = await Promise.all([page.waitForEvent("download"), dialog.locator("[data-exp-baixar]").click()]);
    assert.match(download.suggestedFilename(), /^reescala-suporte-anonimizado-\d{4}-\d{2}-\d{2}\.json$/);
    const conteudo = JSON.parse(require("node:fs").readFileSync(await download.path(), "utf8"));
    assert.equal(conteudo.formato, "reescala-preenchimento");
    assert.equal(conteudo.estado.colaboradores[0].nome, "Colaborador 01");
    assert.ok(!JSON.stringify(conteudo).includes("Joana"));
    assert.deepEqual(errors, []);
    console.log("OK: exportar para o suporte — só Admin, opções, anonimização e download do JSON");
  } finally {
    await context.close();
  }
};
