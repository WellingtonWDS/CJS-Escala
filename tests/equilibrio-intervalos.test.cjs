const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, equilibrar, cobertura;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ equilibrarIntervalos: equilibrar } = await import("../assets/js/domain/equilibrio-intervalos.js"));
  ({ analisarCobertura: cobertura } = await import("../assets/js/domain/cobertura.js"));
});
const op = { periodo: "2028-02", fase: "automatico", folgas: "distribuir" };
function empresa(n, { minimo = 0, janela = ["11:00", "14:00"], cargo = "Caixa", modelo } = {}) {
  const s = base(new Date(2026, 9, 21));
  s.colaboradores = Array.from({ length: n }, (_, i) => ({ id: i + 1, nome: `Pessoa ${i + 1}`, sexo: "masculino", cargo, horasSemana: 44 }));
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.janelasAlmoco = [{ inicio: janela[0], fim: janela[1] }];
  s.coberturaAtiva = minimo > 0;
  s.demandasCobertura = minimo ? [{ id: 1, funcao: cargo, inicio: "08:00", fim: "18:00", minimo, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false }] : [];
  if (modelo) { s.modeloEscala = modelo; s.dataReferenciaFixa = "2028-02-01"; }
  return s;
}
const trabalhando = (d) => ["T", "FE"].includes(d.status);
const porData = (e) => {
  const m = new Map();
  for (const r of e.resultado) for (const d of r.dias) if (trabalhando(d)) m.set(d.data, [...(m.get(d.data) || []), d]);
  return m;
};
// Maior número de pessoas da função em intervalo no mesmo minuto.
const maxPausaSimultanea = (dias) => {
  let max = 0;
  for (let t = 0; t < 1440; t += 5) max = Math.max(max, dias.filter((d) => t >= d.intervaloInicioMin && t < d.intervaloFimMin).length);
  return max;
};

test("sem cobertura cadastrada: intervalos da mesma função ficam espalhados dentro da janela de almoço", () => {
  const e = converter(empresa(4), op).proposta.config.escalaGerada;
  for (const [data, dias] of porData(e)) {
    // Janela 11h–14h com almoço de 1h: até 4 inícios sem sobreposição.
    assert.ok(maxPausaSimultanea(dias) <= Math.ceil(dias.length / 4), `${data}: almoços concentrados`);
    for (const d of dias) {
      assert.ok(d.intervaloInicioMin >= 660 && d.intervaloInicioMin <= 840, `${data}: almoço fora da janela`);
      assert.equal(d.intervaloFimMin - d.intervaloInicioMin, 60);
    }
  }
});

test("com cobertura: as pausas são distribuídas para manter o máximo de pessoas na operação", () => {
  const c = converter(empresa(8, { minimo: 5 }), op), e = c.proposta.config.escalaGerada;
  for (const [data, dias] of porData(e))
    assert.ok(maxPausaSimultanea(dias) <= Math.ceil(dias.length / 4), `${data}: ${dias.map((d) => d.intervaloInicioMin / 60).join(",")}`);
  assert.ok(e.sugestoesIntervalos.length > 0);
});

test("equilíbrio parte de almoços todos juntos, reduz a falta de cobertura e preserva entrada, saída, duração e horas", () => {
  const s = empresa(6, { minimo: 4 }), c = converter(s, op), config = c.proposta.config;
  const juntos = structuredClone(config.escalaGerada);
  for (const r of juntos.resultado) for (const d of r.dias) if (trabalhando(d) && Number.isFinite(d.intervaloInicioMin)) {
    Object.assign(d, { intervaloInicioMin: 720, intervaloFimMin: 780, ajusteManual: false });
    if (d.jornadaAplicada) Object.assign(d.jornadaAplicada, { intInicio: "12:00", intFim: "13:00" });
  }
  delete juntos.sugestoesIntervalos;
  const faltas = (esc) => cobertura(config, esc.resultado).lacunas.reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0);
  const depois = equilibrar(config, juntos);
  assert.ok(faltas(depois) < faltas(juntos), `${faltas(depois)} < ${faltas(juntos)}`);
  juntos.resultado.forEach((r, i) => r.dias.forEach((d, j) => {
    const n = depois.resultado[i].dias[j];
    for (const k of ["status", "entradaMin", "saidaMin", "intervaloMin", "horas"]) assert.equal(n[k], d[k], `${d.data} ${k}`);
  }));
  assert.ok(depois.sugestoesIntervalos.length > 0);
  assert.ok(depois.sugestoesIntervalos.every((a) => a.antes[0] === 720 && a.depois[0] !== 720));
});

test("a lei vem antes do equilíbrio: sem janela para espalhar, os almoços não saem do horário permitido", () => {
  const e = converter(empresa(4, { janela: ["12:00", "12:15"] }), op).proposta.config.escalaGerada;
  for (const dias of porData(e).values())
    for (const d of dias) assert.ok(d.intervaloInicioMin >= 720 && d.intervaloInicioMin <= 735);
});

test("cada pessoa mantém o mesmo almoço no mesmo turno e dia da semana quando isso já equilibra a função", () => {
  const e = converter(empresa(4), op).proposta.config.escalaGerada;
  for (const r of e.resultado) {
    const porTurno = new Map();
    for (const d of r.dias.filter(trabalhando)) {
      const k = [d.weekday, d.entradaMin, d.saidaMin].join("|");
      porTurno.set(k, new Set([...(porTurno.get(k) || []), d.intervaloInicioMin]));
    }
    // A rotação das folgas muda quem trabalha em cada data; o ajuste fino por data é exceção.
    const variacoes = [...porTurno.values()].filter((s) => s.size > 1).length;
    assert.ok(variacoes <= Math.ceil(porTurno.size / 2), `${r.colaborador.nome}: almoço muda demais entre semanas`);
  }
});

test("padrão fixo: o horário equilibrado se repete no mesmo dia da semana", () => {
  const c = converter(empresa(4, { modelo: "fixa" }), { ...op, folgas: "fim_semana" }), e = c.proposta.config.escalaGerada;
  for (const r of e.resultado) {
    const porDia = new Map();
    for (const d of r.dias.filter(trabalhando)) porDia.set(d.weekday, new Set([...(porDia.get(d.weekday) || []), d.intervaloInicioMin]));
    for (const [w, s] of porDia) assert.equal(s.size, 1, `${r.colaborador.nome} dia ${w}`);
  }
  for (const [data, dias] of porData(e)) assert.ok(maxPausaSimultanea(dias) <= Math.ceil(dias.length / 4), data);
});

test("equipe grande: equilíbrio é rápido e espalha os almoços", () => {
  const t = Date.now();
  const e = converter(empresa(30, { minimo: 15 }), op).proposta.config.escalaGerada;
  assert.ok(Date.now() - t < 20000);
  for (const [data, dias] of porData(e)) assert.ok(maxPausaSimultanea(dias) <= Math.ceil(dias.length / 4) + 1, data);
});

test("revezamento quinzenal: cada função dividida igualmente entre os sábados, mesmo com cadastro intercalado", () => {
  for (const [caixas, repositores, periodo] of [[12, 6, "2027-02"], [7, 3, "2027-01"], [5, 4, "2027-02"]]) {
    const s = base(new Date(2026, 10, 1));
    const lista = [];
    for (let i = 0; i < Math.max(caixas, repositores); i++) {
      if (i < caixas) lista.push("Caixa");
      if (i < repositores) lista.push("Repositor");
    }
    s.colaboradores = lista.map((cargo, i) => ({ id: i + 1, nome: `${cargo} ${i + 1}`, sexo: i % 2 ? "feminino" : "masculino", cargo, horasSemana: 44 }));
    s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
    s.horarioPorDia = true;
    s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "08:00", intInicio: "", intFim: "", saida: "12:00" } : { ...s.jornada }]));
    s.diasTrabalho = [1, 2, 3, 4, 5, 6];
    s.folgaDiasPermitidos = [1, 2, 3, 4, 5, 6];
    s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
    const e = converter(s, { periodo, fase: "automatico", folgas: "quinzenal" }).proposta.config.escalaGerada;
    const sabados = [...new Set(e.resultado.flatMap((r) => r.dias.filter((d) => d.weekday === 6 && d.data.startsWith(periodo)).map((d) => d.data)))];
    for (const funcao of ["Caixa", "Repositor"]) {
      const pessoas = e.resultado.filter((r) => r.colaborador.cargo === funcao);
      const contagem = sabados.map((sd) => pessoas.filter((r) => trabalhando(r.dias.find((d) => d.data === sd))).length);
      assert.ok(Math.max(...contagem) - Math.min(...contagem) <= 1, `${funcao} ${caixas}/${repositores}: ${contagem.join("/")}`);
      // Folgas em dia útil das semanas com sábado espalhadas pelos dias da semana.
      const porData = new Map();
      for (const r of pessoas) for (const d of r.dias) if (d.weekday >= 1 && d.weekday <= 5 && d.status === "F" && !d.feriado) porData.set(d.data, (porData.get(d.data) || 0) + 1);
      assert.ok(Math.max(0, ...porData.values()) <= Math.ceil(pessoas.length / 2 / 5), `${funcao}: folgas úteis concentradas`);
    }
  }
});

function lojaComTurnos({ acordo = false } = {}) {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44, turnoFixo: i < 2 ? "A" : "B" }));
  s.jornada = { entrada: "07:30", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.horarioPorDia = true;
  s.jornadaPorDia = Object.fromEntries([1, 2, 3, 4, 5, 6].map((d) => [d, d === 6 ? { entrada: "07:30", intInicio: "", intFim: "", saida: "13:30" } : { ...s.jornada }]));
  s.diasTrabalho = [1, 2, 3, 4, 5, 6];
  s.folgaDiasPermitidos = [1, 2, 3, 4, 5];
  s.turnosRevezamento = true;
  s.entradaTurnoB = "08:00";
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  if (acordo) { s.instrumentoCompensacao = "acordo_individual"; s.acordoIndividual = { compensacao: true, limiteDiario: 10 }; }
  return s;
}

test("janela de almoço 11h–14h: o primeiro almoço abre a janela e todos começam na grade de 15 min", () => {
  for (const s of [empresa(4, { janela: ["11:00", "14:00"] }), lojaComTurnos()]) {
    const e = converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
    const inicios = e.resultado.flatMap((r) => r.dias.filter((d) => trabalhando(d) && d.horas > 6).map((d) => d.intervaloInicioMin));
    assert.ok(inicios.includes(660), "algum almoço às 11:00");
    assert.ok(inicios.every((m) => m % 15 === 0 && m >= 660 && m <= 840), [...new Set(inicios)].map((m) => m / 60).join(","));
    // Quatro almoços de 1h na janela: 11h, 12h, 13h e 14h, sem sobreposição.
    assert.deepEqual([...new Set(inicios)].sort((a, b) => a - b), [660, 720, 780, 840]);
  }
});

test("o almoço de cada pessoa é o mesmo em todos os dias do turno: a folga de um colega não muda o horário", () => {
  for (const s of [lojaComTurnos(), lojaComTurnos({ acordo: true })]) {
    const e = converter(s, { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
    for (const r of e.resultado) {
      const inicios = new Set(r.dias.filter((d) => trabalhando(d) && d.horas > 6).map((d) => d.intervaloInicioMin));
      assert.equal(inicios.size, 1, `${r.colaborador.nome}: ${[...inicios].map((m) => m / 60).join(",")}`);
    }
  }
});
