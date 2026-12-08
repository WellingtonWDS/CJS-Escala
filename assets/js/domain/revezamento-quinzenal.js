/* Revezamento quinzenal do sábado (proposta 5×2). Em semanas alternadas, cada
 * colaborador trabalha de segunda a sexta (folga no sábado) ou trabalha no sábado e
 * folga em um dia útil. O sábado costuma ter funcionamento reduzido: a semana com
 * sábado fica abaixo do alvo semanal, sem redução salarial nem da carga contratual
 * (art. 2º da EC 141). Essa diferença não é tratada como falta a corrigir. */
import { dateFromKey, getMonday, timeToMin, minToTime, normalizarJornada } from "./datas-horas.js";

const trabalha = (d) => ["T", "FE"].includes(d.status);
export const revezamentoQuinzenal = (config) => !!config?.folgasQuinzenal;

/** Semana (lista de dias) em que o colaborador trabalha no sábado do revezamento. */
export function semanaComSabadoQuinzenal(config, dias) {
  return revezamentoQuinzenal(config) && dias.some((d) => d.weekday === 6 && trabalha(d));
}

/** Plano da semana: folgas da semana com sábado ou da semana de segunda a sexta. */
export function folgasDoPlanoQuinzenal(plano, segunda) {
  const serial = Math.floor(Date.UTC(segunda.getFullYear(), segunda.getMonth(), segunda.getDate()) / 86400000 / 7);
  return (serial + plano.fase) % 2 === 0 ? plano.comSabado : plano.semSabado;
}
export const ehPlanoQuinzenal = (p) => !!p && !Array.isArray(p) && p.quinzenal === true;

/** Planos possíveis: dia útil de folga na semana com sábado × fase (qual semana). */
export function planosQuinzenais(planosSemanais) {
  const uteis = [...new Set(planosSemanais.filter((p) => p.length === 1 && p[0] >= 1 && p[0] <= 5).map((p) => p[0]))];
  return uteis.flatMap((dia) => [0, 1].map((fase) => ({ quinzenal: true, semSabado: [6], comSabado: [dia], fase })));
}

/** Motivo para a opção não se aplicar à configuração, ou "" quando se aplica. */
export function motivoSemQuinzenal(config) {
  if (config.modeloEscala === "fixa") return "O revezamento quinzenal alterna duas semanas diferentes; use a escala mensal dinâmica.";
  const dias = config.diasTrabalho || [];
  if (!dias.includes(6)) return "O revezamento quinzenal do sábado exige que a empresa funcione aos sábados.";
  if (dias.includes(0)) return "O revezamento quinzenal do sábado está disponível para empresas que não funcionam aos domingos.";
  if (![1, 2, 3, 4, 5].every((d) => dias.includes(d))) return "O revezamento quinzenal do sábado exige funcionamento de segunda a sábado.";
  // Os dias permitidos para rotação são absolutos: a folga no sábado precisa estar entre eles.
  const permitidos = config.folgaDiasPermitidos || [];
  if (config.folgaTipo !== "fixa" && permitidos.some((d) => dias.includes(d)) && !permitidos.includes(6))
    return "O revezamento quinzenal coloca folga no sábado, que não está entre os dias permitidos para rotação (aba Folgas).";
  return "";
}
export const semanaDe = (data) => getMonday(dateFromKey(data));

/** Sábado sem intervalo e com mais de 4h15 de funcionamento recebe 15 min de intervalo
 * no meio do período, para permitir até 6h de trabalho. */
/** O sábado sem intervalo é um dia curto da semana? Só nesse caso a pausa de 15 min
 * aproveita o funcionamento (até 6h). Quando os dias úteis têm o mesmo horário, também
 * sem intervalo, a falta de almoço é o jeito como o horário foi informado: o sábado segue
 * a regra dos outros dias (intervalo legal), e a pausa curta o limitaria a 6h. */
export function sabadoMaisCurto(jornadaPorDia, diasTrabalho = [1, 2, 3, 4, 5]) {
  const sab = normalizarJornada(jornadaPorDia?.[6]);
  if (!sab) return !!jornadaPorDia?.[6];
  if (!sab.turnoUnico && sab.intervalo > 0) return false;
  const duracao = (j) => j.saida - j.entrada;
  const uteis = [1, 2, 3, 4, 5].filter((d) => diasTrabalho.includes(d))
    .map((d) => normalizarJornada(jornadaPorDia[d])).filter(Boolean);
  if (!uteis.length) return true;
  return uteis.some((j) => (!j.turnoUnico && j.intervalo > 0) || duracao(j) > duracao(sab));
}

export function sabadoComIntervalo(jornada, empresa = null) {
  // Sem intervalo: campos vazios ou turno único gravado com o intervalo na saída
  // (ex.: 08:00/12:00/12:00/12:00, como no quadro da Domínio). Ambos ficariam limitados
  // a 4h de trabalho (art. 71, § 1º, da CLT) sem a pausa de 15 min.
  const normal = normalizarJornada(jornada);
  if (!jornada || (jornada.intInicio && !normal?.turnoUnico)) return jornada;
  // Perfil individual (ex.: 10h–14h): o período de referência é o funcionamento da empresa.
  // Só quando o turno cabe inteiro nesse período: um turno que começa antes ou termina
  // depois (ex.: 23h–04h ou 14h–19h com a loja aberta das 6h às 15h30) mantém o próprio
  // horário, porque levá-lo para a abertura quebraria a interjornada.
  const periodo = (j) => {
    const a = timeToMin(j?.entrada), b = timeToMin(j?.saida);
    return Number.isFinite(a) && Number.isFinite(b) ? [a, b <= a ? b + 1440 : b] : null;
  };
  const doTurno = periodo(jornada), daEmpresa = periodo(empresa);
  const dentro = doTurno && daEmpresa && [-1440, 0, 1440].some((k) => doTurno[0] + k >= daEmpresa[0] && doTurno[1] + k <= daEmpresa[1]);
  const base = empresa?.entrada && empresa?.saida && dentro ? empresa : jornada;
  const entrada = timeToMin(base.entrada);
  let saida = timeToMin(base.saida);
  if (!Number.isFinite(entrada) || !Number.isFinite(saida)) return jornada;
  if (saida <= entrada) saida += 1440;
  if (saida - entrada <= 255) return jornada;
  // Almoço do sábado informado no horário da empresa (aba Jornada, ex.: 7h30–14h com 1h
  // às 11h): quem trabalha no sábado usa esse intervalo e cobre todo o funcionamento.
  const daBase = base === empresa ? normalizarJornada(empresa) : null;
  if (daBase && !daBase.turnoUnico && daBase.intervalo >= 15)
    return { ...jornada, entrada: base.entrada, saida: base.saida, intInicio: empresa.intInicio, intFim: empresa.intFim };
  const inicio = Math.round((entrada + (saida - entrada - 15) / 2) / 5) * 5;
  return { ...jornada, entrada: base.entrada, saida: base.saida, intInicio: minToTime(inicio), intFim: minToTime(inicio + 15) };
}
