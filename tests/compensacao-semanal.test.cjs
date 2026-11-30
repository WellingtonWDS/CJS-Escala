const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, buscar, aplicar, analisar, ec141, validar, pendencias;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ buscarAjustesCobertura: buscar, aplicarAjustesCobertura: aplicar } = await import("../assets/js/domain/ajustes-cobertura.js"));
  ({ analisarCobertura: analisar } = await import("../assets/js/domain/cobertura.js"));
  ec141 = await import("../assets/js/domain/ec141.js");
  ({ pendenciasPreenchimento: pendencias } = await import("../assets/js/domain/preenchimento.js"));
});
const J = (entrada, intInicio, intFim, saida) => ({ entrada, intInicio, intFim, saida });
const ACORDO = { instrumentoCompensacao: "acordo_individual", acordoIndividual: { compensacao: true, limiteDiario: 10 } };
/** Três pessoas no caixa; sábado reduzido (07:30–14:00) com mínimo de 2. */
function caixa(extra = {}) {
  const s = base(new Date(2026, 10, 1));
  const semana = J("07:30", "11:30", "12:30", "18:00");
  Object.assign(s, { horarioPorDia: true, jornada: semana,
    jornadaPorDia: { 1: semana, 2: semana, 3: semana, 4: semana, 5: semana, 6: J("07:30", "", "", "14:00") },
    diasTrabalho: [1, 2, 3, 4, 5, 6], folgaDiasPermitidos: [0, 1, 2, 3, 4, 5, 6], coberturaAtiva: true,
    demandasCobertura: [
      { id: 1, funcao: "Caixa", inicio: "07:30", fim: "18:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
      { id: 2, funcao: "Caixa", inicio: "07:30", fim: "14:00", minimo: 2, diasSemana: [6], incluirFeriados: false }], ...extra });
  s.colaboradores = [1, 2, 3].map((i) => ({ id: i, nome: `Caixa ${i}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44 }));
  s.proximoId = 4;
  return s;
}
const faltantes = (cfg, res) => analisar(cfg, res).lacunas.filter((l) => l.data.startsWith("2027-01"))
  .reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0);
const semanaDe = (r, de, ate) => r.dias.filter((d) => d.data >= de && d.data <= ate);

test("acordo individual com compensação: limite diário do acordo (8h a 10h); sem permissão, o limite geral", () => {
  const s = { ...caixa(), tipoEscala: "5x2" };
  assert.equal(ec141.limiteDiario(s, "2027-01-11"), 8.4);
  assert.equal(ec141.limiteDiario({ ...s, ...ACORDO }, "2027-01-11"), 10);
  assert.equal(ec141.limiteDiario({ ...s, ...ACORDO, acordoIndividual: { compensacao: false, limiteDiario: 10 } }, "2027-01-11"), 8.4);
  // Limite abaixo do geral não reduz o que já valeria sem o acordo.
  assert.equal(ec141.limiteDiario({ ...s, ...ACORDO, acordoIndividual: { compensacao: true, limiteDiario: 8 } }, "2027-01-11"), 8.4);
  assert.equal(ec141.acordoIndividualValido({ ...s, ...ACORDO, acordoIndividual: { compensacao: true, limiteDiario: 11 } }), false);
  const p = pendencias({ ...s, ...ACORDO, acordoIndividual: { compensacao: true, limiteDiario: 12 } }, {});
  assert(p.some((x) => x.seletor === "#acordo-limite"));
  assert(!p.some((x) => x.seletor === "#act-identificacao"), "acordo individual não exige os dados do ACT/CCT");
});

test("proposta com acordo individual: sábado reduzido coberto, demais dias compensados, sem incompatibilidades", () => {
  const c = converter(caixa(ACORDO), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" });
  const g = c.proposta.config.escalaGerada;
  assert(g.validacoes.every((v) => v.issues.every((i) => i.severidade !== "erro")));
  assert(g.validacoes.some((v) => v.issues.some((i) => i.tipo === "ACORDO_INDIVIDUAL")));
  for (const r of g.resultado) {
    const semana = semanaDe(r, "2027-01-11", "2027-01-17");
    assert.equal(semana.find((d) => d.weekday === 6).status, "T", r.colaborador.nome);
    assert.equal(Math.round(semana.reduce((t, d) => t + d.horas, 0) * 100) / 100, 42);
    assert(semana.every((d) => d.horas <= 10));
  }
});

test("busca de ajustes: compensação semanal leva duas pessoas ao sábado, com folgas em dias úteis diferentes", () => {
  // Proposta gerada sem acordo: todos de segunda a sexta, sábado descoberto.
  const sem = converter(caixa(), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
  assert(sem.escalaGerada.resultado.every((r) => semanaDe(r, "2027-01-11", "2027-01-17").find((d) => d.weekday === 6).status !== "T"));
  const cfg = { ...sem, ...ACORDO };
  const plano = buscar(cfg, { agora: () => 0, limiteTentativas: 600 });
  assert(plano.acoes.some((a) => a.tipo === "compensacao_semanal"), plano.acoes.map((a) => a.tipo).join());
  const nova = aplicar(cfg, JSON.parse(JSON.stringify(plano)));
  assert(nova.validacoes.every((v) => v.issues.every((i) => i.severidade !== "erro")));
  assert(faltantes(cfg, nova.resultado) < faltantes(cfg, sem.escalaGerada.resultado) / 3);
  const semana = nova.resultado.map((r) => semanaDe(r, "2027-01-11", "2027-01-17"));
  const noSabado = semana.filter((dias) => dias.find((d) => d.weekday === 6).status === "T");
  assert.equal(noSabado.length, 2);
  // Cada uma folga num dia útil diferente e mantém as 42h da semana.
  const folgas = noSabado.map((dias) => dias.find((d) => d.weekday >= 1 && d.weekday <= 5 && d.status !== "T").weekday);
  assert.notEqual(folgas[0], folgas[1]);
  for (const dias of noSabado) assert.equal(Math.round(dias.reduce((t, d) => t + d.horas, 0) * 100) / 100, 42);
  // O arranjo vale nas outras semanas do mês (padrão).
  const outra = nova.resultado.map((r) => semanaDe(r, "2027-01-18", "2027-01-24"));
  assert.equal(outra.filter((dias) => dias.find((d) => d.weekday === 6).status === "T").length, 2);
});

test("sem compensação autorizada, a busca não estende os dias além de 8h24", () => {
  const sem = converter(caixa(), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
  const plano = buscar(sem, { agora: () => 0, limiteTentativas: 300 });
  assert(!plano.acoes.some((a) => a.tipo === "compensacao_semanal"));
  assert(plano.alteracoes.every((a) => !["T", "FE"].includes(a.depois.status) || a.depois.horas <= 8.4 + 1e-9));
});
