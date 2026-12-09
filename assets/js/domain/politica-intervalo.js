import { minToTime, timeToMin } from "./datas-horas.js";
import { intervaloMinimo } from "./ec141.js";
import { pausasPerdidasPeloAlmoco } from "./pausas-extras.js";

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
  // Dia com duração própria: o horário de referência do dia já vem com ela
  // (jornadaComIntervaloDoDia), e a duração geral não vale nesse dia.
  if (duracaoIntervaloDoDia(config, new Date(`${data}T12:00:00Z`).getUTCDay()) !== null) return null;
  const v = Number(config?.duracaoAlmoco);
  if (!Number.isFinite(v) || v <= 0) return null;
  return Math.min(120, Math.max(intervaloMinimo(config, data), Math.round(v / 5) * 5));
}

/** Duração do intervalo definida para um dia da semana (aba Jornada, "Intervalo diferente
 * em algum dia"), em minutos (0 = sem intervalo), ou null quando o dia segue o padrão. */
export function duracaoIntervaloDoDia(config, weekday) {
  const v = config?.duracaoAlmocoPorDia?.[weekday];
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(120, Math.round(n / 5) * 5) : null;
}

/** Horário do dia com o intervalo na duração definida para o dia da semana. O início do
 * intervalo continua o mesmo; sem intervalo no horário, ele fica no meio do período.
 * Abaixo do mínimo legal (1h, ou o reduzido do ACT/CCT) só em dia curto, que hoje tem até
 * 6h de trabalho (ex.: sábado das 7h30 às 14h com 1h de almoço): o dia fica com até 6h
 * e 15 min de pausa. No dia longo, o intervalo fica no mínimo legal. */
export function jornadaComIntervaloDoDia(jornada, minutos, minimo = 60) {
  if (minutos === null || !jornada?.entrada || !jornada?.saida) return jornada;
  const entrada = timeToMin(jornada.entrada);
  let saida = timeToMin(jornada.saida);
  if (!Number.isFinite(entrada) || !Number.isFinite(saida)) return jornada;
  if (saida <= entrada) saida += 1440;
  let inicio = timeToMin(jornada.intInicio), fimAtual = timeToMin(jornada.intFim);
  const temIntervalo = Number.isFinite(inicio) && Number.isFinite(fimAtual) && jornada.intFim !== jornada.intInicio;
  if (temIntervalo && inicio < entrada) inicio += 1440;
  if (temIntervalo && fimAtual < inicio) fimAtual += 1440;
  const trabalhoAtual = saida - entrada - (temIntervalo ? fimAtual - inicio : 0);
  if (minutos < minimo && trabalhoAtual > 360) minutos = minimo;
  minutos = Math.max(15, minutos);
  if (!temIntervalo || inicio + minutos > saida - 15) inicio = Math.round((entrada + (saida - entrada - minutos) / 2) / 5) * 5;
  if (inicio <= entrada || inicio + minutos >= saida) return jornada;
  return { ...jornada, intInicio: minToTime(inicio % 1440), intFim: minToTime((inicio + minutos) % 1440) };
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
  // O mais próximo que não tire pausas do dia (ex.: almoço encostado no café da tarde).
  const perdidas = pausasPerdidasPeloAlmoco(d);
  const serve = (q) => pausasPerdidasPeloAlmoco({ ...d, intervaloInicioMin: q, intervaloFimMin: q + d.intervaloMin }) <= perdidas;
  const opcoes = grade.filter(serve).sort((a, b) => Math.abs(a - desejado) - Math.abs(b - desejado) || a - b);
  const pausa = grade.length
    ? opcoes.length ? opcoes[0] : null
    : inicioIntervaloMaisProximo(d, config, desejado);
  if (pausa == null || pausa === d.intervaloInicioMin) return;
  d.intervaloInicioMin = pausa;
  d.intervaloFimMin = pausa + d.intervaloMin;
  d.intervaloAjustadoPolitica = true;
  d.jornadaAplicada = {entrada:minToTime(d.entradaMin), intInicio:minToTime(pausa), intFim:minToTime(d.intervaloFimMin), saida:minToTime(d.saidaMin)};
}
