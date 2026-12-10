import { planejamento5x2, pausaMinimaDoDia, pausaMaximaDoDia } from "./janelas-planejamento.js";
import { limiteDiarioPlanejado, referenciaDia, intervaloMinimo } from "./ec141.js";
import { normalizarJornada } from "./datas-horas.js";

/** O horário por dia limita a capacidade individual. O turno único, inclusive
 * 08:00/12:00/00:00/00:00, também tem limite mesmo no horário padrão. */
export function limiteHorasDia(config, weekday) {
  if (config.tipoEscala === "12x36") return Infinity;
  const fonte =
    config.horarioPorDia && config.jornadaPorDia?.[weekday]
      ? config.jornadaPorDia[weekday]
      : config.jornada;
  if (!fonte && !config.horarioPorDia) return Infinity;
  const j = fonte ? normalizarJornada(fonte) : null;
  if (!j) return 0;
  if (!config.horarioPorDia && !j.turnoUnico) return Infinity;
  let duracao = j.saida - j.entrada;
  if (duracao < 0) duracao += 1440;
  return Math.max(0, duracao - Math.max(0, j.intervalo)) / 60;
}

/** Divide a carga somente entre dias originalmente previstos, inclusive feriados.
 * Satura os dias curtos e redistribui o restante sem exceder as demais janelas. */
export function distribuirCargaPrevista(colaborador, dias, config) {
  const previstos = dias.filter((d) => d.previsto);
  const horas = Math.max(0, Number(colaborador.horasSemana) || 0);
  const limites = previstos.map((d) => {
    const capacidade = limiteHorasDia(config, d.weekday);
    if (!planejamento5x2(config)) return capacidade;
    const j = normalizarJornada(d.jornadaAplicada || (config.horarioPorDia ? config.jornadaPorDia[d.weekday] || config.jornada : config.jornada));
    // Capacidade por data: não invalidar o ACT de todo o mês porque vence no meio dele.
    const pausa = j?.intervalo || 0;
    const tetoPausa = pausa < 15 ? 4 : pausa < intervaloMinimo(config, d.data) ? 6 : Infinity;
    // A pausa pode ser reduzida até 1h para caber no funcionamento, salvo quando a duração
    // do almoço foi definida na aba Jornada (então cada dia cabe com o almoço definido).
    const janela = j ? (j.saida - j.entrada - pausaMinimaDoDia(config, d.data, j.intervalo)) / 60 : 0;
    return Math.min(janela, limiteDiarioPlanejado(config, d.data, colaborador), tetoPausa);
  });
  const capacidades = limites.map((l) => Math.max(0, Math.floor(l * 60 + 1e-7)));
  const alocadas = previstos.map(() => 0);
  let restantes = Math.min(
    Math.round(horas * 60),
    capacidades.reduce((s, c) => s + c, 0),
  );
  // "Reduzir o almoço (mantém entrada e saída)": cada dia tem como piso o trabalho que cabe
  // entre a entrada e a saída com o almoço cheio (o definido na Jornada, ou até 2h). A carga
  // sobe todos os dias até um mesmo nível, sem descer do piso nem passar da capacidade; só o
  // que passa do piso reduz o almoço. Assim a saída não é antecipada quando a carga cabe
  // sem mexer no almoço (ex.: segunda com 2h e demais dias com 1h15).
  if (planejamento5x2(config) && config.ajusteCargaDiaria === "intervalo") {
    const pisos = previstos.map((d, i) => {
      const j = normalizarJornada(d.jornadaAplicada || (config.horarioPorDia ? config.jornadaPorDia[d.weekday] || config.jornada : config.jornada));
      if (!j || !(j.intervalo >= intervaloMinimo(config, d.data))) return 0;
      const piso = j.saida - j.entrada - pausaMaximaDoDia(config, d.data, j.intervalo);
      return Math.max(0, Math.min(capacidades[i], Math.ceil(piso - 1e-7)));
    });
    const soma = pisos.reduce((s, v) => s + v, 0);
    if (soma > 0 && soma <= restantes) {
      const nivel = (L) => capacidades.map((c, i) => Math.min(c, Math.max(pisos[i], L)));
      const total = (L) => nivel(L).reduce((s, v) => s + v, 0);
      let L = 0;
      while (total(L) < restantes) L++;
      const base = nivel(Math.max(0, L - 1));
      let sobra = restantes - base.reduce((s, v) => s + v, 0);
      const topo = nivel(L);
      for (let i = 0; i < base.length && sobra > 0; i++)
        if (topo[i] > base[i]) { base[i]++; sobra--; }
      return new Map(previstos.map((d, i) => [d.data, base[i] / 60]));
    }
  }
  let pendentes = previstos.map((_, i) => i);
  while (pendentes.length && restantes > 0) {
    const parcela = Math.floor(restantes / pendentes.length);
    const limitados = pendentes.filter((i) => capacidades[i] <= parcela);
    if (limitados.length) {
      for (const i of limitados) {
        alocadas[i] = capacidades[i];
        restantes -= capacidades[i];
      }
      pendentes = pendentes.filter((i) => !limitados.includes(i));
    } else {
      const sobra = restantes % pendentes.length;
      pendentes.forEach(
        (i, pos) => (alocadas[i] = parcela + (pos < sobra ? 1 : 0)),
      );
      restantes = 0;
    }
  }
  return new Map(previstos.map((d, i) => [d.data, alocadas[i] / 60]));
}

/** Preserva o abono da jornada original antes de liberar outra folga para
 * trabalho. Só o saldo contratual é distribuído entre os dias efetivos. */
export function distribuirCargaComAbonos(colaborador, dias, config) {
  if (
    !dias.some((d) => typeof d.previstoOriginal === "boolean") ||
    config.tipoEscala === "12x36"
  ) {
    return distribuirCargaPrevista(colaborador, dias, config);
  }
  const original = distribuirCargaPrevista(
    colaborador,
    dias.map((d) => ({
      ...d,
      previsto: d.previstoOriginal ?? d.previsto,
    })),
    config,
  );
  const dispensado = (d) => d.previsto && d.feriado && !d.feriado.trabalhado;
  // "Contar entre as folgas": se o feriado ocupou uma das folgas e a semana
  // mantém a quantidade normal de dias de trabalho, ele é repouso, não abono.
  // A carga cheia é distribuída nos dias trabalhados (ex.: cinco dias de 8h24).
  if (config.politicaFeriados !== "adicional" && ["5x2", "6x1"].includes(config.tipoEscala) &&
      dias.length === 7 && dias.some(dispensado)) {
    const folgas = config.tipoEscala === "5x2" ? 2 : referenciaDia(config, dias.at(-1).data).folgas;
    const trabalho = dias.filter((d) => d.previsto && !dispensado(d)).length;
    if (trabalho >= 7 - folgas) {
      const carga = distribuirCargaPrevista(colaborador,
        dias.map((d) => ({ ...d, previsto: d.previsto && !dispensado(d) })), config);
      for (const d of dias.filter(dispensado)) carga.set(d.data, 0);
      return carga;
    }
  }
  const abonadas = dias
    .filter(dispensado)
    .reduce((s, d) => s + (original.get(d.data) ?? 0), 0);
  const carga = distribuirCargaPrevista(
    {
      ...colaborador,
      horasSemana: Math.max(0, Number(colaborador.horasSemana) - abonadas),
    },
    dias.map((d) => ({ ...d, previsto: d.previsto && !dispensado(d) })),
    config,
  );
  for (const d of dias.filter(dispensado))
    carga.set(d.data, original.get(d.data) ?? 0);
  return carga;
}
