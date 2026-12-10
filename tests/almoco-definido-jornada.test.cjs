const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
});
const trabalha = (d) => ["T", "FE"].includes(d.status);

/* Loja das 8h às 18h30 (sábado até 14h), almoço de 1h30 definido na Jornada, 1h15 na sexta e
 * 15 min no sábado. 42h = 3 × 9h + 9h15 + 5h45: cada dia cabe exatamente com o almoço definido.
 * A última pessoa tem horário individual importado (almoço de 2h). */
function loja(ajusteCarga, ajustar = () => {}) {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = Array.from({ length: 5 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "feminino", cargo: "Vendedor", horasSemana: 44 }));
  const dia = { status: "trabalho", jornada: { entrada: "08:00", intInicio: "13:00", intFim: "15:00", saida: "18:00" } };
  s.colaboradores[4].quadroDominio = { ativo: true, tipo: "semanal", modelo: "6x1",
    semana: { 0: { status: "folga" }, 1: dia, 2: dia, 3: dia, 4: dia, 5: dia,
      6: { status: "trabalho", jornada: { entrada: "08:00", intInicio: "12:00", intFim: "12:00", saida: "12:00" } } } };
  s.jornada = { entrada: "08:00", intInicio: "18:30", intFim: "18:30", saida: "18:30" };
  s.horarioPorDia = true;
  s.jornadaPorDia = { 6: { entrada: "08:00", intInicio: "14:00", intFim: "14:00", saida: "14:00" } };
  s.diasTrabalho = [1, 2, 3, 4, 5, 6];
  s.folgaTipo = "rotativa";
  s.folgaDiasPermitidos = [2, 3, 4];
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  s.duracaoAlmoco = 90;
  s.duracaoAlmocoPorDia = { 5: 75, 6: 15 };
  s.coberturaAtiva = true;
  s.demandasCobertura = [
    { id: 1, funcao: "Vendedor", inicio: "08:00", fim: "18:30", minimo: 2, diasSemana: [1, 2, 3, 4], incluirFeriados: false },
    { id: 2, funcao: "Vendedor", inicio: "08:00", fim: "18:30", minimo: 3, diasSemana: [5], incluirFeriados: false },
    { id: 3, funcao: "Vendedor", inicio: "08:00", fim: "14:00", minimo: 3, diasSemana: [6], incluirFeriados: false },
  ];
  s.instrumentoCompensacao = "acordo_individual";
  s.acordoIndividual = { compensacao: true, limiteDiario: 10 };
  ajustar(s);
  return converter(s, { periodo: "2027-01", fase: "transicao42", folgas: "distribuir", prioridade: "cobertura", ajusteCarga }).proposta.config.escalaGerada;
}
const semana = (e) => e.resultado.map((r) => ({ id: r.colaborador.id,
  dias: r.dias.filter((d) => d.data >= "2027-01-11" && d.data <= "2027-01-16" && trabalha(d)) }));

test("almoço definido na Jornada: a carga não reduz o almoço (inclusive no horário importado)", () => {
  for (const { id, dias } of semana(loja())) {
    assert.equal(dias.length, 5, `P${id}`);
    assert.equal(dias.reduce((s, d) => s + d.horas, 0), 42, `P${id}`);
    for (const d of dias) {
      const esperado = d.weekday === 6 ? 15 : d.weekday === 5 ? 75 : 90;
      assert.equal(d.intervaloMin, esperado, `P${id} ${d.data}`);
      assert.equal(d.entradaMin, 480, `P${id} ${d.data}`);
      assert.equal(d.saidaMin, d.weekday === 6 ? 840 : 1110, `P${id} ${d.data}`);
      if (d.weekday !== 6) assert.ok(d.intervaloInicioMin >= 660 && d.intervaloInicioMin <= 840, `P${id} ${d.data}`);
    }
  }
});

test("opção reduzir o almoço: a redução continua possível", () => {
  const dias = semana(loja("intervalo")).flatMap((p) => p.dias).filter((d) => d.weekday >= 1 && d.weekday <= 4);
  assert.ok(dias.some((d) => d.intervaloMin < 90));
  assert.ok(dias.every((d) => d.intervaloMin >= 60));
});

test("reduzir o almoço sem duração definida: mantém entrada e saída e o almoço preenche o dia", () => {
  const e = loja("intervalo", (s) => { s.duracaoAlmoco = null; s.duracaoAlmocoPorDia = { 6: 15 }; });
  for (const { id, dias } of semana(e)) {
    assert.equal(dias.reduce((s, d) => s + d.horas, 0), 42, `P${id}`);
    for (const d of dias.filter((x) => x.weekday !== 6)) {
      assert.equal(d.entradaMin, 480, `P${id} ${d.data}`);
      if (id !== 5) assert.equal(d.saidaMin, 1110, `P${id} ${d.data}`);
      assert.ok(d.intervaloMin >= 60 && d.intervaloMin <= 120, `P${id} ${d.data}`);
      assert.equal(d.saidaMin - d.entradaMin - d.intervaloMin, Math.round(d.horas * 60), `P${id} ${d.data}`);
    }
  }
});

test("reduzir o almoço com duração por dia: só reduz se a carga não couber com o almoço definido", () => {
  const e = loja("intervalo", (s) => { s.duracaoAlmocoPorDia = { 1: 120, 2: 75, 3: 75, 4: 75, 5: 75, 6: 15 }; });
  for (const { id, dias } of semana(e)) {
    assert.equal(dias.reduce((s, d) => s + d.horas, 0), 42, `P${id}`);
    for (const d of dias) {
      const esperado = d.weekday === 6 ? 15 : d.weekday === 1 ? 120 : 75;
      // Horário importado até 18h: a carga não cabe na saída atual; a saída avança dentro do
      // funcionamento e o almoço fica entre o mínimo legal e o definido.
      if (id === 5) {
        assert.ok(d.saidaMin <= (d.weekday === 6 ? 840 : 1110) && d.intervaloMin <= esperado, `P5 ${d.data}`);
        assert.ok(d.intervaloMin >= (d.weekday === 6 ? 15 : 60), `P5 ${d.data}`);
        continue;
      }
      assert.equal(d.intervaloMin, esperado, `P${id} ${d.data}`);
      assert.equal(d.saidaMin, d.weekday === 6 ? 840 : 1110, `P${id} ${d.data}`);
    }
  }
});
