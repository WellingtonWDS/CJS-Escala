const { clicarCalculo } = require("./helpers/calculo.cjs");
const {
  respondToDialogs,
  waitForDialogs,
  stopDialogResponses,
} = require("./helpers/dialogs.cjs");
const { irParaEtapa } = require("./helpers/etapas.cjs");
const assert = require("node:assert/strict");
module.exports = async function testarCobertura({ browser, baseURL }) {
  const context = await browser.newContext({ timezoneId: "America/Sao_Paulo" });
  try {
    const page = await context.newPage();
    await page.clock.install({ time: new Date("2026-10-19T12:00:00Z") });
    await page.route("https://**/*", (r) =>
      r.request().url().includes("cdn.tailwindcss.com")
        ? r.fulfill({
            contentType: "application/javascript",
            body: "window.tailwind={};",
          })
        : r.abort(),
    );
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(baseURL);
    await page.waitForFunction(
      () => document.getElementById("cfg-diaInicio").options.length === 31,
    );
    const saved = () =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem("fintria-escala-dp-v2")),
      );
    await irParaEtapa(page, "#cfg-diaInicio");
    await page.locator("#cfg-diaInicio").selectOption("31");
    await irParaEtapa(page, '[data-tipo="custom"]');
    await page.locator('[data-tipo="custom"]').click();
    await waitForDialogs(page);
    for (const day of [1, 2, 3, 4, 5]) {
      await irParaEtapa(page, `#weekday-picker [data-day="${day}"]`);
      await page.locator(`#weekday-picker [data-day="${day}"]`).click();
      await waitForDialogs(page);
    }
    await irParaEtapa(page, "#cadastro-manual-colaboradores > summary");
    await page.locator("#cadastro-manual-colaboradores > summary").click();
    await waitForDialogs(page);
    for (const [i, funcao] of [
      [0, "Atendente"],
      [1, "Supervisor"],
    ]) {
      const input = page.locator('[data-field="cargo"]').nth(i);
      await input.fill(funcao);
      await input.dispatchEvent("change");
      const horas = page.locator('[data-field="horasSemana"]').nth(i);
      await horas.fill("8");
      await horas.dispatchEvent("change");
    }
    async function cadastrar(funcao, minimo, inicio = "09:00", fim = "18:00") {
      await irParaEtapa(page, "#cobertura-funcao");
      await page.locator("#cobertura-funcao").selectOption(funcao);
      await irParaEtapa(page, "#cobertura-minimo");
      await page.locator("#cobertura-minimo").fill(String(minimo));
      await irParaEtapa(page, "#cobertura-inicio");
      await page.locator("#cobertura-inicio").fill(inicio);
      await irParaEtapa(page, "#cobertura-fim");
      await page.locator("#cobertura-fim").fill(fim);
      for (const btn of await page.locator("#cobertura-dias button").all()) {
        const selecionado = (await btn.getAttribute("aria-pressed")) === "true";
        const desejado = (await btn.getAttribute("data-cobertura-dia")) === "6";
        if (selecionado !== desejado) await btn.click();
        await waitForDialogs(page);
      }
      await irParaEtapa(page, "#cobertura-salvar");
      await page.locator("#cobertura-salvar").click();
      await waitForDialogs(page);
    }
    await irParaEtapa(page, "#cobertura-conteudo");
    assert.equal(await page.locator("#cobertura-conteudo").isVisible(), false);
    await irParaEtapa(page, "#tg-cobertura");
    await page.locator("#tg-cobertura").check();
    assert.equal(
      await page.locator("#cobertura-funcao").evaluate((el) => el.tagName),
      "SELECT",
    );
    assert.deepEqual(
      await page
        .locator("#cobertura-funcao option")
        .evaluateAll((els) => els.map((e) => e.value)),
      ["", "Atendente", "Supervisor"],
    );
    await cadastrar("Atendente", 2);
    assert.equal((await saved()).demandasCobertura.length, 1);
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    await waitForDialogs(page);
    let r = (await saved()).escalaGerada.coberturaOperacional;
    assert.ok(
      r.lacunas.some(
        (f) =>
          f.inicioMin === 720 &&
          f.fimMin === 780 &&
          f.presentes === 0 &&
          f.faltantes === 2,
      ),
    );
    await irParaEtapa(page, '[data-cobertura-editar="1"]');
    await page.locator('[data-cobertura-editar="1"]').click();
    await waitForDialogs(page);
    await irParaEtapa(page, "#cobertura-minimo");
    await page.locator("#cobertura-minimo").fill("1");
    await irParaEtapa(page, "#cobertura-salvar");
    await page.locator("#cobertura-salvar").click();
    await waitForDialogs(page);
    assert.equal((await saved()).escalaGerada, null);
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    await waitForDialogs(page);
    r = (await saved()).escalaGerada.coberturaOperacional;
    assert.deepEqual(
      r.lacunas.map((f) => [f.inicioMin, f.fimMin, f.faltantes]),
      [
        [720, 780, 1],
        [1020, 1080, 1],
      ],
    );
    assert.equal(await page.locator("[data-cobertura-lacuna]").count(), 2);
    await cadastrar("Supervisor", 1, "09:00", "12:00");
    await page.reload();
    await page.waitForFunction(
      () => document.documentElement.dataset.ready === "true",
    );
    assert.equal((await saved()).demandasCobertura.length, 2);
    assert.deepEqual(
      await page
        .locator('#cobertura-dias button[aria-pressed="true"]')
        .evaluateAll((inputs) =>
          inputs.map((input) => input.dataset.coberturaDia),
        ),
      ["6"],
    );
    assert.equal(await page.locator("[data-cobertura-editar]").count(), 2);
    // Lista em ordem alfabética da função, não na ordem de inclusão.
    await page.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("fintria-escala-dp-v2"));
      st.demandasCobertura = [...st.demandasCobertura].reverse();
      st.demandasCobertura.unshift({ ...st.demandasCobertura[0], id: 99, funcao: "Zelador" });
      localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(st));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    assert.deepEqual(await page.locator("#cobertura-lista b").allTextContents(), ["Atendente", "Supervisor", "Zelador"]);
    await page.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("fintria-escala-dp-v2"));
      st.demandasCobertura = st.demandasCobertura.filter((d) => d.id !== 99);
      localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(st));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    await waitForDialogs(page);
    assert.ok(
      (await saved()).escalaGerada.coberturaOperacional.lacunas.every(
        (f) => f.funcao === "Atendente",
      ),
    );
    console.log(
      "OK: cadastro/edição/persistência e lacunas por função, incluindo almoço e saída",
    );
    const di = (await saved()).escalaGerada.resultado[0].dias.findIndex(
      (d) => d.data === "2026-10-31",
    );
    await respondToDialogs(page, (d) => d.accept("F"));
    await irParaEtapa(page, `[data-ri="0"][data-di="${di}"]`);
    await page.locator(`[data-ri="0"][data-di="${di}"]`).click();
    await waitForDialogs(page);
    r = (await saved()).escalaGerada.coberturaOperacional;
    assert.deepEqual(
      r.lacunas.map((f) => [f.inicioMin, f.fimMin, f.faltantes]),
      [[540, 1080, 1]],
    );
    await irParaEtapa(page, "#relatorio-cobertura");
    assert.match(
      await page.locator("#relatorio-cobertura").innerText(),
      /09:00–18:00/,
    );
    console.log(
      "OK: alteração de folga recalcula o relatório de cobertura imediatamente",
    );
    await irParaEtapa(page, "#cobertura-funcao");
    await page.locator("#cobertura-funcao").selectOption("Atendente");
    for (const cb of await page
      .locator('#cobertura-dias button[aria-pressed="true"]')
      .all())
      await cb.click();
    await waitForDialogs(page);
    await irParaEtapa(page, "#cobertura-salvar");
    await page.locator("#cobertura-salvar").click();
    await waitForDialogs(page);
    await irParaEtapa(page, "#cobertura-mensagem");
    assert.match(
      await page.locator("#cobertura-mensagem").innerText(),
      /Selecione/,
    );
    assert.equal((await saved()).demandasCobertura.length, 2);
    await irParaEtapa(page, "#tg-cobertura");
    await page.locator("#tg-cobertura").uncheck();
    assert.equal((await saved()).demandasCobertura.length, 2);
    await irParaEtapa(page, "#cobertura-conteudo");
    assert.equal(await page.locator("#cobertura-conteudo").isVisible(), false);
    assert.equal(await page.locator("#relatorio-cobertura").count(), 0);
    await page.reload();
    await page.waitForFunction(
      () => document.documentElement.dataset.ready === "true",
    );
    assert.equal(await page.locator("#tg-cobertura").isChecked(), false);
    await irParaEtapa(page, "#tg-cobertura");
    await page.locator("#tg-cobertura").check();
    await irParaEtapa(page, "#cobertura-conteudo");
    assert.equal(await page.locator("#cobertura-conteudo").isVisible(), true);
    for (const id of [1, 2]) {
      await irParaEtapa(page, `[data-cobertura-remover="${id}"]`);
      await page.locator(`[data-cobertura-remover="${id}"]`).click();
      await waitForDialogs(page);
    }
    assert.equal((await saved()).demandasCobertura.length, 0);
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    await waitForDialogs(page);
    await irParaEtapa(page, "#relatorio-cobertura");
    assert.match(
      await page.locator("#relatorio-cobertura").innerText(),
      /ainda não avaliada/,
    );
    await irParaEtapa(page, "#cadastro-manual-colaboradores > summary");
    await page.locator("#cadastro-manual-colaboradores > summary").click();
    await waitForDialogs(page);
    const cargo = page.locator('[data-field="cargo"]').first();
    await cargo.fill("Caixa");
    await cargo.dispatchEvent("change");
    assert.deepEqual(
      await page
        .locator("#cobertura-funcao option")
        .evaluateAll((els) => els.map((e) => e.value)),
      ["", "Caixa", "Supervisor"],
    );
    for (const input of await page.locator('[data-field="cargo"]').all()) {
      await input.fill("");
      await input.dispatchEvent("change");
    }
    assert.equal(await page.locator("#cobertura-funcao").isDisabled(), true);
    assert.equal(await page.locator("#cobertura-salvar").isDisabled(), true);
    await irParaEtapa(page, "#cobertura-funcoes-aviso");
    assert.match(
      await page.locator("#cobertura-funcoes-aviso").innerText(),
      /Cargo/,
    );
    assert.deepEqual(errors, []);
    console.log(
      "OK: validação de dias, remoção de demandas e estado sem cobertura configurada",
    );
  } finally {
    await context.close();
  }
};
