const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let base, converter, perfil;
before(async () => {
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ atualizarPerfilDominio: perfil } = await import("../assets/js/import/dominio.js"));
});
const J = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "16:20" };
const trabalha = (d) => ["T", "FE"].includes(d.status);
function importado(s, c, folga, jornada = J) {
  c.quadroDominio = { origem: "manual", codigo: `Q${c.id}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
    semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === folga ? { status: "folga" } : { status: "trabalho", jornada: { ...jornada } }])) };
  perfil(c, s);
}
function estado(permitidos, folgaAtual) {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, { diasTrabalho: [0, 1, 2, 3, 4, 5, 6], folgaDiasPermitidos: permitidos, folgaTipo: "rotativa", jornada: { ...J }, coberturaAtiva: false });
  s.colaboradores = [1, 2].map((id) => ({ id, nome: `Pessoa ${id}`, cargo: "Caixa", sexo: "masculino", horasSemana: 44 }));
  importado(s, s.colaboradores[1], folgaAtual);
  s.proximoId = 3;
  return s;
}
const folgas = (eg, id) => new Set(eg.resultado.find((r) => r.colaborador.id === id).dias
  .filter((d) => !trabalha(d) && !d.feriado && d.weekday !== 0).map((d) => d.weekday));

test("folga atual de horário importado fora dos dias permitidos não é mantida na proposta", () => {
  const eg = converter(estado([1, 3, 5], 2), { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
  const dias = folgas(eg, 2);
  assert.ok(!dias.has(2), "terça (folga atual, fora dos permitidos) vira dia de trabalho");
  assert.ok([...dias].every((d) => [1, 3, 5].includes(d)), `folgas em ${[...dias]}`);
  // O dia liberado usa o turno da própria pessoa.
  const terca = eg.resultado[1].dias.find((d) => d.weekday === 2 && trabalha(d));
  assert.equal(terca.entradaMin, 480);
});

test("folga atual em dia permitido continua como preferência", () => {
  const eg = converter(estado([1, 2, 3, 5], 2), { periodo: "2027-02", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
  const r = eg.resultado[1];
  assert.ok(r.dias.filter((d) => d.weekday === 2).every((d) => !trabalha(d)), "terça segue de folga");
});

test("turno noturno importado: a folga liberada usa o turno da madrugada, sem quebrar a interjornada", () => {
  const s = estado([0, 1, 2, 6], 3);
  importado(s, s.colaboradores[1], 3, { entrada: "23:00", intInicio: "", intFim: "", saida: "04:00" });
  s.colaboradores[1].horasSemana = 40;
  const r = converter(s, { periodo: "2027-07", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada.resultado[1];
  const dias = r.dias.filter(trabalha);
  assert.ok(dias.some((d) => d.weekday === 3));
  for (let i = 1; i < dias.length; i++) {
    const gap = (Date.parse(dias[i].data) - Date.parse(dias[i - 1].data)) / 60000 + dias[i].entradaMin - dias[i - 1].saidaMin;
    assert.ok(gap >= 660, `${dias[i - 1].data} → ${dias[i].data}: ${gap / 60}h`);
  }
});

test("comércio: domingo sem repouso por restrição e dia fechado explica o conflito; feriado não conta como repouso da restrição", () => {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, { diasTrabalho: [0, 2, 3, 4, 5, 6], folgaDiasPermitidos: [0, 2, 6], folgaTipo: "rotativa", atividadeComercio: true, jornada: { ...J }, coberturaAtiva: false });
  s.colaboradores = [1, 2, 3].map((id) => ({ id, nome: `Pessoa ${id}`, cargo: "Caixa", sexo: "masculino", horasSemana: 44 }));
  s.colaboradores[2].restricoes = { diasIndisponiveis: [6] };
  s.proximoId = 4;
  const eg = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
  const issues = eg.validacoes.find((v) => v.colaborador.id === 3).issues;
  const domingo = issues.find((i) => i.tipo === "DOMINGO_COMERCIO");
  assert.ok(domingo, "o erro do domingo continua");
  assert.match(domingo.mensagem, /Conflito: .*restrição individual \(sábado\).*dia sem expediente \(segunda\)/);
  // Semana de 01/01 (feriado na sexta): o feriado não vira "restrição inviável".
  assert.ok(!issues.some((i) => i.tipo === "RESTRICOES_INVIAVEIS"), issues.filter((i) => i.tipo === "RESTRICOES_INVIAVEIS").map((i) => i.mensagem).join(" | "));
});

test("comércio: folga atual permitida é preferência e cede ao domingo de repouso legal", () => {
  const s = estado([0, 1, 3, 6], 3);
  s.atividadeComercio = true;
  const c = s.colaboradores[1];
  c.restricoes = { diasIndisponiveis: [1] };
  const eg = converter(s, { periodo: "2027-03", fase: "automatico", folgas: "distribuir" }).proposta.config.escalaGerada;
  const issues = eg.validacoes.find((v) => v.colaborador.id === 2).issues;
  assert.ok(!issues.some((i) => i.tipo === "DOMINGO_COMERCIO"), "há domingo de repouso a cada 3 semanas");
  const quartas = eg.resultado[1].dias.filter((d) => d.weekday === 3);
  assert.ok(quartas.filter((d) => !trabalha(d)).length > quartas.length / 2, "a quarta (folga atual) segue de folga na maioria das semanas");
});
