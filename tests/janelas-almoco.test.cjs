const { test, before } = require("node:test");
const assert = require("node:assert/strict");
let pol, converter, base, alternativas;
before(async () => {
  pol = await import("../assets/js/domain/politica-intervalo.js");
  ({ alternativasIntervalo: alternativas } = await import("../assets/js/domain/intervalos-cobertura.js"));
  ({ converterEscala: converter } = await import("../assets/js/domain/conversao.js"));
  ({ createDefaultState: base } = await import("../assets/js/state/store.js"));
});
const dia = (entradaMin, saidaMin, intervaloMin, intervaloInicioMin) => ({ status: "T", data: "2027-01-12", weekday: 2,
  entradaMin, saidaMin, intervaloMin, intervaloInicioMin, intervaloFimMin: intervaloInicioMin + intervaloMin,
  horas: (saidaMin - entradaMin - intervaloMin) / 60 });

test("sem janelas cadastradas, vale a regra automática (3h a 6h após a entrada)", () => {
  assert.deepEqual(pol.faixasInicioIntervalo(dia(480, 1080, 60, 720), {}), [{ inicio: 660, fim: 840 }]);
});

test("a janela cadastrada limita o início do almoço", () => {
  const config = { janelasAlmoco: [{ inicio: "11:30", fim: "13:00" }] };
  const inicios = pol.iniciosIntervalo(dia(480, 1080, 60, 720), config);
  assert.equal(inicios[0], 690);
  assert.equal(inicios.at(-1), 780);
  const d = dia(480, 1080, 60, 840);
  pol.ajustarIntervaloDaProposta(d, config);
  assert.equal(d.intervaloInicioMin, 780);
  assert.equal(d.jornadaAplicada.intInicio, "13:00");
});

test("mais de uma janela: turno noturno usa a janela da madrugada", () => {
  const config = { janelasAlmoco: [{ inicio: "11:00", fim: "14:00" }, { inicio: "01:00", fim: "03:00" }] };
  // 22:00 às 06:00 com 1h de intervalo.
  assert.deepEqual(pol.faixasInicioIntervalo(dia(1320, 1800, 60, 1440), config).map(({ inicio, fim }) => [inicio, fim]), [[1500, 1620]]);
  const d = dia(1320, 1800, 60, 1440);
  pol.ajustarIntervaloDaProposta(d, config);
  assert.equal(d.intervaloInicioMin, 1500);
  assert.equal(d.jornadaAplicada.intInicio, "01:00");
  // O turno diurno usa a outra janela.
  assert.deepEqual(pol.faixasInicioIntervalo(dia(480, 1080, 60, 720), config).map(({ inicio, fim }) => [inicio, fim]), [[660, 840]]);
});

test("janela que passa da meia-noite", () => {
  const config = { janelasAlmoco: [{ inicio: "23:00", fim: "01:00" }] };
  assert.deepEqual(pol.faixasInicioIntervalo(dia(1260, 1740, 60, 1380), config).map(({ inicio, fim }) => [inicio, fim]), [[1380, 1500]]);
});

test("turno em que nenhuma janela cabe usa a regra automática", () => {
  const config = { janelasAlmoco: [{ inicio: "11:00", fim: "13:00" }] };
  assert.deepEqual(pol.faixasInicioIntervalo(dia(840, 1380, 60, 1080), config), [{ inicio: 1020, fim: 1200 }]);
});

test("as alternativas da busca respeitam a janela", () => {
  const config = { janelasAlmoco: [{ inicio: "12:00", fim: "13:00" }] };
  const inicios = [...alternativas({ id: 1 }, dia(480, 1080, 60, 720), config)].map((x) => x.intervaloInicioMin);
  assert.deepEqual(inicios, [735, 750, 765, 780]);
});

test("a proposta posiciona os almoços dentro da janela da aba Jornada", () => {
  const s = base(new Date(2026, 9, 21));
  s.colaboradores = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, nome: `P${i + 1}`, sexo: "masculino", cargo: "Atendente", horasSemana: 44 }));
  Object.assign(s, { jornada: { entrada: "08:00", intInicio: "15:00", intFim: "16:00", saida: "18:00" }, diasTrabalho: [1, 2, 3, 4, 5, 6],
    folgaDiasPermitidos: [0, 1, 2, 3, 4, 5, 6], janelasAlmoco: [{ inicio: "11:30", fim: "13:00" }] });
  const c = converter(s, { periodo: "2027-03", fase: "automatico", folgas: "distribuir" });
  const dias = c.proposta.config.escalaGerada.resultado.flatMap((r) => r.dias).filter((d) => d.status === "T" && d.horas > 6);
  assert(dias.length);
  for (const d of dias) assert(d.intervaloInicioMin >= 690 && d.intervaloInicioMin <= 780, `${d.data}: ${d.intervaloInicioMin}`);
});
