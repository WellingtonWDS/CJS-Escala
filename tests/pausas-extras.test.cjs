const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, cobertura, px, preparar, gerarCsv;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ analisarCobertura: cobertura } = await import("../assets/js/domain/cobertura.js"));
  px = await import("../assets/js/domain/pausas-extras.js");
  ({ prepararRelatorio: preparar } = await import("../assets/js/export/relatorio.js"));
  ({ gerarCsv } = await import("../assets/js/export/csv.js"));
});
const trabalha = (d) => ["T", "FE"].includes(d.status);
const op = { periodo: "2027-02", fase: "automatico", folgas: "distribuir" };
function loja(pausas) {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44, ...(i === 3 ? { semPausasExtras: true } : {}) }));
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "17:00" };
  s.coberturaAtiva = true;
  s.demandasCobertura = [{ id: 1, funcao: "Caixa", inicio: "08:00", fim: "17:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false }];
  if (pausas) s.pausasExtras = [{ inicio: "09:30", duracao: 15 }, { inicio: "15:00", duracao: 15 }];
  return s;
}

test("pausas do dia: só as que cabem inteiras no trabalho, fora do almoço, e saem da cobertura", () => {
  const d = { status: "T", entradaMin: 480, saidaMin: 1020, intervaloMin: 60, intervaloInicioMin: 720, intervaloFimMin: 780, pausasExtrasCfg: [[570, 585], [900, 915], [775, 790], [1015, 1030]] };
  assert.deepEqual(px.pausasDoDia(d), [[570, 585], [900, 915]], "a que encosta no almoço e a que passa da saída ficam de fora");
  assert.deepEqual(px.retirarPausas([[480, 720], [780, 1020]], d), [[480, 570], [585, 720], [780, 900], [915, 1020]]);
  assert.equal(px.textoPausasDoDia(d), "09:30–09:45, 15:00–15:15");
  // Turno que passa da meia-noite: a pausa da madrugada é a do dia seguinte.
  const noite = { status: "T", entradaMin: 1320, saidaMin: 1320 + 480, intervaloMin: 60, intervaloInicioMin: 1560, intervaloFimMin: 1620, pausasExtrasCfg: [[120, 135]] };
  assert.deepEqual(px.pausasDoDia({ ...noite, pausasExtrasCfg: [[30, 45]] }), [[1470, 1485]]);
  assert.deepEqual(px.pausasConfiguradas({ pausasExtras: [{ inicio: "15:00", duracao: 15 }, { inicio: "09:30", duracao: 10 }, { inicio: "", duracao: 15 }, { inicio: "10:00", duracao: 90 }] }, {}), [[570, 580], [900, 915]]);
  assert.deepEqual(px.pausasConfiguradas({ pausasExtras: [{ inicio: "09:30", duracao: 15 }] }, { semPausasExtras: true }), []);
});

test("pausas contam como trabalho: horas e saída iguais; a cobertura perde os minutos da pausa", () => {
  const sem = converter(loja(false), op), com = converter(loja(true), op);
  // A busca pode escolher outras folgas (a cobertura mudou), mas as horas não mudam.
  const horas = (c) => c.proposta.config.escalaGerada.resultado.map((r) => r.dias.filter(trabalha).reduce((t, d) => t + d.horas, 0).toFixed(2));
  assert.deepEqual(horas(com), horas(sem));
  for (const r of com.proposta.config.escalaGerada.resultado)
    for (const d of r.dias.filter(trabalha)) {
      assert.equal(d.saidaMin - d.entradaMin - d.intervaloMin, Math.round(d.horas * 60), `${d.data}: a pausa não é descontada`);
      assert.equal(d.saidaMin, 1020);
    }
  const falta = (c) => cobertura(c.proposta.config, c.proposta.config.escalaGerada.resultado).lacunas;
  assert.equal(falta(sem).length, 0);
  assert.ok(falta(com).some((l) => l.inicioMin <= 570 && l.fimMin >= 585), "falta às 9h30");
  const e = com.proposta.config.escalaGerada;
  const p4 = e.resultado.find((r) => r.colaborador.id === 4);
  assert.ok(p4.dias.filter(trabalha).every((d) => !px.pausasDoDia(d).length), "quem foi desmarcado não tem pausas");
  const p1 = e.resultado.find((r) => r.colaborador.id === 1);
  assert.ok(p1.dias.filter(trabalha).some((d) => px.textoPausasDoDia(d).includes("09:30–09:45")));
  assert.deepEqual(e.validacoes.flatMap((v) => v.issues.filter((i) => i.severidade === "erro")), []);
});

test("relatórios: pausas na coluna Intervalo, nota dos PDFs e coluna no CSV", () => {
  const s = loja(true);
  s.conversao = converter(s, op);
  const rel = preparar(s, { proposta: true });
  assert.deepEqual(rel.pausasExtras, ["09:30 (15 min)", "15:00 (15 min)"]);
  const p1 = rel.pessoas.find((p) => p.id === 1);
  assert.ok(p1.linhas.some((l) => /\nPausas: 09:30–09:45/.test(l[3])));
  assert.ok(rel.pessoas.find((p) => p.id === 4).linhas.every((l) => !/Pausas/.test(l[3])));
  const csv = gerarCsv(s.conversao.proposta.config);
  assert.match(csv, /Pausas além do almoço \(contam como trabalho\)/);
  assert.match(csv, /09:30–09:45/);
});

test("pausas próprias do colaborador (aba Configuração) valem na escala atual; na proposta, vale a Jornada", () => {
  const empresa = { pausasExtras: [{ inicio: "09:30", duracao: 15 }] };
  assert.deepEqual(px.pausasConfiguradas(empresa, { pausasExtras: [{ inicio: "10:00", duracao: 10 }, { inicio: "16:00", duracao: 20 }] }), [[600, 610], [960, 980]]);
  assert.deepEqual(px.pausasConfiguradas(empresa, { pausasExtras: [] }), [], "lista própria vazia: sem pausas");
  assert.deepEqual(px.pausasConfiguradas({}, { pausasExtras: [{ inicio: "10:00", duracao: 15 }] }), [[600, 615]], "vale mesmo sem pausas da empresa");
  const s = loja(true);
  s.colaboradores[0].pausasExtras = [{ inicio: "10:00", duracao: 10 }];
  const r = converter(s, op);
  // Escala atual: o horário próprio de hoje.
  const atual = r.origem.escala.resultado.find((x) => x.colaborador.id === 1);
  assert.ok(atual.dias.filter(trabalha).every((d) => !px.textoPausasDoDia(d).includes("09:30")));
  assert.ok(atual.dias.filter(trabalha).some((d) => px.textoPausasDoDia(d) === "10:00–10:10"));
  // Proposta 5×2: a aba Jornada se sobrepõe à Configuração.
  const proposta = r.proposta.config.escalaGerada.resultado.find((x) => x.colaborador.id === 1);
  assert.ok(proposta.dias.filter(trabalha).every((d) => !px.textoPausasDoDia(d).includes("10:00")));
  assert.ok(proposta.dias.filter(trabalha).some((d) => px.textoPausasDoDia(d).includes("09:30–09:45")));
  assert.deepEqual(px.pausasConfiguradas({ ...empresa, aplicarProposta5x2: true }, { pausasExtras: [{ inicio: "10:00", duracao: 10 }] }), [[570, 585]]);
  // Jornada sem pausa no sábado: nenhuma pausa no sábado da proposta, mesmo com horário próprio.
  assert.deepEqual(px.pausasConfiguradas({ pausasExtras: [{ inicio: "09:30", duracao: 15, dias: [1, 2, 3, 4, 5] }], aplicarProposta5x2: true },
    { pausasExtras: [{ inicio: "09:30", duracao: 15 }] }, 6), []);
});

test("pausas que não contam como trabalho: a saída avança; com funcionamento rígido o almoço diminui antes", () => {
  // Exemplo: entra às 8h, 15 min de manhã, almoço de 1h30 e 15 min à tarde.
  const montar = (contagem, intFim, saida) => {
    const s = loja(true);
    s.colaboradores.forEach((c) => delete c.semPausasExtras);
    s.jornada = { entrada: "08:00", intInicio: "12:00", intFim, saida };
    s.pausasExtras = [{ inicio: "09:30", duracao: 15 }, { inicio: "16:00", duracao: 15 }];
    s.pausasContagem = contagem;
    return converter(s, op).proposta.config.escalaGerada;
  };
  const dentro = montar("dentro", "13:00", "17:00"), fora = montar("fora", "13:00", "17:00");
  const dias = (e) => e.resultado.flatMap((r) => r.dias.filter(trabalha));
  for (const d of dias(dentro)) assert.ok(!d.pausasNaoComputadas);
  for (const d of dias(fora)) {
    const pausas = px.minutosPausasDoDia(d);
    assert.ok(d.pausasNaoComputadas);
    assert.equal(d.saidaMin - d.entradaMin - d.intervaloMin - pausas, Math.round(d.horas * 60), `${d.data}: a pausa não é trabalho`);
  }
  assert.ok(dias(fora).some((d) => px.minutosPausasDoDia(d) === 30));
  // Almoço de 1h30 no funcionamento das 8h às 17h50: ele cai para 1h para caber as pausas.
  const rigido = montar("fora", "13:30", "17:50");
  const d = dias(rigido).find((x) => x.horas > 6 && px.minutosPausasDoDia(x) === 30);
  assert.ok(d, "há dia longo com as duas pausas");
  assert.equal(d.intervaloMin, 60);
  assert.equal(d.intervaloReduzido?.pausasForaDaJornada, true);
  assert.equal(d.saidaMin - d.entradaMin - 60 - 30, Math.round(d.horas * 60));
});

test("relatórios dizem quando as pausas não contam como trabalho", () => {
  const s = loja(true);
  s.pausasContagem = "fora";
  s.conversao = converter(s, op);
  const rel = preparar(s, { proposta: true });
  assert.equal(rel.pausasForaDaJornada, true);
  assert.match(gerarCsv(s.conversao.proposta.config), /Pausas além do almoço \(não contam como trabalho\)/);
});

test("pausas por dia da semana e por colaborador (aba Jornada)", () => {
  const cfg = { pausasExtras: [
    { inicio: "09:00", duracao: 15, dias: [1, 2, 3, 4, 5] },
    { inicio: "15:00", duracao: 15, colaboradores: [2] },
    { inicio: "10:00", duracao: 10, dias: [6], colaboradores: [1, 3] },
  ] };
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 1 }, 2), [[540, 555]]);
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 1 }, 6), [[600, 610]]);
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 2 }, 2), [[540, 555], [900, 915]]);
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 2 }, 6), [[900, 915]]);
  // Sem o dia (lista geral), todas as do colaborador.
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 3 }), [[540, 555], [600, 610]]);
  assert.equal(px.textoDiasPausa(cfg.pausasExtras[0]), "seg a sex");
  assert.equal(px.textoDiasPausa({ dias: [1, 3, 5] }), "seg, qua e sex");
  assert.equal(px.textoDiasPausa({}), "");
  // Horários próprios também por dia.
  assert.deepEqual(px.pausasConfiguradas(cfg, { id: 2, pausasExtras: [{ inicio: "08:30", duracao: 15, dias: [6] }] }, 3), []);
});

test("o almoço não cobre nem encosta nas pausas: vai para o início mais próximo", () => {
  const d = { status: "T", entradaMin: 480, saidaMin: 1080, intervaloMin: 60, intervaloInicioMin: 840, intervaloFimMin: 900,
    pausasExtrasCfg: [[510, 525], [900, 915]], jornadaAplicada: { entrada: "08:00", intInicio: "14:00", intFim: "15:00", saida: "18:00" } };
  assert.equal(px.pausasPerdidasPeloAlmoco(d), 1);
  assert.equal(px.afastarAlmocoDasPausas(d, [660, 720, 780, 840]), true);
  assert.equal(d.intervaloInicioMin, 780);
  assert.equal(d.jornadaAplicada.intInicio, "13:00");
  assert.equal(px.pausasDoDia(d).length, 2);
  assert.equal(px.afastarAlmocoDasPausas(d, [840]), false, "sem conflito, fica onde está");
});

/* Loja das 8h às 18h (sábado até 13h) com pausas de 15 min de cada vendedora, fora da
 * jornada, 1h de almoço e sábado com 30 min. A proposta mantém todas as pausas, não
 * passa do fechamento e as horas batem com entrada, saída, almoço e pausas. */
test("proposta com pausas fora da jornada: todas as pausas visíveis e saída até o fechamento", () => {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, {
    diasTrabalho: [1, 2, 3, 4, 5, 6], folgaDiasPermitidos: [1, 2, 3, 4, 5], horarioPorDia: true,
    jornada: { entrada: "08:00", intInicio: "18:00", intFim: "18:00", saida: "18:00" },
    jornadaPorDia: { 6: { entrada: "08:00", intInicio: "13:00", intFim: "13:00", saida: "13:00" } },
    janelasAlmoco: [{ inicio: "11:00", fim: "14:00" }], duracaoAlmoco: 60, duracaoAlmocoPorDia: { 6: 30 },
    pausasContagem: "fora", coberturaAtiva: true, feriados: [],
    instrumentoCompensacao: "acordo_individual", acordoIndividual: { compensacao: true, limiteDiario: 10 },
    demandasCobertura: [
      { id: 1, funcao: "Vendas", inicio: "08:00", fim: "18:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
      { id: 2, funcao: "Vendas", inicio: "08:00", fim: "13:00", minimo: 2, diasSemana: [6], incluirFeriados: false },
    ],
  });
  const horarios = [["08:30", "15:00"], ["08:45", "15:15"], ["09:00", "15:30"]];
  // Pausas de cada uma na aba Jornada ("Quem faz"); o horário próprio de hoje (10:00) não vale na proposta.
  s.colaboradores = horarios.map((_, i) => ({ id: i + 1, nome: `V${i + 1}`, sexo: "feminino", cargo: "Vendas", horasSemana: 44,
    pausasExtras: [{ inicio: "10:00", duracao: 15 }] }));
  s.pausasExtras = horarios.flatMap(([m, t], i) => [{ inicio: m, duracao: 15, colaboradores: [i + 1] }, { inicio: t, duracao: 15, colaboradores: [i + 1] }]);
  const r = converter(s, { periodo: "2026-12", fase: "transicao42", folgas: "distribuir", prioridade: "carga", ajusteCarga: "intervalo", consecutiva: 0 });
  const dias = r.proposta.config.escalaGerada.resultado.flatMap((p) => p.dias).filter(trabalha);
  assert.ok(dias.length);
  for (const d of dias) {
    const fecha = d.weekday === 6 ? 780 : 1080;
    assert.ok(d.saidaMin <= fecha, `${d.data}: saída ${d.saidaMin} depois do fechamento`);
    assert.equal(px.pausasPerdidasPeloAlmoco(d), 0, `${d.data}: o almoço tirou uma pausa`);
    const pausas = px.minutosPausasDoDia(d);
    assert.equal(pausas, px.minutosPausasDoDia(d, [[d.entradaMin, d.saidaMin]]), `${d.data}: pausa sumiu`);
    assert.equal(d.saidaMin - d.entradaMin - d.intervaloMin - pausas, Math.round(d.horas * 60), `${d.data}: horas não batem`);
  }
  // Dias úteis com as duas pausas; no sábado (até 13h) só cabe a da manhã.
  assert.ok(dias.filter((d) => d.weekday !== 6).every((d) => px.pausasDoDia(d).length === 2));
  assert.ok(dias.filter((d) => d.weekday === 6).every((d) => px.pausasDoDia(d).length === 1));
});

test("carga pelos horários desconta as pausas que não contam como trabalho, nos dias em que ocorrem", async () => {
  const { atualizarPerfilDominio } = await import("../assets/js/import/dominio.js");
  const dia = (entrada, intInicio, intFim, saida) => ({ status: "trabalho", jornada: { entrada, intInicio, intFim, saida } });
  const c = { id: 1, nome: "V1", cargo: "Vendas", horasSemana: 44, pausasExtras: [{ inicio: "08:30", duracao: 15 }, { inicio: "15:00", duracao: 15 }],
    quadroDominio: { tipo: "semanal", ciclo: {}, semana: { 0: { status: "folga" },
      ...Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, dia("08:00", "10:00", "11:30", "18:00")])), 6: dia("08:00", "10:45", "11:45", "13:00") } } };
  const config = { pausasContagem: "fora" };
  atualizarPerfilDominio(c, { pausasContagem: "dentro" });
  assert.equal(c.horasSemana, 46.5, "contando como trabalho, nada muda");
  atualizarPerfilDominio(c, config);
  assert.equal(c.horasSemana, 43.75);
  for (const p of c.pausasExtras) p.dias = [1, 2, 3, 4, 5];
  atualizarPerfilDominio(c, config);
  assert.equal(c.horasSemana, 44, "sem pausas no sábado");
});

test("pausas também no quadro da escala, no CSV da escala fixa e no horário do termo aditivo", async () => {
  const { gerarCsvFixo } = await import("../assets/js/export/csv-fixo.js");
  const { montarTermosAditivos } = await import("../assets/js/export/termo-aditivo.js");
  const s = loja(true);
  s.conversao = converter(s, op);
  // Quadro (PDF): a célula do dia traz as pausas de quem as faz.
  const rel = preparar(s, { proposta: true });
  assert.ok(rel.pessoas.find((p) => p.id === 1).quadro.some((c) => /\nPausas 09:30–09:45/.test(c.texto)));
  assert.ok(rel.pessoas.find((p) => p.id === 4).quadro.every((c) => !/Pausas/.test(c.texto)));
  // CSV da escala fixa: coluna de pausas.
  const f = loja(true);
  Object.assign(f, { modeloEscala: "fixa", dataReferenciaFixa: "2027-02-03" });
  const csv = gerarCsvFixo(converter(f, { ...op, modeloEscala: "fixa" }).proposta.config);
  assert.match(csv, /Pausas além do almoço \(contam como trabalho\)/);
  assert.match(csv, /09:30–09:45/);
  // Termo aditivo: as pausas constam da coluna Intervalo e da cláusula de horário.
  const { termos } = montarTermosAditivos(s);
  const t1 = termos.find((t) => t.horario.some((h) => /pausas? /.test(h.intervalo)));
  assert.ok(t1, "termo com pausas no horário");
  assert.match(t1.horario.map((h) => h.intervalo).join(" "), /09:30 às 09:45/);
  assert.match(t1.clausulas.find((c) => c.id === "horario").texto, /computadas na jornada/);
  const t4 = termos.find((t) => t.nome === "P4");
  if (t4) assert.ok(t4.horario.every((h) => !/pausa/.test(h.intervalo)));
});
