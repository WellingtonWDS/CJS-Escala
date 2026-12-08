import { minToTime, timeToMin } from "./datas-horas.js";
import { intervaloMinimo } from "./ec141.js";

/** Janelas de início do almoço cadastradas na aba Jornada (minutos do dia).
 * Uma janela pode cruzar a meia-noite (ex.: 23:00–02:00, turno noturno). */
export function janelasAlmoco(config) {
  const lista = Array.isArray(config?.janelasAlmoco) ? config.janelasAlmoco : [];
  return lista.map((j) => ({ a: timeToMin(j?.inicio), b: timeToMin(j?.fim) }))
    .filter((j) => Number.isFinite(j.a) && Number.isFinite(j.b))
    .map(({ a, b }) => ({ inicio: a, fim: b < a ? b + 1440 : b }));
}

/** Duração do almoço definida pela empresa (aba Jornada), em minutos, ou null. Nunca
 * abaixo do intervalo mínimo da data (1h, ou o reduzido do ACT/CCT) nem acima de 2h
 * (art. 71 da CLT). */
export function duracaoAlmocoEmpresa(config, data) {
  const v = Number(config?.duracaoAlmoco);
  if (!Number.isFinite(v) || v <= 0) return null;
  return Math.min(120, Math.max(intervaloMinimo(config, data), Math.round(v / 5) * 5));
}

/** Limites que valem para qualquer janela: ao menos 1h de trabalho antes e
 * depois do almoço e no máximo 6h seguidas em cada parte. */
function envelope(d) {
  return {
    inicio: Math.max(d.entradaMin + 60, d.saidaMin - d.intervaloMin - 360),
    fim: Math.min(d.entradaMin + 360, d.saidaMin - d.intervaloMin - 60),
  };
}

/** Regra automática, usada quando a empresa não cadastrou janelas ou quando
 * nenhuma janela cabe no turno: almoço entre 3h e 6h após a entrada. */
function regraAutomatica(d) {
  const proximaDeOito = d.horas > 6 && d.horas <= 9;
  return {
    inicio: Math.max(d.entradaMin + (proximaDeOito ? 180 : 60), d.saidaMin - d.intervaloMin - 360),
    fim: Math.min(d.entradaMin + (proximaDeOito ? 360 : 240), d.saidaMin - d.intervaloMin - 60),
  };
}

/** Faixas (minutos absolutos do dia, inclusive após a meia-noite) em que o
 * almoço pode começar. Com janelas cadastradas e jornada acima de 6h, usa a
 * interseção das janelas com o turno; senão, a regra automática. */
export function faixasInicioIntervalo(d, config) {
  const janelas = d.horas > 6 ? janelasAlmoco(config) : [];
  if (janelas.length) {
    const env = envelope(d), faixas = [];
    for (const j of janelas)
      for (const k of [0, 1440]) {
        const inicio = Math.max(env.inicio, j.inicio + k), fim = Math.min(env.fim, j.fim + k);
        if (inicio <= fim) faixas.push({ inicio, fim, cadastrada: true });
      }
    if (faixas.length) return faixas.sort((x, y) => x.inicio - y.inicio);
  }
  const auto = regraAutomatica(d);
  return auto.inicio <= auto.fim ? [auto] : [];
}

/** Envoltória das faixas (compatibilidade): menor início e maior fim. */
export function faixaInicioIntervalo(d, config) {
  const f = faixasInicioIntervalo(d, config);
  if (!f.length) return regraAutomatica(d);
  return { inicio: f[0].inicio, fim: Math.max(...f.map((x) => x.fim)) };
}

/** Inícios possíveis do almoço, de 15 em 15 minutos, dentro das faixas. */
export function iniciosIntervalo(d, config, passo = 15) {
  const inicios = new Set();
  for (const f of faixasInicioIntervalo(d, config))
    for (let q = Math.ceil(f.inicio / passo) * passo; q <= f.fim; q += passo) inicios.add(q);
  return [...inicios].sort((a, b) => a - b);
}

/** Início permitido mais próximo do desejado (null se nenhum). */
export function inicioIntervaloMaisProximo(d, config, desejado) {
  let melhor = null;
  for (const f of faixasInicioIntervalo(d, config)) {
    const q = Math.max(f.inicio, Math.min(desejado, f.fim));
    if (melhor == null || Math.abs(q - desejado) < Math.abs(melhor - desejado)) melhor = q;
  }
  return melhor;
}

/** Adjust only newly generated proposals; actual schedules and manual edits remain authoritative. */
export function ajustarIntervaloDaProposta(d, config) {
  const limite = janelasAlmoco(config).length ? 10 : 9;
  if (!["T", "FE"].includes(d.status) || d.ajusteManual || d.horas <= 6 || d.horas > limite ||
      d.intervaloMin < (config ? intervaloMinimo(config, d.data) : 60) || d.intervaloMin > 120 || d.creditoIntervaloCCT || d.creditoNoturnoCCT) return;
  if (!Number.isFinite(d.intervaloInicioMin)) return;
  // Início na grade de 15 min (ex.: 13:00 e não 13:06, herdado da distância até a entrada).
  const grade = iniciosIntervalo(d, config), desejado = d.intervaloInicioMin;
  const pausa = grade.length
    ? grade.reduce((m, q) => (Math.abs(q - desejado) < Math.abs(m - desejado) ? q : m))
    : inicioIntervaloMaisProximo(d, config, desejado);
  if (pausa == null || pausa === d.intervaloInicioMin) return;
  d.intervaloInicioMin = pausa;
  d.intervaloFimMin = pausa + d.intervaloMin;
  d.intervaloAjustadoPolitica = true;
  d.jornadaAplicada = {entrada:minToTime(d.entradaMin), intInicio:minToTime(pausa), intFim:minToTime(d.intervaloFimMin), saida:minToTime(d.saidaMin)};
}
