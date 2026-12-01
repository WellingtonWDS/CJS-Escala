const assert = require("node:assert/strict");
module.exports = async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    // Atividades fora do horário: desligado não mostra a lista; ligado, por colaborador.
    assert.equal(await page.locator("#atividades-fora-lista").isVisible(), false);
    await page.locator("#tg-atividades-fora").check();
    const linhas = page.locator("[data-margem-linha]");
    assert(await linhas.count() >= 2);
    const primeiro = linhas.first();
    for (const [campo, valor, esperado] of [["margemAntes", "33", 35], ["margemDepois", "999", 240]]) {
      const input = primeiro.locator(`[data-margem-campo="${campo}"]`);
      await input.fill(valor);
      await input.dispatchEvent("change");
      assert.equal(await input.inputValue(), String(esperado));
    }
    const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    assert.equal(salvo.atividadesForaHorario, true);
    assert.equal(salvo.colaboradores[0].margemAntes, 35);
    assert.equal(salvo.colaboradores[0].margemDepois, 240);
    assert.equal(Number(salvo.colaboradores[1].margemDepois) || 0, 0);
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
    // Condições do ACT/CCT: domingo igual para homens e mulheres e intervalo reduzido.
    await page.locator("#act-domingo-igual").check();
    await page.locator("#act-domingo-semanas").fill("9");
    await page.locator("#act-domingo-semanas").dispatchEvent("change");
    assert.equal(await page.locator("#act-domingo-semanas").inputValue(), "5");
    await page.locator("#act-intervalo-reduzido").check();
    await page.locator("#act-intervalo-min").fill("10");
    await page.locator("#act-intervalo-min").dispatchEvent("change");
    assert.equal(await page.locator("#act-intervalo-min").inputValue(), "30");
    const actSalvo = await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")).instrumentoColetivo);
    assert.equal(actSalvo.domingoIgual, true);
    assert.equal(actSalvo.domingoSemanas, 5);
    assert.equal(actSalvo.intervaloReduzido, true);
    assert.equal(actSalvo.intervaloReduzidoMin, 30);
    const guia = page.locator("[data-act-guia]");
    assert.match(await guia.innerText(), /Facultativo[\s\S]*Necessário[\s\S]*Mais de 8h24 por dia/);
    // Seleção em massa: dias permitidos para folga.
    await page.locator('[data-etapa-link="sec-folgas"]').click();
    const grupo = page.locator('[data-sel-alvo="#folga-dias-permitidos [aria-pressed]"]');
    await grupo.filter({ hasText: "Remover seleção" }).click();
    let folgas = (await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")))).folgaDiasPermitidos;
    assert(folgas.length <= 1, `remover seleção: ${folgas}`);
    await grupo.filter({ hasText: "Selecionar todos" }).click();
    folgas = (await page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")))).folgaDiasPermitidos;
    assert.equal(await page.locator('#folga-dias-permitidos [aria-pressed="false"]').count(), 0);
    assert(folgas.length >= 6, `selecionar todos: ${folgas}`);
    // Preenchimento antigo com margem geral: vira a margem de cada colaborador.
    await page.evaluate(() => {
      const st = JSON.parse(localStorage.getItem("fintria-escala-dp-v2"));
      delete st.atividadesForaHorario;
      st.margemAntesAbertura = 0; st.margemDepoisFechamento = 30;
      for (const c of st.colaboradores) { delete c.margemAntes; delete c.margemDepois; }
      localStorage.setItem("fintria-escala-dp-v2", JSON.stringify(st));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    await page.locator("[data-margem-linha]").first().waitFor();
    assert.equal(await page.locator("#tg-atividades-fora").isChecked(), true);
    const valores = await page.locator('[data-margem-campo="margemDepois"]').evaluateAll((els) => els.map((e) => e.value));
    assert(valores.length && valores.every((v) => v === "30"));
    await page.locator("#margem-funcionamento").screenshot({ path: process.env.SHOT_MARGEM || "/dev/null" }).catch(() => {});
    assert.deepEqual(errors, []);
    console.log("OK: atividades antes/depois do funcionamento por colaborador (com migração da margem geral), janelas do almoço na Jornada, acordo individual de compensação e guia de quando preencher o ACT/CCT");
  } finally {
    await ctx.close();
  }
};
