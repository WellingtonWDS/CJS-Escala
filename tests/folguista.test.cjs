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
const FOLGUISTA = { funcao: "Folguista", folguista: true, funcoes: ["Caixa", "Repositor"], horasSemana: 40 };

test("folguista cobre as folgas da equipe e reduz as horas descobertas", () => {
  const s = empresa();
  const sem = converter(s, op), com = converter(s, { ...op, contratacoes: [FOLGUISTA] });
  assert.ok(faltas(com) < faltas(sem), `${faltas(com)} < ${faltas(sem)}`);
  const r = com.proposta.config.escalaGerada.resultado.find((x) => x.colaborador.folguista);
  assert.ok(r && r.colaborador.aContratar);
  assert.equal(r.colaborador.cargo, folg.FUNCAO_FOLGUISTA);
  assert.deepEqual(r.colaborador.funcoesHabilitadas, ["Caixa", "Repositor"]);
  const dias = r.dias.filter(trabalha);
  assert.ok(dias.length > 0);
  for (const d of dias) assert.ok(["Caixa", "Repositor"].includes(d.funcaoAlocada), `${d.data}: ${d.funcaoAlocada}`);
  // Nos dias em que trabalha, cobre a função de quem está de folga quando isso falta.
  const equipe = com.proposta.config.escalaGerada.resultado.filter((x) => !x.colaborador.folguista);
  const dia = dias.find((d) => equipe.some((x) => x.colaborador.cargo === "Caixa" && !trabalha(x.dias.find((y) => y.data === d.data))));
  assert.equal(dia.funcaoAlocada, "Caixa");
});

test("folguista aparece entre os contratados, com as funções que cobre", () => {
  const com = converter(empresa(), { ...op, contratacoes: [FOLGUISTA] });
  const x = com.comparacao.contratados.find((y) => y.folguista);
  assert.ok(x);
  assert.deepEqual(x.funcoes, ["Caixa", "Repositor"]);
  assert.match(textos.descricaoContratado(x), /Folguista \(40h, cobre Caixa, Repositor nas folgas\)/);
  assert.match(textos.textoContratacao(com.comparacao), /Folguista/);
});

test("folguista só cobre as funções marcadas e ignora funções que não existem na equipe", () => {
  const com = converter(empresa(), { ...op, contratacoes: [{ ...FOLGUISTA, funcoes: ["Caixa", "Gerente"] }] });
  const r = com.proposta.config.escalaGerada.resultado.find((x) => x.colaborador.folguista);
  assert.deepEqual(r.colaborador.funcoesHabilitadas, ["Caixa"]);
  for (const d of r.dias.filter(trabalha)) assert.equal(d.funcaoAlocada, "Caixa");
});

test("colaboradorFolguista limita a carga e remove funções repetidas", () => {
  const c = folg.colaboradorFolguista({ id: 9, indice: 2, horasSemana: 60, funcoes: ["Caixa", "Caixa"] });
  assert.equal(c.horasSemana, 44);
  assert.deepEqual(c.funcoesHabilitadas, ["Caixa"]);
  assert.equal(c.nome, "A contratar 2 — Folguista");
  assert.ok(folg.ehFolguista(c));
});

test("folguista divide o dia entre funções para cobrir o almoço de cada uma, com os almoços coordenados", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const s = criarCenariosSegmentos()[0].drafts[2].state; // 1 Atendente + 1 Caixa, mínimo 1 em cada
  const op2 = { ...s.destinoConversao, contratacoes: [] };
  const sem = converter(s, op2);
  const com = converter(s, { ...op2, contratacoes: [{ funcao: "Folguista", folguista: true, funcoes: ["Atendente", "Caixa"], horasSemana: 42 }] });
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
  // Folguista trabalha aos sábados, quando a equipe folga.
  assert.ok(r.dias.some((d) => d.weekday === 6 && trabalha(d)));
});

test("PDF do empregador: seção do folguista com dias, funções por trecho e quem ele cobre", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const { prepararRelatorio } = await import("../assets/js/export/relatorio.js");
  const { criarPdf } = await import("../assets/js/export/pdf.js");
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  const s = criarCenariosSegmentos()[0].drafts[2].state;
  s.destinoConversao = { ...s.destinoConversao, contratacoes: [{ funcao: "Folguista", folguista: true, funcoes: ["Atendente", "Caixa"], horasSemana: 42 }] };
  s.conversao = converter(s, s.destinoConversao);
  const rel = prepararRelatorio(s, { proposta: true, empresa: "Empresa Exemplo" });
  assert.equal(rel.folguistas.length, 1);
  const f = rel.folguistas[0];
  assert.ok(f.diasTrabalhados > 0 && f.horasPorFuncao.length === 2);
  assert.ok(f.dias.some((d) => d.cobre.some((t) => /^almoço de /.test(t))));
  assert.ok(f.dias.some((d) => d.cobre.some((t) => /^folga de /.test(t))));
  const bytes = await criarPdf(rel, rel.pessoas, { libs: { jsPDF, autoTable }, empregador: true });
  const t = [...Buffer.from(bytes).toString("latin1").matchAll(/\((.*?)\) Tj|\[\((.*?)\)\]/g)].map((m) => m[1] || m[2]).join(" | ");
  assert.match(t, /onde e quando cobre a equipe/);
  assert.match(t, /Fun\S+ em cada trecho/);
  assert.match(t, /almo\S+o de Atendente Demo 01/);
});
