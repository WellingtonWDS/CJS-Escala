const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let cenarios, converter, preparar, criarPdf, libs, ordenarQuadro;
before(async () => {
  ({ criarCenariosSegmentos: cenarios } = await import("../database/demo/segmentos.mjs"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ prepararRelatorio: preparar } = await import("../assets/js/export/relatorio.js"));
  ({ criarPdf } = await import("../assets/js/export/pdf.js"));
  ({ ordenarQuadro } = await import("../assets/js/export/pdf-quadro.js"));
  const { jsPDF } = await import("jspdf");
  const { autoTable } = await import("jspdf-autotable");
  libs = { jsPDF, autoTable };
});
const estado = (fixa) => {
  const s = cenarios().at(-1).drafts[0].state;
  if (fixa) Object.assign(s, { modeloEscala: "fixa", dataReferenciaFixa: "2026-12-16" });
  s.conversao = converter(s, s.destinoConversao);
  return s;
};
const textos = (bytes) => [...Buffer.from(bytes).toString("latin1").matchAll(/\((.*?)\) Tj|\[\((.*?)\)\]/g)].map((m) => m[1] || m[2]).join(" | ");

test("quadro da escala: uma célula por dia com horário, intervalo ou situação", () => {
  const rel = preparar(estado(false), { proposta: true, empresa: "Lanchonete" });
  const p = rel.pessoas[0];
  assert.equal(p.quadro.length, p.linhas.length);
  const trabalho = p.quadro.find((d) => d.trabalho);
  assert.match(trabalho.texto, /^\d{2}:\d{2}–\d{2}:\d{2}.*\nInt\. \d{2}:\d{2}–\d{2}:\d{2}$/);
  assert.ok(p.quadro.some((d) => !d.trabalho && d.texto === "Folga"));
});

test("PDF do quadro: semanas na escala dinâmica e padrão semanal na fixa", async () => {
  const dinamica = await criarPdf(preparar(estado(false), { proposta: true }), preparar(estado(false), { proposta: true }).pessoas, { libs, quadro: true });
  const t = textos(dinamica);
  assert.match(t, /Quadro da escala/);
  assert.match(t, /Semana de 04\/01 a 10\/01\/2027/);
  assert.match(t, /Seg 04\/01/);
  const relFixa = preparar(estado(true), { proposta: true });
  const fixa = textos(await criarPdf(relFixa, relFixa.pessoas, { libs, quadro: true }));
  assert.match(fixa, /Padr\\?\S*o semanal recorrente/);
  assert.doesNotMatch(fixa, /Semana de/);
  // Sem as seções do relatório do empregador.
  assert.doesNotMatch(fixa, /Carga semanal|Pontos de aten/);
});

test("quadro: ordem alfabética ou agrupado pela função principal", async () => {
  const pessoas = [{ nome: "Zélia", cargo: "Caixa" }, { nome: "ana", cargo: "Atendente" }, { nome: "Bruno", cargo: "Caixa" }, { nome: "Carla", cargo: "Atendente" }];
  assert.deepEqual(ordenarQuadro(pessoas).map((p) => p.nome), ["ana", "Bruno", "Carla", "Zélia"]);
  assert.deepEqual(ordenarQuadro(pessoas, "funcao").map((p) => p.nome), ["ana", "Carla", "Bruno", "Zélia"]);
  const rel = preparar(estado(false), { proposta: true });
  const t = textos(await criarPdf(rel, rel.pessoas, { libs, quadro: true, ordem: "funcao" }));
  assert.match(t, /agrupados pela fun/);
  // Título de cada grupo com a quantidade (parênteses escapados no PDF).
  assert.match(t, /Atendente \\\(4\\\) \| 1\. Atendente Demo 01/);
  assert.match(t, /Cozinheiro\\\(a\\\) \\\(4\\\) \| 5\. Cozinheira Demo 05/);
  assert.match(textos(await criarPdf(rel, rel.pessoas, { libs, quadro: true })), /em ordem alfab/);
});

test("quebras de página: uma função não fica dividida entre páginas (quadro e empregador)", async () => {
  const s = cenarios().find((e) => e.name.startsWith("Padaria")).drafts[0].state;
  s.conversao = converter(s, s.destinoConversao);
  const rel = preparar(s, { proposta: true });
  // Conteúdo de cada página (fluxos de conteúdo do PDF, na ordem das páginas).
  const paginas = (bytes) => Buffer.from(bytes).toString("latin1").split("endstream").filter((p) => / Tj|\] TJ/.test(p));
  const quadro = paginas(await criarPdf(rel, rel.pessoas, { libs, quadro: true, ordem: "funcao" }));
  for (const funcao of ["Atendente", "Padeiro"]) {
    const nomes = rel.pessoas.filter((p) => p.cargo === funcao).map((p) => p.nome);
    const comTitulo = quadro.filter((p) => p.includes(`${funcao} \\(${nomes.length}\\)`));
    assert(comTitulo.length >= 4, funcao);
    // Onde a função começa, todos os colaboradores dela estão na mesma página.
    for (const pagina of comTitulo) for (const nome of nomes) assert(pagina.includes(nome), `${funcao}: ${nome}`);
  }
  // Empregador: cada colaborador com todas as suas linhas na mesma página.
  const empregador = paginas(await criarPdf(rel, rel.pessoas, { libs, empregador: true }));
  // As páginas do resultado da proposta (antes e depois por colaborador) vêm antes da escala.
  const resumo = empregador.filter((p) => !/Antes e depois|NOVA ESCALA|Premissas e ajustes|Horas-pessoa descobertas por/.test(p))
    .filter((p) => /Atendente \\\(6\\\)|Padeiro \\\(6\\\)/.test(p) || /Demo \d+/.test(p));
  for (const p of rel.pessoas) {
    const comNome = resumo.slice(0, 3).filter((pg) => pg.includes(p.nome));
    assert(comNome.length <= 1, `${p.nome} dividido entre páginas`);
  }
});

test("quem pode ocupar mais de uma função: a função de cada dia aparece no quadro, no PDF e no CSV", async () => {
  const s = cenarios().at(-1).drafts[0].state;
  const cargos = [...new Set(s.colaboradores.map((c) => c.cargo).filter(Boolean))];
  assert.ok(cargos.length > 1, "cenário com mais de uma função");
  const alvo = s.colaboradores.find((c) => c.cargo === cargos[0]);
  alvo.funcoesHabilitadas = [cargos[1]];
  s.conversao = converter(s, s.destinoConversao);
  const rel = preparar(s, { proposta: true });
  const p = rel.pessoas.find((x) => x.id === alvo.id);
  assert.equal(p.variasFuncoes, true);
  const trabalhados = p.quadro.filter((d) => d.trabalho);
  assert.ok(trabalhados.length);
  const [a, b] = cargos.slice(0, 2).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  for (const d of trabalhados) assert.match(d.texto, new RegExp(`\\n(Função: (${a}|${b})|${a} \\d|${b} \\d)`), d.data);
  // Quem tem uma função só continua sem a linha (a função está no título do grupo).
  const outro = rel.pessoas.find((x) => !x.variasFuncoes);
  assert.ok(outro.quadro.filter((d) => d.trabalho).every((d) => !/Função/.test(d.texto)));
  const t = textos(await criarPdf(rel, rel.pessoas, { libs, quadro: true }));
  assert.match(t, /tem, em cada dia trabalhado, a fun/);
  assert.match(textos(await criarPdf(rel, rel.pessoas, { libs, empregador: true })), /no dia/);
  const { gerarCsv } = await import("../assets/js/export/csv.js");
  assert.match(gerarCsv(s.conversao.proposta.config), /Função alocada no dia/);
});
