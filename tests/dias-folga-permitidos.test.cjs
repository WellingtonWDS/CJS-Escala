const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, perfil, buscar, aplicar;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ atualizarPerfilDominio: perfil } = await import("../assets/js/import/dominio.js"));
  ({ buscarAjustesCobertura: buscar, aplicarAjustesCobertura: aplicar } = await import("../assets/js/domain/ajustes-cobertura.js"));
});
const E = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
const SAB = { entrada: "08:00", intInicio: "", intFim: "", saida: "12:00" };
/** Quatro pessoas com horário importado (segunda a sábado, domingo de folga). */
function estado(folgaTipo, folgaDiasPermitidos, importado = true) {
  const s = base(new Date(2026, 10, 1));
  Object.assign(s, { jornada: E, horarioPorDia: true, jornadaPorDia: { ...Object.fromEntries([1, 2, 3, 4, 5].map((d) => [d, { ...E }])), 6: SAB },
    diasTrabalho: [1, 2, 3, 4, 5, 6], folgaTipo, folgaDiasPermitidos, coberturaAtiva: true,
    demandasCobertura: [{ id: 1, funcao: "Caixa", inicio: "08:00", fim: "18:00", minimo: 3, diasSemana: [1, 2, 3, 4, 5], incluirFeriados: false },
      { id: 2, funcao: "Caixa", inicio: "08:00", fim: "12:00", minimo: 2, diasSemana: [6], incluirFeriados: false }] });
  s.colaboradores = [1, 2, 3, 4].map((i) => {
    const c = { id: i, nome: `P${i}`, cargo: "Caixa", sexo: "feminino", horasSemana: 44 };
    if (importado) {
      c.quadroDominio = { origem: "manual", codigo: `X${i}`, ativo: true, tipo: "semanal", cargaConfirmada: true, ciclo: {}, pendencias: [], linhasOriginais: [],
        semana: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, d === 0 ? { status: "folga" } : { status: "trabalho", jornada: d === 6 ? { ...SAB } : { ...E } }])) };
      perfil(c, s);
    }
    return c;
  });
  s.proximoId = 5;
  return s;
}
/** Folgas fora dos dias marcados (ignorando domingo fechado e feriados). */
const fora = (resultado, permitidos) => resultado.flatMap((r) => r.dias.filter((d) =>
  d.data.startsWith("2027-01") && d.status === "F" && !d.feriado && d.weekday !== 0 && !permitidos.includes(d.weekday)).map((d) => d.data));

for (const importado of [true, false])
  test(`dias permitidos para rotação valem na proposta e na busca de ajustes (${importado ? "horário importado" : "horário da empresa"})`, () => {
    const s = estado("rotativa", [2, 3], importado);
    const cfg = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
    assert.deepEqual(fora(cfg.escalaGerada.resultado, [2, 3]), []);
    assert(Object.values(cfg.planoFolgasConversao).every((p) => p.every((d) => [2, 3].includes(d))));
    const plano = buscar(cfg, { agora: () => 0, limiteTentativas: 300 });
    const final = plano.alteracoes.length ? aplicar(cfg, JSON.parse(JSON.stringify(plano))).resultado : cfg.escalaGerada.resultado;
    assert.deepEqual(fora(final, [2, 3]), []);
  });

test("folga fixa: dias marcados suficientes restringem a nova folga; só o domingo deixa livre", () => {
  const restrita = converter(estado("fixa", [0, 4]), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
  assert.deepEqual(fora(restrita.escalaGerada.resultado, [4]), []);
  assert.deepEqual(restrita.diasFolgaProposta, [4]);
  const livre = converter(estado("fixa", [0]), { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
  assert.equal(livre.diasFolgaProposta, null);
});

test("lanchonete: segunda fechada, rotação só terça a quinta; domingo só pela regra legal", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const cen = criarCenariosSegmentos().find((c) => /lanchonete/i.test(c.drafts[0].title));
  for (const [i, comercio] of [[0, false], [1, true]]) {
    const s = structuredClone(cen.drafts[i].state);
    Object.assign(s, { folgaTipo: "rotativa", folgaDiasPermitidos: [2, 3, 4] });
    const cfg = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
    const conferir = (resultado) => {
      for (const r of resultado) {
        const dias = r.dias.filter((d) => d.data.startsWith("2027-01") && !d.feriado);
        // Folgas só na segunda (fechada), terça a quinta e, pela lei, no domingo.
        assert(dias.filter((d) => d.status === "F").every((d) => [0, 1, 2, 3, 4].includes(d.weekday)), r.colaborador.nome);
        const domingos = dias.filter((d) => d.weekday === 0 && d.status === "F").length;
        // Janeiro/2027 tem 5 domingos: empregadas a cada 2 semanas; no comércio, todos a cada 3.
        if (r.colaborador.sexo === "feminino") assert(domingos >= 2, `${r.colaborador.nome}: ${domingos}`);
        else assert(domingos >= (comercio ? 1 : 1) && domingos <= 2, `${r.colaborador.nome}: ${domingos}`);
      }
    };
    conferir(cfg.escalaGerada.resultado);
    const plano = buscar(cfg, { agora: () => 0, limiteTentativas: 200 });
    if (plano.alteracoes.length) conferir(aplicar(cfg, JSON.parse(JSON.stringify(plano))).resultado);
  }
});

test("domingos de repouso diluídos dentro de cada função, sem concentrar folgas num domingo", async () => {
  const { criarCenariosSegmentos } = await import("../database/demo/segmentos.mjs");
  const { sequenciasDomingo } = await import("../assets/js/domain/descanso.js");
  const cen = criarCenariosSegmentos().find((c) => /lanchonete/i.test(c.drafts[0].title));
  const s = structuredClone(cen.drafts[1].state); // marcada como comércio: domingo a cada 3 semanas
  Object.assign(s, { folgaTipo: "rotativa", folgaDiasPermitidos: [2, 3, 4] });
  // Seis motoboys em posições da lista geral que antes coincidiam no mesmo domingo.
  const outros = s.colaboradores.splice(0), modelo = structuredClone(outros[1]);
  for (let i = 0; i < 6; i++) {
    s.colaboradores.push({ ...structuredClone(modelo), id: 100 + i, nome: `Motoboy ${i + 1}`, cargo: "Motoboy", sexo: "masculino" });
    s.colaboradores.push(...outros.splice(0, 2));
  }
  s.colaboradores.push(...outros);
  const cfg = converter(s, { periodo: "2027-01", fase: "automatico", folgas: "distribuir" }).proposta.config;
  const res = cfg.escalaGerada.resultado;
  const domingos = [...new Set(res[0].dias.filter((d) => d.weekday === 0 && d.data.startsWith("2027-01")).map((d) => d.data))];
  for (const funcao of ["Motoboy", "Atendente"]) {
    const grupo = res.filter((r) => r.colaborador.cargo === funcao);
    const trabalhando = domingos.map((dt) => grupo.filter((r) => ["T", "FE"].includes(r.dias.find((d) => d.data === dt).status)).length);
    assert(Math.max(...trabalhando) - Math.min(...trabalhando) <= 1, `${funcao}: ${trabalhando}`);
  }
  // A regra legal continua cumprida para todos.
  for (const r of res) assert.deepEqual(sequenciasDomingo(cfg, r.colaborador, r.dias.filter((d) => d.data.startsWith("2027-01"))).filter((x) => x.regra.severidade === "erro"), [], r.colaborador.nome);
});
