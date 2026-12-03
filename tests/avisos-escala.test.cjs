const test = require("node:test");
const assert = require("node:assert/strict");

test("avisos agrupam datas mantendo textos, pessoas e todas as ocorrências", async () => {
  const { agruparAvisos, renderAvisosEscala } = await import("../assets/js/ui/avisos-escala.js");
  const rows = [
    { colaborador: { id: "a", nome: "Pessoa <A>" }, issues: [
      { tipo: "HORAS", severidade: "erro", mensagem: "2026-10-01: 10:00 acima de 8h" },
      { tipo: "HORAS", severidade: "erro", mensagem: "2026-10-02: 10:00 acima de 8h" },
      { tipo: "DOC", severidade: "pendencia", mensagem: "Confira ACT/CCT" },
    ] },
    { r: { colaborador: { id: "b", nome: "Pessoa B" } }, issues: [
      { tipo: "HORAS", severidade: "erro", mensagem: "2026-10-03: 10:00 acima de 8h" },
      { tipo: "HORAS", severidade: "erro", mensagem: "2026-10-04: 09:00 acima de 8h" },
    ] },
  ];
  const grupos = agruparAvisos(rows);
  assert.equal(grupos.length, 3);
  assert.equal(grupos[0].pessoas, 2);
  assert.equal(grupos[0].ocorrencias.length, 3);
  const erros = renderAvisosEscala(rows, { erros: true });
  assert.match(erros, /data-erros-escala open/);
  assert.match(erros, /4 incompatibilidade/);
  assert.match(erros, /03\/10\/2026: 10:00/);
  assert.doesNotMatch(erros, /\d{4}-\d{2}-\d{2}/, "datas exibidas em dd/mm/aaaa");
  assert.match(erros, /Pessoa &lt;A&gt;/);
  assert.doesNotMatch(erros, /Confira ACT\/CCT/);
  assert.match(renderAvisosEscala(rows), /Confira ACT\/CCT/);
  assert.equal(renderAvisosEscala([], { erros: true }), "");
  const { datasBR } = await import("../assets/js/shared/formatacao.js");
  const { renderDiagnosticoEquipe } = await import("../assets/js/ui/diagnostico-equipe.js");
  const diag = renderDiagnosticoEquipe({ status: "capacidade_insuficiente", avisos: [], grupos: [], limitacoes: [],
    provas: [{ mensagem: "Semana de 2027-01-04: demanda de 87:00 h-pessoa" }] });
  assert.match(diag, /Semana de 04\/01\/2027: demanda/);
  assert.equal(datasBR("2026-12-28: semana de 2026-12-28 a 2027-01-03; v1.2026-1"), "28/12/2026: semana de 28/12/2026 a 03/01/2027; v1.2026-1");
});
