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
    // Importar preenchimento: só Admin; resumo, confirmação e troca do preenchimento salvo.
    assert.equal(await page.locator("#btn-importar-preenchimento").isHidden(), true);
    await page.evaluate(async () => {
      const { initImportarPreenchimento } = await import("/assets/js/ui/exportar-suporte.js");
      const app = { state: JSON.parse(localStorage.getItem("fintria-escala-dp-v2")), storage: { saveState: () => { localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(app.state)); return true; } }, init: () => { window.__importou = app.state.colaboradores.map((c) => c.nome); } };
      initImportarPreenchimento({ document, window, app, session: { user: { id: "x", role: "admin" } }, avisar: (m) => { window.__aviso = m; } });
    });
    assert.equal(await page.locator("#btn-importar-preenchimento").isHidden(), false);
    const entrada = page.locator("#arquivo-importar-preenchimento");
    await entrada.setInputFiles({ name: "ruim.json", mimeType: "application/json", buffer: Buffer.from("{x") });
    await page.waitForFunction(() => window.__aviso);
    assert.match(await page.evaluate(() => window.__aviso), /JSON válido/);
    conteudo.estado.colaboradores[0].nome = "Pessoa Importada";
    conteudo.estado.empresaDominio = { nome: "Empresa Importada" };
    const arquivo = { name: "cenario.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(conteudo)) };
    await entrada.setInputFiles(arquivo);
    const imp = page.locator("dialog[data-importar-preenchimento][open]");
    await imp.waitFor();
    assert.match(await imp.textContent(), /Empresa Importada/);
    await imp.locator("[data-imp-cancelar]").click();
    await imp.waitFor({ state: "detached" });
    assert.equal(await page.evaluate(() => window.__importou), undefined, "cancelar não importa");
    await entrada.setInputFiles(arquivo);
    await imp.waitFor();
    await imp.locator("[data-imp-confirmar]").click();
    await page.waitForFunction(() => window.__importou);
    assert.deepEqual(await page.evaluate(() => window.__importou), ["Pessoa Importada"]);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).empresaDominio.nome), "Empresa Importada");
    assert.deepEqual(errors, []);
    console.log("OK: importar preenchimento — só Admin, erro legível, resumo, cancelar e substituir");
  } finally {
    await context.close();
  }
};
