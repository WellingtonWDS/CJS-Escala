const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, pi;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  pi = await import("../assets/js/domain/politica-intervalo.js");
});
const trabalha = (d) => ["T", "FE"].includes(d.status);

/* Loja de segunda a sexta 8h–18h (1h de almoço) e sábado 7h30–14h com 1h de almoço,
 * com gente no sábado. */
function loja(porDia) {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44 }));
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.horarioPorDia = true;
  s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:30", intInicio: "11:00", intFim: "12:00", saida: "14:00" } : { ...s.jornada }]));
  s.diasTrabalho = [1, 2, 3, 4, 5, 6];
  s.folgaDiasPermitidos = [1, 2, 3, 4, 5];
  s.coberturaAtiva = true;
  s.demandasCobertura = [
    { id: 1, funcao: "Caixa", inicio: "08:00", fim: "18:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
    { id: 2, funcao: "Caixa", inicio: "07:30", fim: "14:00", minimo: 2, diasSemana: [6], incluirFeriados: false },
  ];
  if (porDia) s.duracaoAlmocoPorDia = porDia;
  return converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
}
const dias = (e, weekday) => e.resultado.flatMap((r) => r.dias).filter((d) => trabalha(d) && d.weekday === weekday);
const semErros = (e) => assert.deepEqual(e.validacoes.flatMap((v) => v.issues.filter((i) => i.severidade === "erro")), []);

test("sábado com intervalo de 15 min: dia de até 6h, sem herdar 1h de almoço", () => {
  const padrao = dias(loja(), 6);
  assert.ok(padrao.length && padrao.every((d) => d.intervaloMin === 60));
  const e = loja({ 6: 15 });
  const sabados = dias(e, 6);
  assert.ok(sabados.length);
  for (const d of sabados) {
    assert.equal(d.intervaloMin, 15, d.data);
    assert.ok(d.horas <= 6 + 1e-9, `${d.data}: ${d.horas}h`);
    assert.equal(d.entradaMin, 450);
  }
  // Os dias da semana continuam com 1h.
  assert.ok(dias(e, 1).every((d) => d.intervaloMin === 60));
  semErros(e);
});

test("dia longo: intervalo abaixo do mínimo legal fica no mínimo (1h); acima, vale o escolhido", () => {
  const curto = loja({ 1: 30 });
  assert.ok(dias(curto, 1).length && dias(curto, 1).every((d) => d.intervaloMin === 60));
  semErros(curto);
  const longo = loja({ 1: 90 });
  assert.ok(dias(longo, 1).length && dias(longo, 1).every((d) => d.intervaloMin === 90));
  assert.ok(dias(longo, 2).every((d) => d.intervaloMin === 60));
  semErros(longo);
});

test("jornadaComIntervaloDoDia: mantém o início, centraliza sem intervalo e respeita o mínimo", () => {
  const sab = { entrada: "07:30", intInicio: "11:00", intFim: "12:00", saida: "14:00" };
  assert.deepEqual(pi.jornadaComIntervaloDoDia(sab, 15), { ...sab, intFim: "11:15" });
  assert.equal(pi.jornadaComIntervaloDoDia(sab, null), sab);
  const corrido = pi.jornadaComIntervaloDoDia({ entrada: "07:30", intInicio: "", intFim: "", saida: "13:00" }, 15);
  assert.deepEqual([corrido.intInicio, corrido.intFim], ["10:10", "10:25"]);
  // Corrido de 6h30 hoje passa de 6h: o intervalo fica no mínimo legal.
  const longoCorrido = pi.jornadaComIntervaloDoDia({ entrada: "07:30", intInicio: "", intFim: "", saida: "14:00" }, 15);
  assert.deepEqual([longoCorrido.intInicio, longoCorrido.intFim], ["10:15", "11:15"]);
  const semana = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  assert.equal(pi.jornadaComIntervaloDoDia(semana, 30).intFim, "13:00");
  assert.equal(pi.jornadaComIntervaloDoDia(semana, 30, 30).intFim, "12:30", "com intervalo reduzido do ACT/CCT");
  assert.equal(pi.duracaoIntervaloDoDia({ duracaoAlmocoPorDia: { 6: 15 } }, 6), 15);
  assert.equal(pi.duracaoIntervaloDoDia({ duracaoAlmocoPorDia: { 6: 15 } }, 5), null);
});
