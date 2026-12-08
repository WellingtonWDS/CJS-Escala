const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, cobertura, folg, textos;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ analisarCobertura: cobertura } = await import("../assets/js/domain/cobertura.js"));
  folg = await import("../assets/js/domain/folguista.js");
  textos = await import("../assets/js/shared/resultado-proposta.js");
});
const op = { periodo: "2027-02", fase: "automatico", folgas: "distribuir" };
const trabalha = (d) => ["T", "FE"].includes(d.status);
function empresa() {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = [
    ...[1, 2, 3].map((i) => ({ id: i, nome: `Caixa ${i}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44 })),
    ...[4, 5].map((i) => ({ id: i, nome: `Repositor ${i}`, sexo: "masculino", cargo: "Repositor", horasSemana: 44 })),
  ];
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "17:00" };
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  s.coberturaAtiva = true;
  s.demandasCobertura = [
    { id: 1, funcao: "Caixa", inicio: "09:00", fim: "16:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
    { id: 2, funcao: "Repositor", inicio: "09:00", fim: "16:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
  ];
  return s;
}
const faltas = (c) => cobertura(c.proposta.config, c.proposta.config.escalaGerada.resultado).lacunas.reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0);
const FOLGUISTA = { funcao: "Folguista", folguista: true, funcoes: ["Caixa", "Repositor"] };
const semana = (data) => Math.floor((Date.parse(`${data}T00:00:00Z`) / 864e5 + 3) / 7);

test("folguista intermitente: convocado só onde falta, sem carga fixa, e reduz as horas descobertas", () => {
  const s = empresa();
  const sem = converter(s, op), com = converter(s, { ...op, contratacoes: [FOLGUISTA] });
  assert.ok(faltas(com) < faltas(sem), `${faltas(com)} < ${faltas(sem)}`);
  const e = com.proposta.config.escalaGerada;
  const r = e.resultado.find((x) => x.colaborador.folguista);
  assert.ok(r && r.colaborador.aContratar && r.colaborador.intermitente);
  assert.equal(r.colaborador.cargo, folg.FUNCAO_FOLGUISTA);
  assert.deepEqual(r.colaborador.funcoesHabilitadas, ["Caixa", "Repositor"]);
  const dias = r.dias.filter(trabalha);
  assert.ok(dias.length > 0);
  for (const d of dias) {
    assert.ok(["Caixa", "Repositor"].includes(d.funcaoAlocada), `${d.data}: ${d.funcaoAlocada}`);
    assert.ok(d.convocado && d.horas <= 10 + 1e-9, `${d.data}: ${d.horas}h`);
  }
  assert.ok(r.dias.filter((d) => !trabalha(d)).every((d) => d.naoConvocado));
  // Limites semanais: horas da fase e dois repousos (5×2).
  const porSemana = new Map();
  for (const d of dias) {
    const k = semana(d.data), v = porSemana.get(k) || { horas: 0, dias: 0, limite: d.limiteSemanal || 44 };
    v.horas += d.horas; v.dias++; porSemana.set(k, v);
  }
  for (const v of porSemana.values()) assert.ok(v.horas <= v.limite + 1e-9 && v.dias <= 5, JSON.stringify(v));
  // Sem erros legais nem cobrança de carga semanal para ele.
  const issues = e.validacoes.find((v) => v.colaborador.folguista).issues;
  assert.deepEqual(issues.filter((i) => i.severidade === "erro"), []);
  assert.ok(!issues.some((i) => i.tipo === "JORNADA_CONTRATUAL"));
  assert.equal(com.comparacao.pessoas.find((p) => p.id === r.colaborador.id).deficits, 0);
  // Não é convocado onde a equipe já cobre: há dias sem convocação.
  assert.ok(r.dias.some((d) => d.naoConvocado && d.data.startsWith("2027-02") && d.weekday >= 1 && d.weekday <= 6));
});

test("folguista aparece entre os contratados como intermitente, com horas e dias convocados", () => {
  const com = converter(empresa(), { ...op, contratacoes: [FOLGUISTA] });
  const x = com.comparacao.contratados.find((y) => y.folguista);
  assert.ok(x && x.intermitente);
  assert.deepEqual(x.funcoes, ["Caixa", "Repositor"]);
  assert.ok(x.diasConvocados > 0 && x.horasConvocadas > 0);
  assert.match(textos.descricaoContratado(x), /Folguista \(intermitente, cobre Caixa e Repositor; \d+h(\d\d)? convocadas em \d+ dias no mês\)/);
  assert.match(textos.textoContratacao(com.comparacao), /Folguista \(intermitente/);
});

test("folguista só cobre as funções marcadas e ignora funções que não existem na equipe", () => {
  const com = converter(empresa(), { ...op, contratacoes: [{ ...FOLGUISTA, funcoes: ["Caixa", "Gerente"] }] });
  const r = com.proposta.config.escalaGerada.resultado.find((x) => x.colaborador.folguista);
  assert.deepEqual(r.colaborador.funcoesHabilitadas, ["Caixa"]);
  for (const d of r.dias.filter(trabalha)) assert.equal(d.funcaoAlocada, "Caixa");
});

test("colaboradorFolguista: intermitente, sem carga fixa, sem funções repetidas", () => {
  const c = folg.colaboradorFolguista({ id: 9, indice: 2, funcoes: ["Caixa", "Caixa"] });
  assert.equal(c.horasSemana, 44);
  assert.ok(c.intermitente);
  assert.deepEqual(c.funcoesHabilitadas, ["Caixa"]);
  assert.equal(c.nome, "A contratar 2 — Folguista");
  assert.ok(folg.ehFolguista(c));
});

test("convocação de dia inteiro: até 10h, com as horas além de 8h informadas como extras", () => {
  const s = base(new Date(2026, 10, 1));
  s.colaboradores = [{ id: 1, nome: "Caixa 1", sexo: "feminino", cargo: "Caixa", horasSemana: 44 }];
  s.jornada = { entrada: "07:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  s.coberturaAtiva = true;
  s.demandasCobertura = [{ id: 1, funcao: "Caixa", inicio: "07:00", fim: "18:00", minimo: 1, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false }];
  const com = converter(s, { ...op, contratacoes: [{ funcao: "Folguista", folguista: true, funcoes: ["Caixa"] }] });
  const e = com.proposta.config.escalaGerada, r = e.resultado.find((x) => x.colaborador.folguista);
  const longos = r.dias.filter((d) => trabalha(d) && d.horas > 8);
  assert.ok(longos.length > 0, "algum dia de folga da equipe coberto com mais de 8h");
  for (const d of longos) assert.ok(d.horas <= 10 + 1e-9 && d.intervaloMin >= 60);
  const issues = e.validacoes.find((v) => v.colaborador.folguista).issues;
  assert.ok(issues.some((i) => i.tipo === "HORA_EXTRA_INTERMITENTE" && i.severidade === "info"));
  assert.deepEqual(issues.filter((i) => i.severidade === "erro"), []);
});

test("folguista divide o dia entre funções para cobrir o almoço de cada uma, com os almoços coordenados", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const s = criarCenariosSegmentos()[0].drafts[2].state; // 1 Atendente + 1 Caixa, mínimo 1 em cada
  const op2 = { ...s.destinoConversao, contratacoes: [] };
  const sem = converter(s, op2);
  const com = converter(s, { ...op2, contratacoes: [{ funcao: "Folguista", folguista: true, funcoes: ["Atendente", "Caixa"] }] });
  assert.ok(faltas(com) < faltas(sem) / 2, `${faltas(com)} < ${faltas(sem)} / 2`);
  const e = com.proposta.config.escalaGerada;
  const r = e.resultado.find((x) => x.colaborador.folguista);
  const divididos = r.dias.filter((d) => trabalha(d) && d.alocacoesFuncao?.length);
  assert.ok(divididos.length > 0, "algum dia com duas funções");
  for (const d of divididos) {
    const funcoes = new Set([d.funcaoAlocada, ...d.alocacoesFuncao.map((a) => a.funcao)]);
    assert.deepEqual([...funcoes].sort(), ["Atendente", "Caixa"]);
    for (const a of d.alocacoesFuncao) assert.ok(a.fimMin - a.inicioMin >= 30 && a.inicioMin >= d.entradaMin && a.fimMin <= d.saidaMin);
  }
  // Almoços coordenados e legais: sem erros de validação.
  assert.deepEqual(e.validacoes.flatMap((v) => v.issues.filter((i) => i.severidade === "erro")), []);
  // Convocado aos sábados, quando a equipe folga, e em turnos curtos nos dias úteis.
  assert.ok(r.dias.some((d) => d.weekday === 6 && trabalha(d)));
  assert.ok(r.dias.some((d) => d.weekday >= 1 && d.weekday <= 5 && trabalha(d) && d.horas <= 4));
});

test("PDF do empregador: seção do folguista com dias, funções por trecho e quem ele cobre", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const { prepararRelatorio } = await import("../assets/js/export/relatorio.js");
  const { criarPdf } = await import("../assets/js/export/pdf.js");
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const s = criarCenariosSegmentos()[0].drafts[2].state;
  s.destinoConversao = { ...s.destinoConversao, contratacoes: [{ funcao: "Folguista", folguista: true, funcoes: ["Atendente", "Caixa"] }] };
  s.conversao = converter(s, s.destinoConversao);
  const rel = prepararRelatorio(s, { proposta: true, empresa: "Empresa Exemplo" });
  assert.equal(rel.folguistas.length, 1);
  const f = rel.folguistas[0];
  assert.ok(f.diasTrabalhados > 0 && f.horasPorFuncao.length === 2);
  assert.ok(f.dias.some((d) => d.cobre.some((t) => /^almoço de /.test(t))));
  assert.ok(f.dias.some((d) => d.cobre.some((t) => /^folga de /.test(t))));
  const bytes = await criarPdf(rel, rel.pessoas, { libs: { jsPDF, autoTable }, empregador: true });
  const t = [...Buffer.from(bytes).toString("latin1").matchAll(/\((.*?)\) Tj|\[\((.*?)\)\]/g)].map((m) => m[1] || m[2]).join(" | ");
  assert.match(t, /convoca\S+es para cobrir a equipe/);
  assert.match(t, /N\S+o convocado/);
  assert.match(t, /Fun\S+ em cada trecho/);
  assert.match(t, /almo\S+o de Atendente Demo 01/);
});

/* Dois folguistas não folgam no mesmo dia quando há lacuna nas funções deles: um dos
 * dois é convocado (troca por um dia da semana em que o outro já trabalha). */
test("dois folguistas: em dia com lacuna, ao menos um é convocado", () => {
  for (const [caixas, minimoCaixa, repositores] of [[3, 4, 1], [6, 4, 2]]) {
    const s = base(new Date(2026, 10, 1));
    const todos = [0, 1, 2, 3, 4, 5, 6];
    s.colaboradores = [
      ...Array.from({ length: caixas }, (_, i) => ({ id: i + 1, nome: `Caixa ${i + 1}`, sexo: i % 2 ? "masculino" : "feminino", cargo: "Caixa", horasSemana: 44 })),
      ...Array.from({ length: repositores }, (_, i) => ({ id: 100 + i, nome: `Repositor ${i + 1}`, sexo: "masculino", cargo: "Repositor", horasSemana: 44 })),
    ];
    s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "17:00" };
    s.diasTrabalho = todos;
    s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
    s.coberturaAtiva = true;
    s.demandasCobertura = [
      { id: 1, funcao: "Caixa", inicio: "08:00", fim: "17:00", minimo: minimoCaixa, diasSemana: todos, incluirFeriados: false },
      { id: 2, funcao: "Repositor", inicio: "08:00", fim: "17:00", minimo: 1, diasSemana: todos, incluirFeriados: false },
    ];
    const c = converter(s, { ...op, contratacoes: [FOLGUISTA, FOLGUISTA] });
    const e = c.proposta.config.escalaGerada;
    const fs = e.resultado.filter((r) => r.colaborador.folguista);
    assert.equal(fs.length, 2);
    const comLacuna = new Set(cobertura(c.proposta.config, e.resultado).lacunas.map((l) => l.data));
    for (const data of fs[0].dias.map((d) => d.data))
      if (comLacuna.has(data))
        assert.ok(fs.some((r) => trabalha(r.dias.find((d) => d.data === data))), `${caixas} caixas: ${data} com os dois folguistas de folga`);
    for (const r of fs) {
      const issues = e.validacoes.find((v) => v.colaborador.id === r.colaborador.id).issues;
      assert.deepEqual(issues.filter((i) => i.severidade === "erro"), []);
      // 5×2: no máximo cinco convocações por semana.
      const porSemana = new Map();
      for (const d of r.dias.filter(trabalha)) porSemana.set(semana(d.data), (porSemana.get(semana(d.data)) || 0) + 1);
      for (const n of porSemana.values()) assert.ok(n <= 5);
    }
  }
});
