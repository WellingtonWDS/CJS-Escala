const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, perfil, analisar, painel;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ atualizarPerfilDominio: perfil } = await import("../assets/js/import/dominio.js"));
  ({ analisarCobertura: analisar } = await import("../assets/js/domain/cobertura.js"));
  ({ renderDetalhesConversao: painel } = await import("../assets/js/ui/comparacao-painel.js"));
});
const J = (entrada, intInicio, intFim, saida) => ({ entrada, intInicio, intFim, saida });
const seg = [1, 2, 3, 4, 5, 6];

/** Duas pessoas na mesma função, horários importados com almoços que se sobrepõem. */
function duasNoCaixa() {
  const s = base(new Date(2026, 10, 1));
  const E = J("07:30", "12:00", "13:00", "18:00");
  Object.assign(s, { jornada: E, horarioPorDia: true, jornadaPorDia: Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, { ...E }])),
    diasTrabalho: seg, folgaDiasPermitidos: [0, 1, 2, 3, 4, 5, 6], coberturaAtiva: false });
  s.jornadaPorDia[6] = J("08:00", "", "", "12:00");
  const pessoas = [["P1", J("08:00", "11:00", "13:00", "18:00")], ["P2", J("07:30", "12:30", "14:30", "17:30")]];
  s.colaboradores = pessoas.map(([nome, j], i) => {
    const c = { id: i + 1, nome, cargo: "Atendente - Caixa", sexo: "feminino", horasSemana: 44 };
    c.quadroDominio = { origem: "manual", codigo: `X${i}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
      semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 0 ? { status: "folga" } : d === 6
        ? { status: "trabalho", jornada: J("08:00", "", "", "12:00") } : { status: "trabalho", jornada: { ...j } }])) };
    perfil(c, s);
    return c;
  });
  s.proximoId = 3;
  return s;
}
const diasUteis = (r) => r.dias.filter((d) => d.data.startsWith("2027-01") && d.weekday >= 1 && d.weekday <= 5 && d.status === "T");

for (const ajusteCarga of ["jornada", "intervalo"])
  test(`almoços da mesma função não deixam a função vazia (${ajusteCarga})`, () => {
    const c = converter(duasNoCaixa(), { periodo: "2027-01", fase: "automatico", folgas: "distribuir", ajusteCarga });
    const [a, b] = c.proposta.config.escalaGerada.resultado;
    for (const d of diasUteis(a)) {
      const o = b.dias.find((x) => x.data === d.data);
      if (o?.status !== "T") continue;
      const sobrepoe = Math.min(d.intervaloFimMin, o.intervaloFimMin) - Math.max(d.intervaloInicioMin, o.intervaloInicioMin);
      assert(sobrepoe <= 0, `${d.data}: almoços se sobrepõem por ${sobrepoe} min`);
    }
  });

test("completar a carga reduzindo o almoço mantém entrada e saída atuais", () => {
  const c = converter(duasNoCaixa(), { periodo: "2027-01", fase: "automatico", folgas: "distribuir", ajusteCarga: "intervalo" });
  const p2 = c.proposta.config.escalaGerada.resultado.find((r) => r.colaborador.nome === "P2");
  const dias = diasUteis(p2);
  assert(dias.length);
  for (const d of dias) {
    assert.equal(d.entradaMin, 450);
    assert.equal(d.saidaMin, 1050);
    assert(d.intervaloFimMin - d.intervaloInicioMin >= 60 && d.intervaloFimMin - d.intervaloInicioMin < 120);
  }
  const estendida = converter(duasNoCaixa(), { periodo: "2027-01", fase: "automatico", folgas: "distribuir", ajusteCarga: "jornada" });
  const e2 = diasUteis(estendida.proposta.config.escalaGerada.resultado.find((r) => r.colaborador.nome === "P2"));
  assert(e2.every((d) => d.intervaloFimMin - d.intervaloInicioMin === 120));
});

function sabadoCurto() {
  const s = base(new Date(2026, 9, 21));
  const semana = J("08:00", "12:00", "14:00", "18:00");
  s.colaboradores = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "masculino", cargo: "Atendente", horasSemana: 44 }));
  Object.assign(s, { horarioPorDia: true, jornada: semana,
    jornadaPorDia: { 1: semana, 2: semana, 3: semana, 4: semana, 5: semana, 6: J("08:00", "12:00", "12:00", "12:00") },
    diasTrabalho: seg, folgaDiasPermitidos: [...seg], coberturaAtiva: true,
    demandasCobertura: [
      { id: 1, funcao: "Atendente", inicio: "08:00", fim: "18:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
      { id: 2, funcao: "Atendente", inicio: "08:00", fim: "12:00", minimo: 2, diasSemana: [6], incluirFeriados: false }] });
  return s;
}
test("prioridade na cobertura escala o sábado curto em vez de dar folga a todos", () => {
  const sab = (c) => c.proposta.config.escalaGerada.resultado.filter((r) => r.dias.some((d) => d.weekday === 6 && d.status === "T")).length;
  assert.equal(sab(converter(sabadoCurto(), { periodo: "2027-02", fase: "automatico", folgas: "distribuir" })), 0);
  const c = converter(sabadoCurto(), { periodo: "2027-02", fase: "automatico", folgas: "distribuir", prioridade: "cobertura" });
  assert(sab(c) >= 2);
  assert(c.proposta.config.escalaGerada.validacoes.every((v) => v.issues.every((i) => i.severidade !== "erro")));
});

test("habilitado em outra função cobre a folga dela na proposta", () => {
  const s = base(new Date(2026, 9, 21));
  s.colaboradores = [
    ...[1, 2].map((i) => ({ id: i, nome: `Caixa${i}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44 })),
    ...[3, 4, 5].map((i) => ({ id: i, nome: `Atend${i}`, sexo: "masculino", cargo: "Atendente", horasSemana: 44, funcoesHabilitadas: ["Caixa"] }))];
  Object.assign(s, { jornada: J("08:00", "12:00", "13:00", "17:00"), diasTrabalho: seg, folgaDiasPermitidos: [...seg], coberturaAtiva: true,
    demandasCobertura: [{ id: 1, funcao: "Caixa", inicio: "08:00", fim: "12:00", minimo: 2, diasSemana: seg, incluirFeriados: false },
      { id: 2, funcao: "Atendente", inicio: "08:00", fim: "12:00", minimo: 1, diasSemana: seg, incluirFeriados: false }] });
  const c = converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" });
  const cfg = c.proposta.config;
  assert(cfg.escalaGerada.realocacoesHabilitados?.length);
  assert.equal(analisar(cfg, cfg.escalaGerada.resultado).lacunas.filter((l) => l.data.startsWith("2027-02")).length, 0);
  assert.match(painel(c), /habilitado cobrindo outra função/);
});

test("folga consecutiva mostra o ciclo completo com um botão por mês", () => {
  const s = base(new Date(2026, 9, 21));
  s.colaboradores = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "masculino", cargo: "Atendente", horasSemana: 44 }));
  Object.assign(s, { jornada: J("08:00", "12:00", "13:00", "17:00"), diasTrabalho: seg, folgaDiasPermitidos: [0, ...seg] });
  const c = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir", consecutiva: 3 });
  const html = painel(c);
  assert.match(html, /data-ciclo-consecutiva/);
  assert.match(html, /data-conv-gerar-mes="2027-02"/);
  assert.match(html, /data-conv-gerar-mes="2027-03"/);
  assert.doesNotMatch(html, /data-conv-gerar-mes="2027-01"/);
});
