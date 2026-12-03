const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let cenarios, converter, motivo, folgasDoPlano, sabadoComIntervalo, rateio;
before(async () => {
  ({ criarCenariosSegmentos: cenarios } = await import("../database/demo/segmentos.mjs"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ motivoSemQuinzenal: motivo, folgasDoPlanoQuinzenal: folgasDoPlano, sabadoComIntervalo } = await import("../assets/js/domain/revezamento-quinzenal.js"));
  ({ analisarRateioSemanal: rateio } = await import("../assets/js/domain/rateio-semanal.js"));
});
const comercio = () => cenarios()[0].drafts[0].state; // segunda a sexta 08–18, sábado 08–14, domingo fechado
const converterQuinzenal = (fase = "definitivo40", periodo = "2028-02") => {
  const s = comercio();
  return converter(s, { ...s.destinoConversao, periodo, fase, folgas: "quinzenal" });
};
const trabalha = (d) => ["T", "FE"].includes(d.status);
const semanas = (dias) => {
  const m = new Map();
  for (const d of dias) {
    const k = Math.floor((Date.parse(d.data + "T12:00:00Z") / 86400000 + 3) / 7);
    m.set(k, [...(m.get(k) || []), d]);
  }
  return [...m.values()].filter((s) => s.length === 7);
};

test("semanas alternadas: segunda a sexta, depois sábado com folga em dia útil", () => {
  const c = converterQuinzenal(), p = c.proposta.config;
  assert.equal(p.folgasQuinzenal, true);
  for (const r of p.escalaGerada.resultado) {
    const ss = semanas(r.dias);
    assert.ok(ss.length >= 3);
    const comSabado = ss.map((s) => s.some((d) => d.weekday === 6 && trabalha(d)));
    for (let i = 1; i < comSabado.length; i++) assert.notEqual(comSabado[i], comSabado[i - 1], `${r.colaborador.nome}: alterna as semanas`);
    for (const s of ss) {
      assert.equal(s.filter(trabalha).length, 5, "cinco dias de trabalho em toda semana");
      assert.ok(!s.some((d) => d.weekday === 0 && trabalha(d)), "domingo fechado");
    }
  }
  // Metade da equipe de cada função em cada sábado: todos os sábados cobertos.
  assert.equal(c.comparacao.faltantesDepois, 0);
  assert.equal(c.comparacao.status, "suficiente");
});

test("semana com sábado reduzido fica abaixo do alvo sem alerta nem déficit; sábado usa o funcionamento inteiro", () => {
  const c = converterQuinzenal(), p = c.proposta.config;
  const r = p.escalaGerada.resultado[0];
  const sab = r.dias.find((d) => d.weekday === 6 && trabalha(d));
  assert.deepEqual([sab.entradaMin, sab.saidaMin, sab.horas], [480, 840, 5.75], "08:00–14:00 com 15 min de intervalo");
  const issues = p.escalaGerada.validacoes.flatMap((v) => v.issues);
  assert.ok(issues.some((i) => i.tipo === "REVEZAMENTO_QUINZENAL" && i.severidade === "info" && /não reduzem o salário/.test(i.mensagem)));
  assert.ok(!issues.some((i) => i.tipo === "JORNADA_CONTRATUAL"), "sem alerta de jornada abaixo do alvo");
  assert.ok(c.comparacao.pessoas.every((x) => !x.deficits));
  const semanasRateio = rateio(p, p.escalaGerada.resultado).flatMap((x) => x.semanas);
  assert.ok(semanasRateio.some((s) => s.motivo === "revezamento_quinzenal" && s.aplicado));
});

test("comparado ao rodízio semanal, o quinzenal cobre os sábados", () => {
  const s = comercio();
  const semanal = converter(s, { ...s.destinoConversao, periodo: "2028-02", fase: "definitivo40", folgas: "distribuir" });
  assert.ok(semanal.comparacao.faltantesDepois > converterQuinzenal().comparacao.faltantesDepois);
});

test("disponível só com funcionamento de segunda a sábado, domingo fechado e escala dinâmica", () => {
  const s = comercio();
  assert.equal(motivo(s), "");
  assert.match(motivo({ ...s, modeloEscala: "fixa" }), /escala mensal dinâmica/);
  assert.match(motivo({ ...s, diasTrabalho: [1, 2, 3, 4, 5] }), /funcione aos sábados/);
  assert.match(motivo({ ...s, diasTrabalho: [0, 1, 2, 3, 4, 5, 6] }), /não funcionam aos domingos/);
  assert.throws(() => converter({ ...s, diasTrabalho: [1, 2, 3, 4, 5] }, { ...s.destinoConversao, folgas: "quinzenal" }), /funcione aos sábados/);
});

test("plano quinzenal escolhe as folgas pela paridade da semana; sábado longo recebe 15 min de intervalo", () => {
  const plano = { quinzenal: true, semSabado: [6], comSabado: [3], fase: 0 };
  const a = folgasDoPlano(plano, new Date(2028, 1, 7)), b = folgasDoPlano(plano, new Date(2028, 1, 14));
  assert.notDeepEqual(a, b);
  assert.deepEqual([a, b].sort(), [[3], [6]].sort());
  assert.deepEqual(sabadoComIntervalo({ entrada: "08:00", intInicio: "", intFim: "", saida: "14:00" }), { entrada: "08:00", saida: "14:00", intInicio: "10:55", intFim: "11:10" });
  assert.deepEqual(sabadoComIntervalo({ entrada: "08:00", intInicio: "", intFim: "", saida: "12:00" }), { entrada: "08:00", intInicio: "", intFim: "", saida: "12:00" });
});

test("sábado com pausa: turno noturno individual fora do expediente não é levado para o dia (interjornada)", async () => {
  const empresa = { entrada: "09:00", intInicio: "", intFim: "", saida: "17:20" };
  // Turno individual dentro do expediente: amplia para o funcionamento (comportamento anterior).
  assert.equal(sabadoComIntervalo({ entrada: "10:00", intInicio: "", intFim: "", saida: "14:00" }, empresa).entrada, "09:00");
  // Turno da madrugada, sem nada em comum com o expediente: mantém o próprio horário.
  const noite = sabadoComIntervalo({ entrada: "23:00", intInicio: "", intFim: "", saida: "04:00" }, empresa);
  assert.deepEqual([noite.entrada, noite.saida], ["23:00", "04:00"]);
  assert.ok(noite.intInicio, "5h de turno recebe os 15 min de pausa");
  // Cenário completo: cobertura no sábado (sábado com pausa) e uma pessoa da madrugada.
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const { atualizarPerfilDominio } = await import("../assets/js/import/dominio.js");
  const s = createDefaultState(new Date(2026, 10, 1));
  Object.assign(s, { diasTrabalho: [0, 1, 2, 3, 4, 5, 6], folgaDiasPermitidos: [0, 1, 2, 6], jornada: { entrada: "09:00", intInicio: "12:40", intFim: "13:40", saida: "17:20" },
    coberturaAtiva: true, demandasCobertura: [{ id: 1, funcao: "Caixa", inicio: "09:00", fim: "17:00", minimo: 1, diasSemana: [0, 1, 2, 3, 4, 5, 6], incluirFeriados: false }] });
  s.colaboradores = [1, 2, 3].map((id) => ({ id, nome: `Pessoa ${id}`, cargo: "Caixa", sexo: "masculino", horasSemana: 44 }));
  const c = s.colaboradores[2];
  c.horasSemana = 40;
  c.quadroDominio = { origem: "manual", codigo: "N1", ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
    semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 3 ? { status: "folga" } : { status: "trabalho", jornada: { entrada: "23:00", intInicio: "", intFim: "", saida: "04:00" } }])) };
  atualizarPerfilDominio(c, s);
  s.proximoId = 4;
  const conv = converter(s, { periodo: "2027-07", fase: "automatico", folgas: "distribuir", ajusteCarga: "intervalo" });
  const eg = conv.proposta.config.escalaGerada;
  const dias = eg.resultado.find((r) => r.colaborador.id === 3).dias.filter(trabalha);
  for (let i = 1; i < dias.length; i++) {
    const gap = (Date.parse(dias[i].data) - Date.parse(dias[i - 1].data)) / 60000 + dias[i].entradaMin - dias[i - 1].saidaMin;
    assert.ok(gap >= 660, `${dias[i - 1].data} → ${dias[i].data}: ${gap / 60}h de descanso`);
  }
  assert.ok(!eg.validacoes.some((v) => v.issues.some((i) => i.tipo === "INTERJORNADA")));
});

test("sábado com pausa: turno que passa do expediente ou empresa 24h mantém o próprio horário", async () => {
  // Parte do turno fora do expediente (14h–19h com a loja das 6h às 15h30): não vai para a abertura.
  const tarde = sabadoComIntervalo({ entrada: "14:00", intInicio: "", intFim: "", saida: "19:00" }, { entrada: "06:00", intInicio: "", intFim: "", saida: "15:30" });
  assert.deepEqual([tarde.entrada, tarde.saida], ["14:00", "19:00"]);
  // Empresa 24h com cobertura no sábado: o horário da Jornada é só o turno padrão.
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const { atualizarPerfilDominio } = await import("../assets/js/import/dominio.js");
  const s = createDefaultState(new Date(2026, 10, 1));
  Object.assign(s, { funcionamento24h: true, atividadeComercio: true, diasTrabalho: [0, 1, 2, 3, 4, 5, 6], folgaDiasPermitidos: [1, 2, 3, 4, 5, 6],
    jornada: { entrada: "06:00", intInicio: "10:00", intFim: "11:30", saida: "15:30" }, coberturaAtiva: true,
    demandasCobertura: [{ id: 1, funcao: "Portaria", inicio: "00:00", fim: "00:00", minimo: 1, diasSemana: [0, 1, 2, 3, 4, 5, 6], incluirFeriados: true }] });
  s.colaboradores = [1, 2, 3, 4].map((id) => ({ id, nome: `Pessoa ${id}`, cargo: "Portaria", sexo: "feminino", horasSemana: 44 }));
  const c = s.colaboradores[0];
  c.quadroDominio = { origem: "manual", codigo: "T1", ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
    semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 2 ? { status: "folga" } : { status: "trabalho", jornada: { entrada: "14:00", intInicio: "", intFim: "", saida: "19:00" } }])) };
  atualizarPerfilDominio(c, s);
  s.proximoId = 5;
  const eg = converter(s, { periodo: "2028-01", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
  const dias = eg.resultado[0].dias.filter(trabalha);
  for (let i = 1; i < dias.length; i++) {
    const gap = (Date.parse(dias[i].data) - Date.parse(dias[i - 1].data)) / 60000 + dias[i].entradaMin - dias[i - 1].saidaMin;
    assert.ok(gap >= 660, `${dias[i - 1].data} → ${dias[i].data}: ${gap / 60}h de descanso`);
  }
});
