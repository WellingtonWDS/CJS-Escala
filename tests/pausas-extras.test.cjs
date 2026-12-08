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

test("pausas próprias do colaborador (aba Configuração) substituem as da empresa", () => {
  const empresa = { pausasExtras: [{ inicio: "09:30", duracao: 15 }] };
  assert.deepEqual(px.pausasConfiguradas(empresa, { pausasExtras: [{ inicio: "10:00", duracao: 10 }, { inicio: "16:00", duracao: 20 }] }), [[600, 610], [960, 980]]);
  assert.deepEqual(px.pausasConfiguradas(empresa, { pausasExtras: [] }), [], "lista própria vazia: sem pausas");
  assert.deepEqual(px.pausasConfiguradas({}, { pausasExtras: [{ inicio: "10:00", duracao: 15 }] }), [[600, 615]], "vale mesmo sem pausas da empresa");
  const s = loja(true);
  s.colaboradores[0].pausasExtras = [{ inicio: "10:00", duracao: 10 }];
  const e = converter(s, op).proposta.config.escalaGerada;
  const p1 = e.resultado.find((r) => r.colaborador.id === 1);
  assert.ok(p1.dias.filter(trabalha).every((d) => !px.textoPausasDoDia(d).includes("09:30")));
  assert.ok(p1.dias.filter(trabalha).some((d) => px.textoPausasDoDia(d) === "10:00–10:10"));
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
