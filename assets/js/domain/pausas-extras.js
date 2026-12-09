import { timeToMin, minToTime, horarioComDia } from "./datas-horas.js";

/* Pausas além do almoço (ex.: 15 min de café de manhã e 15 min à tarde).
 *
 * Pausa concedida pela empresa e não prevista em lei é tempo à disposição do
 * empregador e conta como trabalho (Súmula 118 do TST): não reduz as horas do dia nem
 * empurra a saída. O efeito é na cobertura, porque a pessoa sai do posto nesses minutos.
 *
 * Configuração (aba Jornada): `pausasExtras: [{ inicio: "09:30", duracao: 15 }]`, no
 * horário do relógio, para toda a equipe. Quem não tem as pausas é marcado no
 * colaborador (`semPausasExtras`). No dia, `pausasExtrasCfg` guarda as pausas em minutos
 * do dia; só valem as que caem inteiras dentro do trabalho (fora do almoço). */

export const DURACAO_MAXIMA_PAUSA = 30;

/** Pausas não contadas como trabalho (aba Jornada, "Como as pausas contam"): a saída
 * avança (ou o almoço diminui, até o mínimo legal, quando o funcionamento não permite
 * sair depois) para cumprir a carga. Exige previsão em ACT/CCT ou acordo. */
export const pausasForaDaJornada = (config) => config?.pausasContagem === "fora";

/** Dias da semana em que a pausa acontece (0 = domingo); sem a lista, todos os dias. */
export function diasDaPausa(p) {
  const dias = Array.isArray(p?.dias) ? p.dias.map(Number).filter((d) => d >= 0 && d <= 6) : [];
  return dias.length ? [...new Set(dias)].sort((a, b) => a - b) : null;
}

/** Pausa da empresa (aba Jornada) vale para o colaborador? Sem a lista, toda a equipe. */
export function pausaDoColaborador(p, colaborador) {
  const ids = Array.isArray(p?.colaboradores) && p.colaboradores.length ? p.colaboradores.map(String) : null;
  return !ids || !colaborador || ids.includes(String(colaborador.id));
}

const NOMES_DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
/** "seg a sex", "sáb", "seg, qua e sex"; vazio quando vale todos os dias. */
export function textoDiasPausa(p) {
  const dias = diasDaPausa(p);
  if (!dias || dias.length === 7) return "";
  const corrido = dias.length > 2 && dias.every((d, i) => i === 0 || d === dias[i - 1] + 1);
  if (corrido) return `${NOMES_DIAS[dias[0]]} a ${NOMES_DIAS[dias.at(-1)]}`;
  const nomes = dias.map((d) => NOMES_DIAS[d]);
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
}

/** Pausas configuradas para o colaborador, em minutos do dia: [[início, fim], ...].
 * Escala atual: horários próprios (aba Configuração, no colaborador), que retratam o
 * horário de hoje, substituem os da empresa. Proposta 5×2: vale a aba Jornada, que se
 * sobrepõe à Configuração (os horários próprios ficam só na escala atual). Das pausas da
 * empresa, valem as marcadas para toda a equipe ou para ele. Com o dia da semana, só as
 * pausas desse dia (ex.: sem pausa marcada para o sábado, nenhuma pausa no sábado). */
export function pausasConfiguradas(config, colaborador, weekday = null) {
  if (colaborador?.semPausasExtras) return [];
  const lista = Array.isArray(colaborador?.pausasExtras) && !config?.aplicarProposta5x2 ? colaborador.pausasExtras
    : Array.isArray(config?.pausasExtras) ? config.pausasExtras.filter((p) => pausaDoColaborador(p, colaborador)) : [];
  return lista
    .filter((p) => weekday == null || !diasDaPausa(p) || diasDaPausa(p).includes(Number(weekday)))
    .map((p) => {
      const inicio = timeToMin(p?.inicio), duracao = Math.round(Number(p?.duracao) || 0);
      return Number.isFinite(inicio) && duracao > 0 && duracao <= DURACAO_MAXIMA_PAUSA ? [inicio, inicio + duracao] : null;
    })
    .filter(Boolean)
    .sort((a, b) => a[0] - b[0]);
}

/** Trechos de trabalho do dia sem o almoço (minutos do dia). */
function trechos(d) {
  if (!["T", "FE"].includes(d?.status) || ![d.entradaMin, d.saidaMin].every(Number.isFinite)) return [];
  if (d.intervaloMin > 0 && Number.isFinite(d.intervaloInicioMin) && Number.isFinite(d.intervaloFimMin))
    return [[d.entradaMin, d.intervaloInicioMin], [d.intervaloFimMin, d.saidaMin]].filter(([a, b]) => b > a);
  return [[d.entradaMin, d.saidaMin]];
}

/** Pausas que valem no dia: inteiras dentro de um trecho de trabalho, sem encostar na
 * entrada, na saída nem no almoço. No turno que passa da meia-noite, a pausa da
 * madrugada é a do dia seguinte. */
export function pausasDoDia(d, partes = null) {
  const cfg = Array.isArray(d?.pausasExtrasCfg) ? d.pausasExtrasCfg : [];
  if (!cfg.length) return [];
  const base = partes || trechos(d);
  const resultado = [];
  for (const [a, b] of cfg)
    for (const k of [0, 1440]) {
      if (base.some(([x, y]) => a + k > x && b + k < y)) { resultado.push([a + k, b + k]); break; }
    }
  return resultado.sort((p, q) => p[0] - q[0]);
}

/** Trechos de trabalho sem as pausas do dia (para a cobertura). */
export function retirarPausas(partes, d) {
  const pausas = pausasDoDia(d, partes);
  if (!pausas.length) return partes;
  const saida = [];
  for (const [a, b] of partes) {
    let inicio = a;
    for (const [p, q] of pausas) {
      if (q <= inicio || p >= b) continue;
      if (p > inicio) saida.push([inicio, p]);
      inicio = Math.max(inicio, q);
    }
    if (b > inicio) saida.push([inicio, b]);
  }
  return saida;
}

/** Texto das pausas do dia: "09:30–09:45, 15:00–15:15". */
export function textoPausasDoDia(d) {
  return pausasDoDia(d).map(([a, b]) => `${horarioComDia(a)}–${horarioComDia(b)}`).join(", ");
}

/** Minutos de pausa no dia. */
export const minutosPausasDoDia = (d, partes = null) => pausasDoDia(d, partes).reduce((t, [a, b]) => t + b - a, 0);

/** Pausas que o almoço tira do dia: cabem no trabalho sem o almoço, mas não com ele
 * (o almoço as cobre ou encosta nelas, ex.: almoço até 15:00 e pausa às 15:00). */
export function pausasPerdidasPeloAlmoco(d) {
  if (!Array.isArray(d?.pausasExtrasCfg) || !d.pausasExtrasCfg.length || !(d.intervaloMin > 0) ||
      ![d.entradaMin, d.saidaMin, d.intervaloInicioMin, d.intervaloFimMin].every(Number.isFinite)) return 0;
  return pausasDoDia(d, [[d.entradaMin, d.saidaMin]]).length - pausasDoDia(d).length;
}

/** Leva o almoço para o início mais próximo em que ele não tira nenhuma pausa do dia.
 * Usa primeiro os inícios permitidos (janelas de almoço); sem nenhum que sirva, procura
 * de 5 em 5 minutos, com ao menos 30 min de trabalho antes e depois. A duração, a
 * entrada e a saída não mudam. Devolve true quando moveu. */
export function afastarAlmocoDasPausas(d, inicios = []) {
  const perdidas = pausasPerdidasPeloAlmoco(d);
  if (!perdidas) return false;
  const duracao = d.intervaloFimMin - d.intervaloInicioMin, atual = d.intervaloInicioMin;
  const perto = (a, b) => Math.abs(a - atual) - Math.abs(b - atual) || a - b;
  const passo = [];
  for (let q = d.entradaMin + 30; q + duracao <= d.saidaMin - 30; q += 5) passo.push(q);
  for (const lista of [[...inicios].sort(perto), passo.sort(perto)])
    for (const q of lista) {
      if (q <= d.entradaMin || q + duracao >= d.saidaMin || q === atual) continue;
      if (pausasPerdidasPeloAlmoco({ ...d, intervaloInicioMin: q, intervaloFimMin: q + duracao })) continue;
      d.intervaloInicioMin = q;
      d.intervaloFimMin = q + duracao;
      if (d.jornadaAplicada)
        d.jornadaAplicada = { ...d.jornadaAplicada, intInicio: minToTime(q % 1440), intFim: minToTime((q + duracao) % 1440) };
      return true;
    }
  return false;
}
