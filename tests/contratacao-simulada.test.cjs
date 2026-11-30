const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let cenarios, converter, montarTermos;
before(async () => {
  ({ criarCenariosSegmentos: cenarios } = await import("../database/demo/segmentos.mjs"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ montarTermosAditivos: montarTermos } = await import("../assets/js/export/termo-aditivo.js"));
});
const equipeReduzida = () => cenarios()[0].drafts[2].state; // Comércio — equipe reduzida: contratar

test("capacidade insuficiente sugere contratação por função, com carga e horário pelos horários descobertos", () => {
  const s = equipeReduzida();
  const c = converter(s, s.destinoConversao);
  assert.equal(c.comparacao.status, "insuficiente");
  // Descobertos: almoço de segunda a sexta (11:00–12:36) e o sábado inteiro (08:00–14:00).
  assert.deepEqual(c.comparacao.contratacaoSugerida.map((x) => [x.funcao, x.quantidade, x.horasSemana]).sort(), [["Atendente", 1, 21.75], ["Caixa", 1, 21.75]]);
  const sab = c.comparacao.contratacaoSugerida[0].horarios.find((h) => h.dia === 6);
  assert.deepEqual(sab, { dia: 6, entrada: "08:00", saida: "14:00" });
  assert(c.comparacao.contratacaoSugerida[0].horarios.filter((h) => h.dia >= 1 && h.dia <= 5).every((h) => h.entrada <= "11:00" && h.saida >= "12:36"));
  const resumo = c.comparacao.descobertoPorFuncao;
  assert.deepEqual(resumo.map((d) => d.funcao).sort(), ["Atendente", "Caixa"]);
  assert(resumo.every((d) => d.horasDescobertas > 0 && d.pico === 1));
  assert.deepEqual(c.comparacao.contratados, []);
});

test("contratação incluída: pessoas a contratar com horário e folgas na proposta, origem intacta", () => {
  const s = equipeReduzida();
  const sem = converter(s, s.destinoConversao);
  const contratacoes = sem.comparacao.contratacaoSugerida.map((x) => ({ funcao: x.funcao, horasSemana: x.horasSemana, horarios: x.horarios }));
  const c = converter(s, { ...s.destinoConversao, contratacoes });
  const novos = c.proposta.config.escalaGerada.resultado.filter((r) => r.colaborador.aContratar);
  assert.deepEqual(novos.map((r) => r.colaborador.nome), ["A contratar 1 — Atendente", "A contratar 2 — Caixa"]);
  assert.equal(c.origem.escala.resultado.length, s.colaboradores.length, "a escala atual não ganha ninguém");
  for (const r of novos) {
    const semana = r.dias.filter((d) => d.data >= "2027-01-11" && d.data <= "2027-01-17");
    assert.equal(semana.filter((d) => d.status === "T").length, 5);
    assert.equal(Math.round(semana.reduce((a, d) => a + d.horas, 0) * 100) / 100, 21.75);
    // Trabalha nos horários sugeridos (sábado 08:00–14:00, dias úteis em volta do almoço).
    const sabado = semana.find((d) => d.weekday === 6);
    if (sabado.status === "T") assert.deepEqual([sabado.entradaMin, sabado.saidaMin], [480, 840]);
  }
  assert.ok(c.comparacao.faltantesDepois < sem.comparacao.faltantesDepois / 4);
  assert.notEqual(c.comparacao.status, "insuficiente");
  assert.equal(c.comparacao.contratados.length, 2);
  // Termos aditivos só para quem já tem contrato.
  const termos = montarTermos({ ...s, conversao: c }).termos;
  assert.equal(termos.length, s.colaboradores.length);
});
