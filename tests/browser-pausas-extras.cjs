const assert = require("node:assert/strict");
const { irParaEtapa } = require("./helpers/etapas.cjs");
const { clicarCalculo } = require("./helpers/calculo.cjs");
/* Pausas além do almoço (aba Jornada): cadastro, quem não tem, persistência e efeito na grade. */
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
      s.colaboradores = [1, 2, 3].map((i) => ({ id: i, nome: `Pessoa ${i}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44 }));
      s.proximoId = 4;
      s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "17:00" };
      s.escalaGerada = null;
      localStorage.setItem(key, JSON.stringify(s));
    });
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    const salvo = () => page.evaluate(() => JSON.parse(localStorage.getItem("fintria-escala-dp-v2")));
    const quem = page.locator("#pausas-extras-quem");
    assert.equal(await quem.isHidden(), true, "sem pausa, sem a lista de colaboradores");
    await irParaEtapa(page, "#pausas-extras-adicionar");
    await page.locator("#pausas-extras-adicionar").click();
    await page.locator("#pausas-extras-adicionar").click();
    assert.deepEqual((await salvo()).pausasExtras, [{ inicio: "09:30", duracao: 15 }, { inicio: "15:00", duracao: 15 }]);
    await page.locator('[data-pausa-extra="1"] [data-pausa-campo="duracao"]').selectOption("10");
    assert.equal((await salvo()).pausasExtras[1].duracao, 10);
    assert.equal(await quem.isHidden(), false);
    await quem.locator("summary").click();
    assert.equal(await page.locator("[data-pausa-colaborador]:checked").count(), 3, "todos marcados por padrão");
    await page.locator('[data-pausa-colaborador="3"]').uncheck();
    assert.equal((await salvo()).colaboradores.find((c) => c.id === 3).semPausasExtras, true);
    // Persistência.
    await page.reload();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    assert.equal(await page.locator("[data-pausa-extra]").count(), 2);
    assert.equal(await page.locator('[data-pausa-extra="1"] [data-pausa-campo="duracao"]').inputValue(), "10");
    // Remover uma pausa.
    await page.locator('[data-pausa-remover="1"]').click();
    assert.deepEqual((await salvo()).pausasExtras, [{ inicio: "09:30", duracao: 15 }]);
    // Escala: pausas no dia de quem as tem; horas e saída iguais.
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    const s = await salvo();
    const dia = (id) => s.escalaGerada.resultado.find((r) => r.colaborador.id === id).dias.find((d) => d.status === "T");
    assert.deepEqual(dia(1).pausasExtrasCfg, [[570, 585]]);
    assert.equal(dia(3).pausasExtrasCfg, undefined);
    assert.equal(dia(1).saidaMin, dia(3).saidaMin);
    assert.ok(await page.locator("#resultado-gerar [data-pausas-dia]").count() > 0, "pausa no card da grade");
    assert.match(await page.locator("#resultado-gerar [data-pausas-dia]").first().textContent(), /Pausas: 09:30–09:45/);
    // Pausas que não contam como trabalho: a saída de quem tem a pausa avança 15 min.
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    await irParaEtapa(page, "#pausas-contagem");
    await page.locator("#pausas-contagem").selectOption("fora");
    assert.equal((await salvo()).pausasContagem, "fora");
    assert.match(await page.locator("#pausas-contagem-aviso").textContent(), /acordo ou convenção coletiva/);
    await irParaEtapa(page, "#btn-gerar");
    await clicarCalculo(page, "#btn-gerar");
    const f = await salvo();
    const diaF = (id) => f.escalaGerada.resultado.find((r) => r.colaborador.id === id).dias.find((d) => d.status === "T" && d.horas === dia(3).horas);
    assert.equal(diaF(1).pausasNaoComputadas, true);
    assert.equal(diaF(1).saidaMin - diaF(1).entradaMin, diaF(3).saidaMin - diaF(3).entradaMin + 15);
    // Horários próprios no cartão do colaborador (aba Configuração).
    await page.locator('[data-etapa-link="sec-config"]').click();
    const cartao = page.locator('details[data-pausas-colab="2"]');
    await irParaEtapa(page, 'details[data-pausas-colab="2"]');
    await cartao.locator("summary").click();
    await cartao.locator("[data-pausa-colab-modo]").selectOption("proprias");
    assert.deepEqual((await salvo()).colaboradores.find((c) => c.id === 2).pausasExtras, [{ inicio: "09:30", duracao: 15 }]);
    await page.locator('details[data-pausas-colab="2"] [data-pausa-colab-campo="inicio"]').fill("10:00");
    await page.locator('details[data-pausas-colab="2"] [data-pausa-colab-campo="inicio"]').dispatchEvent("change");
    await page.locator('details[data-pausas-colab="2"] [data-pausa-colab-adicionar]').click();
    assert.deepEqual((await salvo()).colaboradores.find((c) => c.id === 2).pausasExtras, [{ inicio: "10:00", duracao: 15 }, { inicio: "15:00", duracao: 15 }]);
    assert.equal(await page.locator('details[data-pausas-colab="2"]').getAttribute("open"), "", "o cartão continua aberto");
    await page.locator('details[data-pausas-colab="3"] [data-pausa-colab-modo]').selectOption("empresa", { force: true });
    assert.equal((await salvo()).colaboradores.find((c) => c.id === 3).semPausasExtras, undefined, "volta a seguir a empresa");
    // Dias da semana no horário próprio: sem a pausa no sábado.
    await page.locator('details[data-pausas-colab="2"] [data-pausa-colab-linha="0"] label[title="Sáb"]').click();
    assert.deepEqual((await salvo()).colaboradores.find((c) => c.id === 2).pausasExtras[0].dias, [0, 1, 2, 3, 4, 5]);
    // Aba Jornada: dias e quem faz cada pausa da empresa.
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    await irParaEtapa(page, '[data-pausa-extra="0"]');
    const linha = page.locator('[data-pausa-extra="0"]');
    await linha.locator('label[title="Sáb"]').click();
    await linha.locator('label[title="Dom"]').click();
    assert.deepEqual((await salvo()).pausasExtras[0].dias, [1, 2, 3, 4, 5]);
    await linha.locator('label[title="Dom"]').click();
    await linha.locator('label[title="Sáb"]').click();
    assert.equal((await salvo()).pausasExtras[0].dias, undefined, "todos os dias de novo");
    // Pessoa 2 tem horários próprios: valem só na escala atual (aviso); na proposta, ela
    // participa das pausas da Jornada normalmente.
    assert.match(await page.locator("#pausas-extras-proprias").textContent(), /Pessoa 2 tem horários próprios de pausa .*só para a escala atual/);
    await linha.locator("[data-pausa-quem] summary").click();
    assert.equal(await linha.locator('[data-pausa-quem-colab="2"]').isDisabled(), false);
    await linha.locator('[data-pausa-quem-colab="1"]').uncheck();
    assert.deepEqual((await salvo()).pausasExtras[0].colaboradores, [2, 3]);
    assert.match(await linha.locator("[data-pausa-quem] summary").textContent(), /Quem faz: Pessoa 2, Pessoa 3$/);
    await linha.locator('[data-pausa-quem-colab="2"]').uncheck();
    await linha.locator('[data-pausa-quem-colab="3"]').click();
    assert.equal(await linha.locator('[data-pausa-quem-colab="3"]').isChecked(), true, "ao menos uma pessoa");
    assert.deepEqual((await salvo()).pausasExtras[0].colaboradores, [3]);
    assert.deepEqual(errors, []);
    console.log("OK: pausas além do almoço — cadastro na Jornada, quem não tem, persistência, remoção, pausa no card, pausas fora da jornada e horários próprios no colaborador, dias da semana e quem faz cada pausa");
  } finally {
    await context.close();
  }
};
