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
    assert.deepEqual(errors, []);
    console.log("OK: pausas além do almoço — cadastro na Jornada, quem não tem, persistência, remoção e pausa no card sem mudar horas e saída");
  } finally {
    await context.close();
  }
};
