import { REGIMES } from "../config/regras-jornada.js";
import { dateFromKey, isoDate } from "./datas-horas.js";
export const VERSAO_REGRAS = "ec141-2026-11-24-17";
export const PUBLICACAO = "2026-10-16";
export const PRIMEIRA_FASE = "2026-12-16";
export const SEGUNDA_FASE = "2027-12-16";
export const PRAZO_PUBLICO = "2027-10-16";
export function dataValida(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const d = dateFromKey(value);
  return (
    !Number.isNaN(d.getTime()) &&
    isoDate(d.getFullYear(), d.getMonth(), d.getDate()) === value
  );
}
export function chaveData(value) {
  return typeof value === "string"
    ? value
    : isoDate(value.getFullYear(), value.getMonth(), value.getDate());
}
export function regimeNaData(value) {
  const data = chaveData(value);
  const chave =
    data < PRIMEIRA_FASE
      ? "atual44"
      : data < SEGUNDA_FASE
        ? "transicao42"
        : "definitivo40";
  return { ...REGIMES[chave], chave };
}
export function excecaoArt8(c) {
  const e = c.ec141 || {};
  return (
    e.tipo === "art8" &&
    e.diplomaSuperior === true &&
    !e.empregadoPublico &&
    Number(e.tetoRgps) > 0 &&
    Number(e.remuneracao) >= 2.5 * Number(e.tetoRgps) &&
    !e.jornadaMantida
  );
}
export function referenciaDia(state, value, c = {}) {
  const data = state.modeloEscala === "fixa" ? state.dataReferenciaFixa : chaveData(value);
  const r =
    state.modoRegime === "simulacao"
      ? {
          ...(REGIMES[state.regimeJornada] || REGIMES.atual44),
          chave: state.regimeJornada,
        }
      : regimeNaData(data);
  const e = state.analiseEnquadramentoAtiva === true ? c.ec141 || {} : {};
  let horas = r.horas;
  if (
    state.modoRegime !== "simulacao" &&
    e.tipo === "contrato_publico" &&
    e.contratoVigente &&
    e.maoDeObraDireta
  ) {
    const aditamento =
      dataValida(e.dataAditamento) && e.dataAditamento >= PUBLICACAO
        ? e.dataAditamento
        : PRAZO_PUBLICO;
    const marco = aditamento < PRAZO_PUBLICO ? aditamento : PRAZO_PUBLICO;
    if (data < marco) horas = 44;
  }
  return {
    ...r,
    horas,
    data,
    semLimiteJornada:
      state.analiseEnquadramentoAtiva === true &&
      data >= PUBLICACAO &&
      excecaoArt8(c),
  };
}
export function referenciaSemana(state, dias, c = {}) {
  const refs = dias.map((d) => referenciaDia(state, d.data, c));
  const limites = refs.filter((r) => !r.semLimiteJornada).map((r) => r.horas);
  const horas = limites.length ? Math.min(...limites) : Infinity;
  const folgas = refs.length ? Math.max(...refs.map((r) => r.folgas)) : 1;
  return {
    horas,
    folgas,
    mista:
      new Set(
        refs.map(
          (r) => `${r.semLimiteJornada ? "dispensado" : r.horas}/${r.folgas}`,
        ),
      ).size > 1,
    alvo: Math.min(Number(c.horasSemana), horas),
    refs,
  };
}
export function instrumentoValido(state, data, uso) {
  if (state.modeloEscala === "fixa") data = state.dataReferenciaFixa;
  const i = state.instrumentoColetivo || {};
  return (
    state.instrumentoCompensacao === "act_cct" &&
    String(i.identificacao || "").trim().length > 0 &&
    dataValida(i.inicio) &&
    dataValida(i.fim) &&
    i.inicio <= data &&
    data <= i.fim &&
    ((data < PRIMEIRA_FASE && !(state.modeloEscala === "fixa" && referenciaDia(state, data).futuro)) || i.compativelEC141 === true) &&
    i[uso] === true
  );
}
/** Regra provisória do item I do dispositivo das ADIs 8041/8042, p. 28
 * do PDF de 12/11/2026 fornecido pelo cliente (docs/transicao42-stf.md).
 * Centralizada para permitir revisão após o referendo do STF. Não autoriza
 * compensação de repousos, banco de horas nem plantões 12×36. */
export const TRANSICAO_42_SEM_ACT = Object.freeze({
  ativa: true,
  inicio: PRIMEIRA_FASE,
  fim: "2027-12-15",
  limiteDiario: 8.4,
});
export function distribuicaoTransitoria42(state, value, c = {}) {
  const data = state.modeloEscala === "fixa" ? state.dataReferenciaFixa : chaveData(value);
  if (!dataValida(data)) return false;
  const referencia = referenciaDia(state, data, c);
  // Antecipação da fase de 42h (proposta antes de 16/12/2026): a distribuição de até
  // 8h24 depende de acordo de compensação no mês (art. 59, § 6º, da CLT) — pendência.
  const antecipada = state.antecipacao42 === true && data < TRANSICAO_42_SEM_ACT.inicio && data >= PUBLICACAO;
  return TRANSICAO_42_SEM_ACT.ativa &&
    (antecipada || (data >= TRANSICAO_42_SEM_ACT.inicio && data <= TRANSICAO_42_SEM_ACT.fim)) &&
    state.tipoEscala === "5x2" &&
    // O acordo individual não afasta a distribuição transitória de até 8h24.
    ["nenhuma", "acordo_individual"].includes(state.instrumentoCompensacao) &&
    referencia.horas === 42 && !referencia.semLimiteJornada;
}
/* Regra anterior à liminar: preservada para eventual reversão.
export function limiteDiario(state, data) {
  const i = state.instrumentoColetivo || {};
  const limite = Number(i.limiteDiario);
  return instrumentoValido(state, data, "compensacaoDiaria") &&
    limite >= 8 &&
    limite <= 24
    ? limite
    : 8;
}
*/
export function limiteDiario(state, data, c = {}) {
  const i = state.instrumentoColetivo || {};
  const limite = Number(i.limiteDiario);
  if (instrumentoValido(state, data, "compensacaoDiaria") && limite >= 8 && limite <= 24)
    return limite;
  // Acordo individual de compensação: nunca menos do que valeria sem ele.
  if (acordoIndividualValido(state))
    return Math.max(Number(state.acordoIndividual.limiteDiario),
      limiteDiario({ ...state, instrumentoCompensacao: "nenhuma" }, data, c));
  return distribuicaoTransitoria42(state, data, c) ? TRANSICAO_42_SEM_ACT.limiteDiario : 8;
}
/** Acordo individual escrito de compensação de jornada (art. 59, §§ 5º e 6º, da CLT),
 * hipótese defendida por parte dos especialistas para a EC 141 e ainda não
 * confirmada. Limite de 8h a 10h por dia (no máximo 2h além das 8h). */
export const LIMITE_ACORDO_INDIVIDUAL = Object.freeze({ minimo: 8, maximo: 10 });
export function acordoIndividualValido(state) {
  const a = state.acordoIndividual || {}, limite = Number(a.limiteDiario);
  return state.instrumentoCompensacao === "acordo_individual" && a.compensacao === true &&
    Number.isFinite(limite) && limite >= LIMITE_ACORDO_INDIVIDUAL.minimo && limite <= LIMITE_ACORDO_INDIVIDUAL.maximo;
}
/** Intervalo intrajornada mínimo para jornadas acima de 6h: 1h (art. 71 da CLT) ou o
 * mínimo do ACT/CCT vigente que reduz o intervalo (art. 611-A, III: ao menos 30 min). */
export function intervaloMinimo(state, data) {
  const m = Number(state.instrumentoColetivo?.intervaloReduzidoMin);
  return instrumentoValido(state, data, "intervaloReduzido") && m >= 30 && m < 60 ? Math.round(m) : 60;
}
/** Compensação de horas entre os dias autorizada (ACT/CCT ou acordo individual). */
export function compensacaoDiariaAutorizada(state, data) {
  return instrumentoValido(state, data, "compensacaoDiaria") || acordoIndividualValido(state);
}
export function unirDias(...listas) {
  return [...new Map(listas.flat().map((d) => [d.data, d])).values()].sort(
    (a, b) => a.data.localeCompare(b.data),
  );
}

/** Limite diário usado para planejar a proposta. Na exceção do art. 8º (análise
 * ativada), as regras de duração não se aplicam: o contrato é repartido pelos
 * dias de trabalho, sem ultrapassar 24h. Repousos e intervalos continuam valendo. */
export function limiteDiarioPlanejado(state, data, c = {}) {
  const geral = limiteDiario(state, data, c);
  if (!referenciaDia(state, data, c).semLimiteJornada) return geral;
  const contrato = Number(c.horasSemana);
  return Number.isFinite(contrato) && contrato > 0
    ? Math.min(24, Math.max(geral, Math.ceil((contrato / 5) * 60) / 60))
    : geral;
}
