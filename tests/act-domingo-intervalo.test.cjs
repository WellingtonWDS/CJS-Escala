const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let base, ec141, descanso, domain;
before(async () => {
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ec141 = await import("../assets/js/domain/ec141.js");
  descanso = await import("../assets/js/domain/descanso.js");
  ({ createDomain: domain } = await import("../assets/js/domain/index.js"));
});
function act(s, extra) {
  s.instrumentoCompensacao = "act_cct";
  Object.assign(s.instrumentoColetivo, { identificacao: "CCT de teste", inicio: "2026-01-01", fim: "2029-12-31", compativelEC141: true, ...extra });
  return s;
}
const s0 = () => { const s = base(new Date(2027, 0, 1)); s.ano = 2027; s.mes = 0; return s; };

test("ACT/CCT com intervalo reduzido: mínimo da convenção (30 a 59 min); sem ele, 1h", () => {
  assert.equal(ec141.intervaloMinimo(s0(), "2027-01-11"), 60);
  assert.equal(ec141.intervaloMinimo(act(s0(), { intervaloReduzido: true, intervaloReduzidoMin: 30 }), "2027-01-11"), 30);
  assert.equal(ec141.intervaloMinimo(act(s0(), { intervaloReduzido: true, intervaloReduzidoMin: 20 }), "2027-01-11"), 60, "abaixo de 30 min não vale");
  assert.equal(ec141.intervaloMinimo(act(s0(), { intervaloReduzido: false, intervaloReduzidoMin: 30 }), "2027-01-11"), 60);
});

test("validação: 8h com 30 min de intervalo é erro sem ACT/CCT e pendência com a redução da convenção", () => {
  const gerar = (s) => {
    s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "12:30", saida: "16:30" };
    const e = domain(s).gerarDadosEscala();
    return e.validacoes.flatMap((v) => v.issues);
  };
  const sem = gerar(s0());
  assert(sem.some((i) => i.tipo === "INTRAJORNADA" && i.severidade === "erro"));
  const com = gerar(act(s0(), { intervaloReduzido: true, intervaloReduzidoMin: 30 }));
  assert(!com.some((i) => i.tipo === "INTRAJORNADA"));
  assert(com.some((i) => i.tipo === "INTRAJORNADA_REDUZIDO" && i.severidade === "pendencia"));
});

test("ACT/CCT com a mesma regra dominical para homens e mulheres; no comércio, a lei (3 semanas) prevalece", () => {
  const mulher = { sexo: "feminino" }, homem = { sexo: "masculino" };
  const s = act(s0(), { domingoIgual: true, domingoSemanas: 4 });
  assert.equal(descanso.periodoDomingo(s0(), mulher), 2);
  assert.equal(descanso.periodoDomingo(s, mulher), 4);
  assert.equal(descanso.periodoDomingo(s, homem), 4);
  assert(!descanso.regrasDomingo(s, mulher).some((r) => r.tipo === "DOMINGO_MULHER"));
  const comercio = { ...s, atividadeComercio: true };
  assert.equal(descanso.periodoDomingo(comercio, mulher), 3);
  assert.equal(descanso.periodoDomingo(comercio, homem), 3);
  // ACT fora da vigência não vale.
  const vencido = act(s0(), { domingoIgual: true, domingoSemanas: 4, fim: "2026-06-30" });
  assert.equal(descanso.periodoDomingo(vencido, mulher), 2);
});
