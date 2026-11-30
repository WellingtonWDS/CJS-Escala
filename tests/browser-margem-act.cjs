const assert = require("node:assert/strict");
module.exports = async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    for (const [id, valor, esperado] of [["#margem-antes", "33", 35], ["#margem-depois", "999", 240]]) {
      await page.locator(id).fill(valor);
      await page.locator(id).dispatchEvent("change");
      assert.equal(await page.locator(id).inputValue(), String(esperado));
    }
    const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.margemAntesAbertura, 35);
    assert.equal(salvo.margemDepoisFechamento, 240);
    // Janelas de início do almoço: aviso enquanto vazio, várias janelas, remoção.
    assert.match(await page.locator("#janelas-almoco-aviso").innerText(), /Preencha ao menos uma janela/);
    await page.locator("#janelas-almoco-adicionar").click();
    await page.locator("#janelas-almoco-adicionar").click();
    const segunda = page.locator('[data-janela-almoco="1"]');
    await segunda.locator('[data-janela-campo="inicio"]').fill("23:00");
    await segunda.locator('[data-janela-campo="inicio"]').dispatchEvent("change");
    await segunda.locator('[data-janela-campo="fim"]').fill("02:00");
    await segunda.locator('[data-janela-campo="fim"]').dispatchEvent("change");
    assert.match(await page.locator('[data-janela-almoco="1"]').innerText(), /passa da meia-noite/);
    assert.equal(await page.locator("#janelas-almoco-aviso").innerText(), "");
    let janelas = (await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")))).janelasAlmoco;
    assert.deepEqual(janelas, [{ inicio: "11:00", fim: "14:00" }, { inicio: "23:00", fim: "02:00" }]);
    await page.locator('[data-janela-remover="0"]').click();
    janelas = (await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")))).janelasAlmoco;
    assert.deepEqual(janelas, [{ inicio: "23:00", fim: "02:00" }]);
    await page.locator('[data-etapa-link="sec-tipo"]').click();
    assert.match(await page.locator("#instrumento-compensacao").locator("xpath=..").innerText(), /facultativo.*necessário/s);
    // Acordo individual: permissão para compensar e limite diário (8h a 10h).
    assert.equal(await page.locator("#acordo-individual").isVisible(), false);
    await page.locator("#instrumento-compensacao").selectOption("acordo_individual");
    assert.equal(await page.locator("#acordo-individual").isVisible(), true);
    assert.equal(await page.locator("#acordo-limite").isDisabled(), true);
    await page.locator("#acordo-compensacao").check();
    await page.locator("#acordo-limite").fill("11");
    await page.locator("#acordo-limite").dispatchEvent("change");
    assert.equal(await page.locator("#acordo-limite").inputValue(), "10");
    await page.locator("#acordo-limite").fill("9.5");
    await page.locator("#acordo-limite").dispatchEvent("change");
    const acordo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(acordo.instrumentoCompensacao, "acordo_individual");
    assert.deepEqual(acordo.acordoIndividual, { compensacao: true, limiteDiario: 9.5 });
    await page.locator("#instrumento-compensacao").selectOption("nenhuma");
    assert.equal(await page.locator("#acordo-individual").isVisible(), false);
    await page.locator("#instrumento-detalhes > summary").click();
    const guia = page.locator("[data-act-guia]");
    assert.match(await guia.innerText(), /Facultativo[\s\S]*Necessário[\s\S]*Mais de 8h24 por dia/);
    assert.deepEqual(errors, []);
    console.log("OK: margem antes/depois do funcionamento, janelas do almoço na Jornada, acordo individual de compensação e guia de quando preencher o ACT/CCT");
  } finally {
    await ctx.close();
  }
};
