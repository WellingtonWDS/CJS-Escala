import { addDays, dateFromKey, getMonday, isoDate } from "./datas-horas.js";

export const escalaFixa = (config) => config.modeloEscala === "fixa";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
/** Explica por que as datas da análise da escala fixa são as da semana de cálculo,
 * e não a data de referência informada. Vazio fora da escala fixa. */
export function explicacaoSemanaFixa(config) {
  if (!escalaFixa(config)) return "";
  let periodo;
  try { periodo = periodoModelo(config); } catch { return ""; }
  const ref = dateFromKey(config.dataReferenciaFixa), inicio = dateFromKey(periodo.inicio);
  const primeiro = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const br = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  const mes = `${MESES[ref.getMonth()]} de ${ref.getFullYear()}`;
  return `Na escala mensal fixa, as contas usam a primeira semana completa, de segunda a domingo, do mês da data de referência. A data de referência é ${br(ref)}; ${mes} começa ${primeiro.getDay() === 0 || primeiro.getDay() === 6 ? "num" : "numa"} ${SEMANA[primeiro.getDay()]}, então a primeira semana completa vai de segunda ${br(inicio)} a domingo ${br(addDays(inicio, 6))}. As datas desta análise são dessa semana e valem para o mesmo dia da semana em todas as semanas (por exemplo, ${br(addDays(inicio, 5))} = todos os sábados). A fase da jornada segue a data de referência, não essa semana.`;
}
export function dataReferenciaFixa(config) {
  const value = config.dataReferenciaFixa;
  const date = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? dateFromKey(value) : null;
  if (!date || Number.isNaN(date.getTime()) ||
      isoDate(date.getFullYear(), date.getMonth(), date.getDate()) !== value ||
      date.getFullYear() < 2026 || date.getFullYear() > 2100)
    throw new Error("Informe uma data de referência válida para a escala fixa (2026 a 2100).");
  return value;
}

/** O calendário interno serve somente para verificar a repetição e seus descansos.
 * Não representa uma aplicação do padrão a datas reais. Nunca altera o cadastro. */
export function contextoModelo(config) {
  if (!escalaFixa(config) || config.contextoFixo) return config;
  const date = dateFromKey(dataReferenciaFixa(config));
  return {
    ...config,
    contextoFixo: true,
    ano: date.getFullYear(), mes: date.getMonth(), diaInicio: 1,
    folgaTipo: "fixa",
    colaboradores: config.colaboradores.map((c) => colaboradorRecorrente(c, config)),
  };
}

/** Semana de referência do padrão fixo (primeira semana completa do mês da data de
 * referência), sem depender do restante do contexto. */
function semanaReferenciaFixa(config) {
  const ref = config?.dataReferenciaFixa;
  if (!ref || !/^\d{4}-\d{2}-\d{2}$/.test(ref)) return null;
  const date = dateFromKey(ref);
  const primeira = new Date(date.getFullYear(), date.getMonth(), 1);
  let inicio = getMonday(primeira);
  if (inicio < primeira) inicio = addDays(inicio, 7);
  return Array.from({ length: 7 }, (_, i) => addDays(inicio, i));
}
const chaveData = (d) => isoDate(d.getFullYear(), d.getMonth(), d.getDate());

/** Restrições por data no padrão fixo. O padrão é uma semana que se repete; um período
 * (férias, afastamento, bloqueio) que alcança a semana de referência vale, nos mesmos
 * dias da semana, em todas as semanas do padrão — a pessoa não é escalada nem conta na
 * cobertura nesses dias. Períodos fora da semana de referência não mudam o padrão (são
 * avisados na validação). Sem a configuração, apenas retira os períodos. */
export function colaboradorRecorrente(colaborador, config = null) {
  const periodos = colaborador.restricoes?.periodos || [];
  if (!periodos.length || colaborador.restricoes?.periodosRecorrentes) return colaborador;
  const semana = config ? semanaReferenciaFixa(config) : null;
  const recorrentes = [];
  if (semana) {
    const inicio = addDays(semana[0], -70);
    for (const p of periodos) {
      const dias = new Set(semana.filter((d) => p.inicio <= chaveData(d) && chaveData(d) <= p.fim).map((d) => d.getDay()));
      if (!dias.size) continue;
      for (let i = 0; i < 154; i++) {
        const d = addDays(inicio, i);
        if (dias.has(d.getDay())) recorrentes.push({ tipo: p.tipo, inicio: chaveData(d), fim: chaveData(d) });
      }
    }
  }
  return { ...colaborador, restricoes: { ...colaborador.restricoes, periodos: recorrentes, periodosRecorrentes: true, periodosOriginais: periodos } };
}

/** Situação de cada período no padrão fixo, para o aviso da validação. */
export function periodosNoPadraoFixo(colaborador, config) {
  const semana = semanaReferenciaFixa(config);
  const r = colaborador.restricoes || {};
  return ((r.periodosRecorrentes ? r.periodosOriginais : r.periodos) || []).map((p) => ({
    ...p,
    aplicado: !!semana?.some((d) => p.inicio <= chaveData(d) && chaveData(d) <= p.fim),
    semana: semana ? { inicio: chaveData(semana[0]), fim: chaveData(semana[6]) } : null,
  }));
}

/** Uma semana completa, com o domingo anterior disponível no contexto noturno. */
export function periodoModelo(config) {
  config = contextoModelo(config);
  if (!escalaFixa(config)) return null;
  const primeira = new Date(config.ano, config.mes, 1);
  let inicio = getMonday(primeira);
  if (inicio < primeira) inicio = addDays(inicio, 7);
  const chave = (d) => isoDate(d.getFullYear(), d.getMonth(), d.getDate());
  return { inicio: chave(inicio), fim: chave(addDays(inicio, 6)) };
}

export function diasDoModelo(config, dias) {
  const periodo = periodoModelo(config);
  return periodo ? dias.filter((d) => d.data >= periodo.inicio && d.data <= periodo.fim) : dias;
}

export function ocorrenciasDoModelo(config, issues) {
  if (!escalaFixa(config)) return issues;
  const vistas = new Set();
  return issues.filter((i) => {
    const texto = i.mensagem.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (data) => String(dateFromKey(data).getDay()));
    const key = `${i.tipo}/${i.severidade}/${texto}`;
    if (vistas.has(key)) return false;
    vistas.add(key); return true;
  });
}

export function conferirSuporteFixo(config) {
  if (!escalaFixa(config)) return;
  dataReferenciaFixa(config);
  if (config.tipoEscala === "12x36" || config.colaboradores.some(
    (c) => c.quadroDominio?.ativo !== false && c.quadroDominio?.tipo === "ciclo"))
    throw new Error("O ciclo 12×36 não se repete nos mesmos dias da semana. Utilize a escala mensal dinâmica para esses colaboradores.");
  const i = config.instrumentoColetivo || {};
  if (config.instrumentoCompensacao === "act_cct" && (i.repousoMensal || i.compensacaoHoras))
    throw new Error("Compensação de repousos ou apuração de horas por período exige datas reais. Utilize a escala mensal dinâmica ou revise as condições do ACT/CCT para um padrão semanal.");
}
