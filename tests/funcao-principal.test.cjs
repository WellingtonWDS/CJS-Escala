const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let converter, base, buscar, aplicar, cobertura, realocar, f;
before(async () => {
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
  ({ buscarAjustesCobertura: buscar, aplicarAjustesCobertura: aplicar } = await import("../assets/js/domain/ajustes-cobertura.js"));
  ({ analisarCobertura: cobertura } = await import("../assets/js/domain/cobertura.js"));
  ({ realocarHabilitados: realocar } = await import("../assets/js/domain/realocar-habilitados.js"));
  f = await import("../assets/js/domain/funcoes.js");
});
const op = { periodo: "2027-02", fase: "automatico", folgas: "distribuir" };
const faltas = (config, esc) => cobertura(config, esc.resultado).lacunas.reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0);
const trabalha = (d) => ["T", "FE"].includes(d.status);
function empresa({ demandaRepositor = ["08:00", "18:00"] } = {}) {
  const s = base(new Date(2026, 10, 1));
  // Repositores (habilitados como caixa) cadastrados antes dos caixas.
  s.colaboradores = [
    ...[1, 2, 3].map((i) => ({ id: i, nome: `Repositor ${i}`, sexo: "masculino", cargo: "Repositor", horasSemana: 44, funcoesHabilitadas: ["Caixa"] })),
    ...[4, 5, 6].map((i) => ({ id: i, nome: `Caixa ${i}`, sexo: "feminino", cargo: "Caixa", horasSemana: 44, funcoesHabilitadas: ["Repositor"] })),
  ];
  s.jornada = { entrada: "08:00", intInicio: "12:00", intFim: "13:00", saida: "18:00" };
  s.janelasAlmoco = [{ inicio: "11:00", fim: "14:00" }];
  s.coberturaAtiva = true;
  s.demandasCobertura = [
    { id: 1, funcao: "Caixa", inicio: "08:00", fim: "18:00", minimo: 2, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
    { id: 2, funcao: "Repositor", inicio: demandaRepositor[0], fim: demandaRepositor[1], minimo: 1, diasSemana: [1, 2, 3, 4, 5, 6], incluirFeriados: false },
  ];
  return s;
}
// Pessoas em função secundária no dia (minutos > 0).
const secundarias = (esc, data) => esc.resultado.filter((r) => {
  const d = r.dias.find((x) => x.data === data);
  return d && trabalha(d) && f.minutosEmFuncaoSecundaria(r.colaborador, d) > 0;
});

test("minutos em função secundária consideram a função alocada e os trechos por período", () => {
  const c = { cargo: "Caixa", funcoesHabilitadas: ["Repositor"] };
  const d = { status: "T", entradaMin: 480, saidaMin: 1080, intervaloMin: 60, intervaloInicioMin: 720, intervaloFimMin: 780 };
  assert.equal(f.minutosEmFuncaoSecundaria(c, d), 0);
  assert.equal(f.minutosEmFuncaoSecundaria(c, { ...d, funcaoAlocada: "Repositor" }), 540);
  assert.equal(f.minutosEmFuncaoSecundaria(c, { ...d, funcaoAlocada: "caixa" }), 0);
  assert.equal(f.minutosEmFuncaoSecundaria(c, { ...d, alocacoesFuncao: [{ inicioMin: 480, fimMin: 600, funcao: "Repositor" }] }), 120);
  assert.equal(f.minutosEmFuncaoSecundaria(c, { ...d, status: "F" }), 0);
});

test("proposta: titular não sai da própria função se ela ficar descoberta, mesmo reduzindo a falta de outra", () => {
  // Repositor necessário só de manhã: tirá-lo para o caixa reduziria a falta total,
  // mas deixaria o repositor descoberto — o titular fica na função dele.
  const c = converter(empresa({ demandaRepositor: ["08:00", "12:00"] }), op), config = c.proposta.config, e = config.escalaGerada;
  for (const r of e.resultado) for (const d of r.dias) {
    if (!trabalha(d) || f.ehFuncaoPrincipal(r.colaborador, f.funcaoDoDia(r.colaborador, d))) continue;
    const titulares = e.resultado.filter((x) => f.ehFuncaoPrincipal(x.colaborador, r.colaborador.cargo))
      .map((x) => x.dias.find((y) => y.data === d.data)).filter((y) => y && trabalha(y));
    // Só realoca se a função de origem continua com alguém dos titulares trabalhando nela.
    assert.ok(titulares.some((y) => f.ehFuncaoPrincipal({ cargo: r.colaborador.cargo }, f.funcaoDoDia({ cargo: r.colaborador.cargo }, y))), `${r.colaborador.nome} ${d.data}`);
  }
  // Recalcular a realocação a partir da escala sem realocações não aumenta a falta.
  const limpa = structuredClone(e);
  for (const r of limpa.resultado) for (const d of r.dias) delete d.funcaoAlocada;
  const re = realocar(config, limpa);
  assert.ok(faltas(config, re) <= faltas(config, limpa));
  for (const x of re.realocacoesHabilitados || []) {
    const origem = cobertura(config, re.resultado).lacunas.filter((l) => l.data === x.data && f.normalizarFuncao(l.funcao) === f.normalizarFuncao(x.de));
    const antes = cobertura(config, limpa.resultado).lacunas.filter((l) => l.data === x.data && f.normalizarFuncao(l.funcao) === f.normalizarFuncao(x.de));
    const soma = (ls) => ls.reduce((t, l) => t + (l.fimMin - l.inicioMin) * l.faltantes, 0);
    assert.ok(soma(origem) <= soma(antes), `${x.nome} ${x.data}: origem ${x.de} ficou mais descoberta`);
  }
});

test("busca de ajustes: secundária só onde reduz a falta e sem trocas cruzadas entre titulares", () => {
  const c = converter(empresa(), op), config = c.proposta.config;
  const plano = buscar(config, { ampliada: false, limiteTempoMs: 8000 });
  const nova = aplicar(config, plano), total = faltas(config, nova);
  assert.ok(total < faltas(config, config.escalaGerada));
  const datas = new Set(nova.resultado.flatMap((r) => r.dias.map((d) => d.data)));
  for (const data of datas) {
    const sec = secundarias(nova, data);
    // Troca cruzada: um caixa como repositor e um repositor como caixa no mesmo dia.
    const cargos = new Set(sec.map((r) => f.normalizarFuncao(r.colaborador.cargo)));
    assert.ok(cargos.size < 2, `${data}: troca cruzada`);
  }
  // Cada dia em secundária alterado pela busca é necessário: devolvê-lo à função principal
  // aumentaria a falta.
  for (const a of plano.alteracoes) {
    const r = nova.resultado.find((x) => x.colaborador.id === a.colaboradorId), d = r.dias.find((x) => x.data === a.data);
    if (!trabalha(d) || !(f.minutosEmFuncaoSecundaria(r.colaborador, d) > 0)) continue;
    const teste = structuredClone(nova), dd = teste.resultado.find((x) => x.colaborador.id === a.colaboradorId).dias.find((x) => x.data === a.data);
    delete dd.funcaoAlocada; delete dd.alocacoesFuncao;
    assert.ok(faltas(config, teste) > total, `${r.colaborador.nome} ${a.data}: secundária desnecessária`);
  }
});
