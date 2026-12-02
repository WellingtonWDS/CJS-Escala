const { test } = require("node:test");
const assert = require("node:assert/strict");
test("exportação para o suporte: anonimiza sem mudar o cálculo e o estado volta a gerar a proposta", async () => {
  const { montarExportacao, anonimizarEstado, nomeArquivoSuporte, FORMATO_SUPORTE } = await import("../assets/js/ui/exportar-suporte.js");
  const { createDefaultState } = await import("../assets/js/state/store.js");
  const { converterEscala } = await import("../assets/js/domain/conversao.js");
  const s = createDefaultState(new Date(2026, 10, 1));
  s.colaboradores = [
    { id: 1, nome: "Ana", sexo: "feminino", cargo: "Caixa", horasSemana: 44, quadroDominio: { ativo: false, codigo: "55", ctps: "1234", serie: "001", linhasOriginais: ["55 Ana 1234"], semana: {} } },
    { id: 2, nome: "Mariana Souza", sexo: "feminino", cargo: "Caixa", horasSemana: 44, restricoes: { periodos: [{ tipo: "ferias", inicio: "2027-02-08", fim: "2027-02-12" }], diasIndisponiveis: [], folgasObrigatorias: [], horariosPermitidos: [] } },
    { id: 3, nome: "Bruno Lima", sexo: "masculino", cargo: "Repositor", horasSemana: 44 },
  ];
  s.empresaDominio = { nome: "Padaria Real Ltda", cnpj: "12.345.678/0001-90", endereco: "Rua das Flores, 10" };
  s.destinoConversao = { periodo: "2027-02", fase: "automatico", folgas: "distribuir" };
  s.conversao = converterEscala(s, s.destinoConversao);
  const pacote = montarExportacao(s, { agora: new Date("2026-12-02T12:00:00Z"), contexto: { empresa: "Padaria Real Ltda" } });
  assert.equal(pacote.formato, FORMATO_SUPORTE);
  assert.equal(pacote.anonimizado, true);
  assert.equal(nomeArquivoSuporte(pacote), "reescala-suporte-anonimizado-2026-12-02.json");
  const texto = JSON.stringify(pacote);
  for (const real of ["Mariana Souza", "Bruno Lima", "Padaria Real", "12.345.678/0001-90", "12345678000190", "Rua das Flores", "\"ctps\"", "\"serie\"", "linhasOriginais", "\"Ana\""])
    assert.ok(!texto.includes(real), `não deve conter ${real}`);
  assert.ok(texto.includes("Colaborador 02") && texto.includes("Empresa Exemplo"));
  // Nada do cálculo muda: funções, cargas, sexo, férias e a proposta.
  const e = pacote.estado;
  assert.deepEqual(e.colaboradores.map((c) => [c.cargo, c.horasSemana, c.sexo]), s.colaboradores.map((c) => [c.cargo, c.horasSemana, c.sexo]));
  assert.deepEqual(e.colaboradores[1].restricoes, s.colaboradores[1].restricoes);
  assert.equal(e.conversao.comparacao.status, s.conversao.comparacao.status);
  // O estado exportado gera a mesma proposta.
  const refeita = converterEscala(e, e.destinoConversao);
  assert.equal(refeita.comparacao.faltantesDepois, s.conversao.comparacao.faltantesDepois);
  // Sem anonimizar: dados reais e o contexto informado; sem resultados, nada gerado.
  const completo = montarExportacao(s, { anonimizar: false, incluirResultados: false, contexto: { empresa: "Padaria Real Ltda" } });
  assert.ok(JSON.stringify(completo).includes("Mariana Souza"));
  assert.equal(completo.contexto.empresa, "Padaria Real Ltda");
  assert.equal(completo.estado.conversao, null);
  assert.equal(completo.estado.escalaGerada, null);
  assert.equal(s.colaboradores[0].nome, "Ana", "não altera o preenchimento aberto");
  assert.equal(anonimizarEstado({ colaboradores: [{ nome: "Ana" }], obs: "Análise de Ana e Banana" }).obs, "Análise de Colaborador 01 e Banana");
});
