const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, perfil, sabadoComIntervalo, createDomain, realocar, f;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ atualizarPerfilDominio: perfil } = await import("../assets/js/import/dominio.js"));
  ({ sabadoComIntervalo } = await import("../assets/js/domain/revezamento-quinzenal.js"));
  ({ createDomain } = await import("../assets/js/domain/index.js"));
  ({ realocarHabilitados: realocar } = await import("../assets/js/domain/realocar-habilitados.js"));
  f = await import("../assets/js/domain/funcoes.js");
});
const trabalha = (d) => ["T", "FE"].includes(d.status);
const semIntervalo = (entrada, saida) => ({ entrada, intInicio: saida, intFim: saida, saida });
const op = { periodo: "2026-12", fase: "transicao42", folgas: "distribuir", prioridade: "cobertura", ajusteCarga: "jornada", consecutiva: 0 };

/* Loja de segunda a sábado (7h30–18h; sábado 7h30–14h) com o horário importado da
 * Domínio desatualizado: 8h–18h com 2h de almoço e sábado 8h–12h gravado como turno
 * único (08:00/12:00/12:00/12:00). Acordo individual de compensação até 10h. */
function loja({ turnos = null } = {}) {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, {
    diasTrabalho: [1, 2, 3, 4, 5, 6], folgaTipo: "fixa", folgaDiasPermitidos: [1, 2, 3, 4, 5, 6], horarioPorDia: true,
    jornada: semIntervalo("07:30", "18:00"),
    jornadaPorDia: { 1: semIntervalo("07:30", "18:00"), 2: semIntervalo("07:30", "18:00"), 3: semIntervalo("07:30", "18:00"),
      4: semIntervalo("07:30", "18:00"), 5: semIntervalo("07:30", "18:00"), 6: semIntervalo("07:30", "14:00") },
    instrumentoCompensacao: "acordo_individual", acordoIndividual: { compensacao: true, limiteDiario: 10 },
    coberturaAtiva: true, feriados: [],
    demandasCobertura: [
      { id: 1, funcao: "Vendas", inicio: "07:30", fim: "18:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
      { id: 2, funcao: "Vendas", inicio: "07:30", fim: "14:00", minimo: 1, diasSemana: [6], incluirFeriados: false },
    ],
  });
  if (turnos) Object.assign(s, { turnosRevezamento: true, entradaTurnoB: "08:00" });
  s.colaboradores = [1, 2].map((id) => ({ id, nome: `Vendedora ${id}`, sexo: "feminino", cargo: "Vendas", horasSemana: 44,
    ...(turnos ? { turnoFixo: turnos[id - 1] } : {}) }));
  for (const c of s.colaboradores) {
    c.quadroDominio = { origem: "manual", codigo: `V${c.id}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
      semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 0 ? { status: "folga" }
        : d === 6 ? { status: "trabalho", jornada: semIntervalo("08:00", "12:00") }
          : { status: "trabalho", jornada: { entrada: "08:00", intInicio: "12:00", intFim: "14:00", saida: "18:00" } }])) };
    perfil(c, s);
  }
  s.proximoId = 3;
  return s;
}
const semanaCheia = (r) => r.dias.filter((d) => d.data >= "2026-12-07" && d.data <= "2026-12-13");

test("sábado com pausa: turno único gravado com o intervalo na saída recebe os 15 min", () => {
  // Antes, o 08:00/12:00/12:00/12:00 da Domínio era tratado como se já tivesse intervalo.
  const j = sabadoComIntervalo(semIntervalo("08:00", "12:00"), semIntervalo("07:30", "14:00"));
  assert.deepEqual([j.entrada, j.saida], ["07:30", "14:00"]);
  assert.equal(new Date(`2000-01-01T${j.intFim}`) - new Date(`2000-01-01T${j.intInicio}`), 15 * 60000);
  // Almoço do sábado informado no horário da empresa: usa esse intervalo.
  const almoco = sabadoComIntervalo(semIntervalo("08:00", "12:00"), { entrada: "07:30", intInicio: "11:00", intFim: "12:00", saida: "14:00" });
  assert.deepEqual([almoco.entrada, almoco.intInicio, almoco.intFim, almoco.saida], ["07:30", "11:00", "12:00", "14:00"]);
});

test("proposta 42h: quem trabalha no sábado completa a carga da semana (sábado de até 6h com pausa)", () => {
  const e = converter(loja(), op).proposta.config.escalaGerada;
  let comSabado = 0;
  for (const r of e.resultado) {
    const dias = semanaCheia(r).filter(trabalha);
    assert.equal(dias.length, 5, r.colaborador.nome);
    assert.ok(Math.abs(dias.reduce((t, d) => t + d.horas, 0) - 42) < 0.01, `${r.colaborador.nome}: 42h na semana`);
    const sabado = dias.find((d) => d.weekday === 6);
    if (!sabado) continue;
    comSabado++;
    assert.ok(sabado.horas > 4 && sabado.horas <= 6, `sábado com ${sabado.horas}h`);
    assert.equal(sabado.intervaloMin, 15);
  }
  assert.ok(comSabado >= 1);
});

test("turno definido por colaborador: o mesmo em todas as semanas", () => {
  const s = loja({ turnos: ["A", "B"] }), d = createDomain(s);
  for (const data of [new Date(2026, 11, 7), new Date(2026, 11, 14)]) {
    assert.equal(d.obterTurno(data, 0, s.colaboradores[0]), "A");
    assert.equal(d.obterTurno(data, 0, s.colaboradores[1]), "B");
  }
  // Sem turno definido, continua alternando toda segunda-feira.
  assert.notEqual(d.obterTurno(new Date(2026, 11, 7), 0, {}), d.obterTurno(new Date(2026, 11, 14), 0, {}));
});

test("proposta com turnos A/B escalonados: A abre, B fecha e ninguém passa do funcionamento", () => {
  const e = converter(loja({ turnos: ["A", "B"] }), op).proposta.config.escalaGerada;
  const [a, b] = e.resultado;
  for (const r of e.resultado)
    for (const d of r.dias.filter(trabalha)) {
      const fecha = d.weekday === 6 ? 840 : 1080;
      assert.ok(d.entradaMin >= 450 && d.saidaMin <= fecha, `${r.colaborador.nome} ${d.data}: ${d.entradaMin}–${d.saidaMin}`);
      assert.equal(d.turno, r.colaborador.turnoFixo);
    }
  for (const d of a.dias.filter(trabalha)) assert.equal(d.entradaMin, 450, `Turno A entra na abertura (${d.data})`);
  for (const d of b.dias.filter(trabalha)) assert.equal(d.saidaMin, d.weekday === 6 ? 840 : 1080, `Turno B sai no fechamento (${d.data})`);
  for (const r of e.resultado)
    assert.ok(Math.abs(semanaCheia(r).filter(trabalha).reduce((t, d) => t + d.horas, 0) - 42) < 0.01, `${r.colaborador.nome}: 42h`);
});

test("realocação de habilitados: vai para a função com mais falta, não para a primeira da lista", () => {
  const s = base(new Date(2026, 10, 1));
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  s.coberturaAtiva = true;
  // Serviços precisa de 2 pessoas só das 8h às 10h (com um titular, falta 1 nesse trecho);
  // o Caixa, de 1 o dia todo (no dia de folga da titular, falta o dia inteiro).
  s.demandasCobertura = [
    { id: 1, funcao: "Serviços", inicio: "08:00", fim: "10:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
    { id: 2, funcao: "Serviços", inicio: "10:00", fim: "18:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
    { id: 3, funcao: "Caixa", inicio: "08:00", fim: "18:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
  ];
  s.colaboradores = [
    { id: 1, nome: "Serviços 1", sexo: "masculino", cargo: "Serviços", horasSemana: 44 },
    { id: 2, nome: "Caixa 1", sexo: "feminino", cargo: "Caixa", horasSemana: 44 },
    // Serviços vem antes do Caixa na lista de funções habilitadas.
    { id: 3, nome: "Escritório 1", sexo: "feminino", cargo: "Escritório", horasSemana: 44, funcoesHabilitadas: ["Serviços", "Caixa"] },
  ];
  const config = converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config;
  // Parte da escala sem realocações e realoca de novo.
  const limpa = structuredClone(config.escalaGerada);
  for (const r of limpa.resultado) for (const d of r.dias) delete d.funcaoAlocada;
  const e = realocar(config, limpa);
  const [servicos, caixa, escritorio] = e.resultado;
  const dias = escritorio.dias.filter((d) => trabalha(d) && d.data.startsWith("2027-02"));
  const caixaAusente = dias.filter((d) => !trabalha(caixa.dias.find((x) => x.data === d.data)) && trabalha(servicos.dias.find((x) => x.data === d.data)));
  assert.ok(caixaAusente.length, "há dias com o caixa de folga e o escritório trabalhando");
  for (const d of caixaAusente)
    assert.equal(f.normalizarFuncao(f.funcaoDoDia(escritorio.colaborador, d)), f.normalizarFuncao("Caixa"), d.data);
});

/* "Sai mais cedo": com o almoço no mínimo legal, o Turno A termina assim que a carga
 * é cumprida (7h30 → ~17h30) em vez de manter o almoço longo até o fechamento. */
test("turno A com saída antecipada: almoço no mínimo legal, sai antes e fecha as 42h", () => {
  const s = base(new Date(2026, 10, 1));
  const jornada = { entrada: "07:30", intInicio: "12:00", intFim: "14:00", saida: "18:00" };
  Object.assign(s, {
    colaboradores: Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44,
      turnoFixo: i < 2 ? "A" : "B", ...(i === 0 ? { saidaAntecipada: true } : {}) })),
    jornada, horarioPorDia: true, diasTrabalho: [1, 2, 3, 4, 5, 6], folgaDiasPermitidos: [1, 2, 3, 4, 5],
    jornadaPorDia: Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:30", intInicio: "", intFim: "", saida: "13:30" } : { ...jornada }])),
    turnosRevezamento: true, entradaTurnoB: "08:00", janelasAlmoco: [{ inicio: "11:00", fim: "14:00" }],
    instrumentoCompensacao: "acordo_individual", acordoIndividual: { compensacao: true, limiteDiario: 10 },
  });
  const c = converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" });
  const [p1, p2] = c.proposta.config.escalaGerada.resultado;
  const semana = (r) => r.dias.filter((d) => d.data >= "2027-02-08" && d.data <= "2027-02-14");
  const uteis = (r) => semana(r).filter((d) => trabalha(d) && d.horas > 6);
  assert.ok(uteis(p1).length >= 4);
  for (const d of uteis(p1)) {
    assert.equal(d.entradaMin, 450, d.data);
    assert.equal(d.intervaloFimMin - d.intervaloInicioMin, 60, d.data);
    assert.ok(d.saidaMin < 18 * 60 - 15, `${d.data}: sai antes do fechamento`);
  }
  assert.ok(Math.abs(semana(p1).reduce((t, d) => t + d.horas, 0) - 42) < 0.05, "fecha as 42h");
  // Sem a opção, o colega do mesmo turno continua até o fechamento.
  assert.ok(uteis(p2).some((d) => d.saidaMin === 18 * 60));
});

/* Lanchonete noturna de terça a domingo com o mesmo horário todos os dias, informado sem
 * almoço (18h–23h45), e o horário importado 17h–00h30 em todos os dias. O sábado não é dia
 * curto: segue os demais (intervalo legal), sem a pausa de 15 min que o limitaria a 6h. */
test("sábado com o mesmo horário dos outros dias não fica limitado a 6h", async () => {
  const { sabadoMaisCurto } = await import("../assets/js/domain/revezamento-quinzenal.js");
  const noite = semIntervalo("18:00", "23:45");
  const todos = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, noite]));
  assert.equal(sabadoMaisCurto(todos, [0, 2, 3, 4, 5, 6]), false);
  assert.equal(sabadoMaisCurto({ ...todos, 6: semIntervalo("18:00", "22:00") }, [0, 2, 3, 4, 5, 6]), true);
  const comAlmoco = { entrada: "07:30", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  assert.equal(sabadoMaisCurto({ 1: comAlmoco, 2: comAlmoco, 3: comAlmoco, 4: comAlmoco, 5: comAlmoco, 6: semIntervalo("07:30", "13:00") }), true);

  const s = base(new Date(2026, 10, 1));
  Object.assign(s, {
    diasTrabalho: [0, 2, 3, 4, 5, 6], folgaTipo: "fixa", folgaDiasPermitidos: [2, 3, 4], horarioPorDia: false, regimeJornada: "transicao42", folgaCobertura: "cobertura",
    jornada: noite, jornadaPorDia: {}, feriados: [], coberturaAtiva: true, janelasAlmoco: [{ inicio: "20:00", fim: "22:00" }],
    instrumentoCompensacao: "act_cct",
    instrumentoColetivo: { ...s.instrumentoColetivo, identificacao: "CCT", inicio: "2026-01-01", fim: "2027-12-31", compativelEC141: true, compensacaoDiaria: true, limiteDiario: 10 },
    demandasCobertura: [{ id: 1, funcao: "Atendente", inicio: "18:00", fim: "23:45", minimo: 1, diasSemana: [0, 2, 3, 4, 5, 6], incluirFeriados: true }],
  });
  s.colaboradores = [1, 2, 3].map((id) => ({ id, nome: `Atendente ${id}`, sexo: "feminino", cargo: "Atendente", horasSemana: 41.5 }));
  const turno = { entrada: "17:00", intInicio: "21:25", intFim: "22:00", saida: "00:30" };
  for (const c of s.colaboradores) {
    c.quadroDominio = { origem: "manual", codigo: `A${c.id}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
      semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 1 ? { status: "folga" } : { status: "trabalho", jornada: turno, semIntervalo: true }])) };
    perfil(c, s);
  }
  s.proximoId = 4;
  const r = converter(s, { ...op, consecutiva: 0 });
  // Sem a pausa de 15 min, o sábado da empresa continua como os outros dias.
  assert.equal(r.proposta.config.sabadoComPausa, false);
  assert.deepEqual(r.proposta.config.jornadaPorDia[6], r.proposta.config.jornadaPorDia[3]);
  const dias = r.proposta.config.escalaGerada.resultado.flatMap((p) => p.dias).filter(trabalha);
  const sabados = dias.filter((d) => d.weekday === 6), uteis = dias.filter((d) => d.weekday >= 2 && d.weekday <= 5);
  assert.ok(sabados.length && uteis.length);
  const maxUtil = Math.max(...uteis.map((d) => d.horas));
  const intervalos = new Set(uteis.map((d) => d.intervaloMin));
  for (const d of sabados) {
    assert.ok(intervalos.has(d.intervaloMin), `sábado ${d.data} com intervalo de ${d.intervaloMin} min, diferente dos dias úteis`);
    assert.ok(d.horas >= maxUtil - 0.01, `sábado ${d.data} com ${d.horas}h, dias úteis até ${maxUtil}h`);
  }
});
