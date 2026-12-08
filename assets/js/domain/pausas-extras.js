import { timeToMin, horarioComDia } from "./datas-horas.js";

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

/** Pausas configuradas para o colaborador, em minutos do dia: [[início, fim], ...].
 * Horários próprios (aba Configuração, no colaborador) substituem os da empresa. */
export function pausasConfiguradas(config, colaborador) {
  if (colaborador?.semPausasExtras) return [];
  const lista = Array.isArray(colaborador?.pausasExtras) ? colaborador.pausasExtras
    : Array.isArray(config?.pausasExtras) ? config.pausasExtras : [];
  return lista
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
