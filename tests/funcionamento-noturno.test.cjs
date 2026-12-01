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
