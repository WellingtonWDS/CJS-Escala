const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let base, converter, perfil;
before(async () => {
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ atualizarPerfilDominio: perfil } = await import("../assets/js/import/dominio.js"));
});
const J = (entrada, intInicio, intFim, saida) => ({ entrada, intInicio, intFim, saida });
/** Lanchonete das 18h às 00h (terça a domingo); horários importados de cada pessoa. */
function lanchonete(turnos, horasSemana = 44) {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, { jornada: J("18:00", "21:00", "21:15", "00:00"), horarioPorDia: false, diasTrabalho: [0, 2, 3, 4, 5, 6],
    folgaTipo: "rotativa", folgaDiasPermitidos: [2, 3, 4], coberturaAtiva: false });
  s.colaboradores = turnos.map((t, i) => {
    const c = { id: i + 1, nome: `P${i + 1}`, cargo: "Atendente", sexo: "masculino", horasSemana };
    c.quadroDominio = { origem: "manual", codigo: `X${i}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
      semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 1 ? { status: "folga" } : { status: "trabalho", jornada: { ...t } }])) };
    perfil(c, s);
    return c;
  });
  s.proximoId = turnos.length + 1;
  return s;
}
const dias = (c, nome) => c.proposta.config.escalaGerada.resultado.find((r) => r.colaborador.nome === nome).dias
  .filter((d) => d.data.startsWith("2027-01") && d.status === "T");

test("o turno de um colega até 01h não estende o dia dos demais além do fechamento", () => {
  const c = converter(lanchonete([J("18:00", "21:00", "21:15", "00:00"), J("19:00", "22:00", "22:15", "01:00")]),
    { periodo: "2027-01", fase: "automatico", folgas: "distribuir" });
  assert(dias(c, "P1").every((d) => d.saidaMin <= 1440), "P1 sai até 00h");
});

test("contrato de 44h sem intervalo e dia de 5h: prevê 15 min de pausa em vez de cortar para 4h", () => {
  const c = converter(lanchonete([J("19:00", "", "", "00:00")]), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" });
  const d = dias(c, "P1");
  assert(d.length && d.every((x) => x.horas > 4 && x.horas <= 6 && x.intervaloMin === 15 && x.saidaMin <= 1440));
});

test("manter o horário de hoje: só as folgas mudam, sem estender nem antecipar a entrada", () => {
  const c = converter(lanchonete([J("19:00", "", "", "23:00"), J("18:00", "21:00", "21:15", "00:00")]),
    { periodo: "2027-01", fase: "automatico", folgas: "distribuir", ajusteCarga: "manter" });
  assert(dias(c, "P1").every((d) => d.entradaMin === 1140 && d.saidaMin === 1380));
  assert(dias(c, "P2").every((d) => d.entradaMin === 1080 && d.saidaMin === 1440));
  for (const r of c.proposta.config.escalaGerada.resultado) {
    const semana = r.dias.filter((d) => d.data >= "2027-01-11" && d.data <= "2027-01-17");
    assert.equal(semana.filter((d) => d.status !== "T").length, 2, r.colaborador.nome);
  }
});

test("atividades fora do horário por colaborador: só quem tem margem trabalha depois do fechamento", async () => {
  const { funcionamentoDoDia, margensForaHorario } = await import("../assets/js/domain/janelas-planejamento.js");
  const s = lanchonete([J("18:00", "21:00", "21:15", "00:00"), J("18:00", "21:00", "21:15", "00:00")], 30);
  s.atividadesForaHorario = true;
  s.colaboradores[1].margemDepois = 60;
  assert.equal(funcionamentoDoDia(s, 2, s.colaboradores[0]).saida, 1440);
  assert.equal(funcionamentoDoDia(s, 2, s.colaboradores[1]).saida, 1500);
  // Conferência geral (sem pessoa): a maior margem informada.
  assert.deepEqual(margensForaHorario(s), { antes: 0, depois: 60 });
  // Preenchimento antigo: margem geral para todos; desligado: nenhuma.
  assert.deepEqual(margensForaHorario({ margemAntesAbertura: 15, margemDepoisFechamento: 30 }, s.colaboradores[0]), { antes: 15, depois: 30 });
  assert.deepEqual(margensForaHorario({ atividadesForaHorario: false, margemDepoisFechamento: 30 }, s.colaboradores[0]), { antes: 0, depois: 0 });
  // Na proposta (contrato de 30h em 5 dias = 6h por dia), só P2 passa das 00h.
  const c = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir" });
  assert(dias(c, "P1").every((d) => d.saidaMin <= 1440));
  assert(dias(c, "P2").some((d) => d.saidaMin > 1440));
});

test("laboratório 06:30–17:00 sem intervalo declarado e contrato de 44h: 1h de almoço e 42h na semana, não 6h por dia", async () => {
  const { converterEscala } = await import("../assets/js/domain/conversao.js");
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const s = createDefaultState(new Date(2026, 10, 1));
  s.colaboradores = Array.from({ length: 3 }, (_, i) => ({ id: i + 1, nome: `Pessoa ${i + 1}`, sexo: "feminino", cargo: "Recepção", horasSemana: 44 }));
  s.jornada = { entrada: "06:30", intInicio: "", intFim: "", saida: "17:00" };
  s.horarioPorDia = true;
  s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:00", intInicio: "", intFim: "", saida: "11:00" } : { ...s.jornada }]));
  const c = converterEscala(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" });
  for (const r of c.proposta.config.escalaGerada.resultado) {
    const uteis = r.dias.filter((d) => d.status === "T" && d.weekday >= 1 && d.weekday <= 5);
    assert.ok(uteis.length && uteis.every((d) => d.intervaloMin === 60 && d.horas > 8 && d.entradaMin >= 390 && d.saidaMin <= 1020), r.colaborador.nome);
    const semana = r.dias.filter((d) => d.data >= "2027-02-08" && d.data <= "2027-02-14").reduce((t, d) => t + (d.horas || 0), 0);
    assert.equal(Math.round(semana * 60), 42 * 60);
  }
});

test("duração do almoço da empresa (aba Jornada): 2h no lugar do mínimo legal, sem perder a carga", async () => {
  const { converterEscala } = await import("../assets/js/domain/conversao.js");
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const { duracaoAlmocoEmpresa } = await import("../assets/js/domain/politica-intervalo.js");
  const montar = (intervalo, duracao) => {
    const s = createDefaultState(new Date(2026, 10, 1));
    s.colaboradores = [1, 2, 3].map((i) => ({ id: i, nome: `Pessoa ${i}`, sexo: "feminino", cargo: "Recepção", horasSemana: 44 }));
    s.jornada = { entrada: "06:30", intInicio: intervalo[0], intFim: intervalo[1], saida: "17:00" };
    s.horarioPorDia = true;
    s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:00", intInicio: "", intFim: "", saida: "11:00" } : { ...s.jornada }]));
    s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
    s.duracaoAlmoco = duracao;
    return s;
  };
  assert.equal(createDefaultState().duracaoAlmoco, null);
  assert.equal(duracaoAlmocoEmpresa({ duracaoAlmoco: 30 }, "2027-02-10"), 60, "sem ACT/CCT de intervalo reduzido, nunca abaixo de 1h");
  assert.equal(duracaoAlmocoEmpresa({ duracaoAlmoco: 180 }, "2027-02-10"), 120, "no máximo 2h");
  assert.equal(duracaoAlmocoEmpresa({}, "2027-02-10"), null);
  for (const intervalo of [["", ""], ["11:00", "12:00"]]) {
    const c = converterEscala(montar(intervalo, 120), { periodo: "2027-02", fase: "automatico", folgas: "distribuir", ajusteCarga: "jornada" });
    for (const r of c.proposta.config.escalaGerada.resultado) {
      const uteis = r.dias.filter((d) => d.status === "T" && d.weekday >= 1 && d.weekday <= 5);
      assert.ok(uteis.length && uteis.every((d) => d.intervaloMin === 120 && d.intervaloInicioMin >= 660 && d.intervaloInicioMin <= 840 && d.saidaMin <= 1020), `${intervalo}: ${r.colaborador.nome}`);
      const semana = r.dias.filter((d) => d.data >= "2027-02-08" && d.data <= "2027-02-14").reduce((t, d) => t + (d.horas || 0), 0);
      assert.equal(Math.round(semana * 60), 42 * 60);
      // Sábado curto (4h) não recebe o almoço da empresa.
      assert.ok(r.dias.filter((d) => d.status === "T" && d.weekday === 6).every((d) => d.intervaloMin < 120));
    }
  }
  // Sem a duração preenchida, nada muda: 1h (mínimo legal).
  const sem = converterEscala(montar(["", ""], null), { periodo: "2027-02", fase: "automatico", folgas: "distribuir" });
  assert.ok(sem.proposta.config.escalaGerada.resultado.every((r) => r.dias.filter((d) => d.status === "T" && d.weekday >= 1 && d.weekday <= 5).every((d) => d.intervaloMin === 60)));
});

test("empresa 24 horas: funcionamento de 0h a 24h, turno padrão na escala atual e turnos da madrugada aceitos", async () => {
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const { createDomain } = await import("../assets/js/domain/index.js");
  const { converterEscala } = await import("../assets/js/domain/conversao.js");
  const { funcionamentoDoDia } = await import("../assets/js/domain/janelas-planejamento.js");
  const { trabalhoDentroDoFuncionamento } = await import("../assets/js/domain/funcionamento-empresa.js");
  const { analisarCobertura } = await import("../assets/js/domain/cobertura.js");
  const s = createDefaultState(new Date(2026, 10, 1));
  assert.equal(s.funcionamento24h, false);
  s.colaboradores = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, nome: `Pessoa ${i + 1}`, sexo: i % 2 ? "feminino" : "masculino", cargo: "Portaria", horasSemana: 44 }));
  s.diasTrabalho = [0, 1, 2, 3, 4, 5, 6];
  s.folgaDiasPermitidos = [0, 1, 2, 3, 4, 5, 6];
  s.jornada = { entrada: "07:00", intInicio: "12:00", intFim: "13:00", saida: "19:00" };
  s.coberturaAtiva = true;
  s.demandasCobertura = [{ id: 1, funcao: "Portaria", inicio: "00:00", fim: "00:00", minimo: 1, diasSemana: [0, 1, 2, 3, 4, 5, 6], incluirFeriados: true }];
  // Sem a opção: o funcionamento é o próprio horário (07h–19h) e a madrugada fica fora.
  assert.deepEqual([funcionamentoDoDia(s, 3).entrada, funcionamentoDoDia(s, 3).saida], [420, 1140]);
  const madrugada = { status: "T", weekday: 3, data: "2027-02-10", entradaMin: 1320, saidaMin: 1800, horas: 7 };
  assert.equal(trabalhoDentroDoFuncionamento(s, madrugada), false);
  s.funcionamento24h = true;
  assert.deepEqual([funcionamentoDoDia(s, 3).entrada, funcionamentoDoDia(s, 3).saida], [0, 2880]);
  assert.equal(trabalhoDentroDoFuncionamento(s, madrugada), true, "turno 22h–06h cabe no funcionamento 24h");
  // Cobertura de 00:00 a 00:00 = 24h: sem ninguém, falta o dia inteiro.
  const vazio = analisarCobertura({ ...s, ano: 2027, mes: 1, diaInicio: 1 }, []);
  assert.equal(vazio.lacunas.filter((l) => l.data === "2027-02-10").reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0), 1440);
  // A escala atual usa o turno padrão; a proposta gera sem sair do funcionamento.
  const atual = createDomain(s).gerarDadosEscala();
  assert.ok(atual.resultado.every((r) => r.dias.filter((d) => d.status === "T").every((d) => d.entradaMin === 420)));
  const c = converterEscala(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" });
  const cfg = c.proposta.config;
  assert.ok(cfg.escalaGerada.resultado.every((r) => r.dias.every((d) => trabalhoDentroDoFuncionamento(cfg, d))));
});
