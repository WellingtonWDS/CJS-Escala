import { limiteDiarioPlanejado, referenciaDia, intervaloMinimo } from "./ec141.js";
import { normalizarJornada, timeToMin } from "./datas-horas.js";
import { janelaPermitida } from "./restricoes.js";
import { habilitadoPara } from "./funcoes.js";
import { folgasLiberadas } from "./perfil-dominio.js";
import { duracaoAlmocoEmpresa, duracaoIntervaloDoDia } from "./politica-intervalo.js";

export const planejamento5x2 = c => !!c.aplicarProposta5x2;

/** Horário de funcionamento da empresa no dia (aba Jornada), limite rígido
 * de entrada e saída, unido aos turnos individuais cadastrados. */
export function funcionamentoDoDia(config, weekday, colaborador = null) {
  // A configuração individual (perfil) guarda a Jornada da empresa à parte.
  const origem = config.funcionamentoEmpresa || config;
  const geral = normalizarJornada(origem.horarioPorDia ? origem.jornadaPorDia?.[weekday] || origem.jornada : origem.jornada);
  // Empresa aberta 24 horas: qualquer turno que comece no dia cabe, inclusive os que
  // terminam na madrugada seguinte (limites de jornada e descanso continuam valendo).
  if (origem.funcionamento24h ?? config.funcionamento24h) return { ...(geral || {}), entrada: 0, saida: 2880 };
  // Turnos individuais cadastrados (ex.: quadro da Domínio) mostram que a empresa
  // também está aberta nesses horários. Para planejar uma pessoa, vale o horário da
  // aba Jornada unido apenas ao turno dela: o turno de um colega (ex.: até 01h) não
  // estende o dia dos demais além do fechamento. Sem pessoa (conferência geral), a
  // união de todos os turnos.
  const unir = (turnos, base) => {
    let entrada = base?.entrada, saida = base?.saida;
    for (const c of turnos) {
      const q = c.quadroDominio;
      if (!q || q.ativo === false || q.tipo === "ciclo") continue;
      const dia = q.semana?.[weekday];
      // Folga atual fora dos dias permitidos, liberada na proposta: o dia usa o turno
      // que o perfil atribuiu, não só o horário da empresa (ver folgasLiberadas).
      const lib = dia?.status === "trabalho" ? null : folgasLiberadas(config, c);
      const liberado = lib?.dias.includes(weekday) ? lib.jornada : null;
      const j = dia?.status === "trabalho" ? normalizarJornada(dia.jornada) : liberado ? normalizarJornada(liberado) : null;
      if (!j) continue;
      entrada = entrada == null ? j.entrada : Math.min(entrada, j.entrada);
      saida = saida == null ? j.saida : Math.max(saida, j.saida);
    }
    return { entrada, saida };
  };
  let { entrada, saida } = unir(colaborador ? [colaborador] : config.colaboradores || [], geral);
  // Sem horário da empresa nem turno próprio no dia: a união dos turnos de todos.
  if (entrada == null && colaborador) ({ entrada, saida } = unir(config.colaboradores || [], geral));
  if (entrada == null) return null;
  // Margem para atividades antes da abertura / depois do fechamento (aba Jornada).
  const { antes, depois } = margensForaHorario(config, colaborador);
  return { ...(geral || {}), entrada: entrada - antes, saida: saida + depois };
}
const minutosMargem = (v) => Math.max(0, Math.min(240, Number(v) || 0));
/** Minutos antes da abertura e depois do fechamento. Por colaborador quando a aba
 * Jornada marca atividades fora do horário; sem pessoa (conferência geral), a maior
 * margem informada. Preenchimentos antigos usam a margem geral da empresa. */
export function margensForaHorario(config, colaborador = null) {
  const lista = config.atividadesForaHorario;
  if (lista === true) {
    if (colaborador) return { antes: minutosMargem(colaborador.margemAntes), depois: minutosMargem(colaborador.margemDepois) };
    const todos = config.colaboradores || [];
    return { antes: Math.max(0, ...todos.map((c) => minutosMargem(c.margemAntes))),
      depois: Math.max(0, ...todos.map((c) => minutosMargem(c.margemDepois))) };
  }
  if (lista === false) return { antes: 0, depois: 0 };
  return { antes: minutosMargem(config.margemAntesAbertura), depois: minutosMargem(config.margemDepoisFechamento) };
}
/** Menor pausa usada para caber a jornada no funcionamento: a pausa preenchida
 * pode ser reduzida até 1h (art. 71 da CLT), nunca abaixo disso. */
export const pausaMinimaPlanejada = (intervalo, minimo = 60) => (intervalo > minimo ? minimo : Math.max(0, intervalo || 0));

/** Duração do almoço definida na aba Jornada para a data (geral ou do dia da semana), ou
 * null. Na proposta, vale também para o horário individual importado (a Jornada prevalece
 * sobre a Configuração), exceto no regime preservado, gerado como na escala atual. */
export function almocoDefinidoNaJornada(config, data) {
  if (!planejamento5x2(config) || (config.perfilDominioId && config.usarHorasQuadro) || !data) return null;
  const doDia = duracaoIntervaloDoDia(config, new Date(`${data}T12:00:00Z`).getUTCDay());
  return doDia !== null ? doDia : duracaoAlmocoEmpresa(config, data);
}

/** Maior almoço do dia na proposta com "reduzir o almoço (mantém entrada e saída)": o
 * definido na Jornada, ou até 2h (art. 71 da CLT) quando não há duração definida. Nunca
 * abaixo do almoço do horário de referência. */
export function pausaMaximaDoDia(config, data, intervalo) {
  const definido = almocoDefinidoNaJornada(config, data);
  return Math.max(intervalo || 0, definido !== null ? definido : 120);
}

/** Menor pausa do dia na proposta. Com a duração do almoço definida na aba Jornada, ela é
 * respeitada: o almoço só é reduzido para completar a carga quando a opção escolhida é
 * "reduzir o almoço". Sem duração definida, pode cair até o mínimo legal. */
export function pausaMinimaDoDia(config, data, intervalo) {
  const minimo = intervaloMinimo(config, data);
  if (config?.ajusteCargaDiaria !== "intervalo" && almocoDefinidoNaJornada(config, data) !== null)
    return Math.max(0, intervalo || 0);
  return pausaMinimaPlanejada(intervalo, minimo);
}

/** Horas por dia nos dias longos quando a semana tem dias curtos que a pessoa sempre
 * trabalha (fora dos dias em que a folga pode cair, ex.: sábado das 8h às 14h): o que o
 * dia curto não comporta passa para os demais. 0 quando não há dia curto certo. */
function porDiaComDiasCurtos(config, colaborador, dia, semanal) {
  const folgas = config.diasFolgaProposta || config.folgaDiasPermitidos;
  if (!Array.isArray(folgas) || !folgas.length || !(semanal > 0)) return 0;
  let curtos = 0, capacidade = 0;
  for (const w of new Set(config.diasTrabalho || [])) {
    if (w === dia.weekday || folgas.includes(w)) continue;
    const j = normalizarJornada(config.horarioPorDia ? config.jornadaPorDia?.[w] || config.jornada : config.jornada);
    const f = funcionamentoDoDia(config, w, colaborador);
    if (!j || !f) continue;
    const cabe = Math.max(0, Math.min(j.saida, f.saida) - Math.max(j.entrada, f.entrada) - j.intervalo) / 60;
    if (cabe < semanal / 5) { curtos++; capacidade += cabe; }
  }
  return curtos && curtos < 5 ? (semanal - capacidade) / (5 - curtos) : 0;
}

/** O quadro atual é referência; o funcionamento da empresa é limite rígido.
 * Para completar a carga diária autorizada, a pausa pode ser reduzida até 1h
 * em vez de estender a saída. Restrição individual explícita também limita. */
export function janelaPlanejada(config, colaborador, dia, fonte, explorar = false) {
  const j = normalizarJornada(fonte);
  if (!j) return null;
  let delta = dia.turno === "B" ? timeToMin(config.entradaTurnoB) - j.entrada : 0;
  // Horário importado em empresa com dois turnos: o Turno A começa na entrada da empresa.
  if (dia.turno === "A" && config.turnosRevezamento && config.perfilDominioId && config.funcionamentoEmpresa) {
    const e = config.funcionamentoEmpresa;
    const empresa = normalizarJornada(e.horarioPorDia ? e.jornadaPorDia?.[dia.weekday] || e.jornada : e.jornada);
    if (empresa && Number.isFinite(empresa.entrada)) delta = empresa.entrada - j.entrada;
  }
  const deslocamento = Number.isFinite(delta) ? delta : 0;
  let inicio = j.entrada + deslocamento, fim = j.saida + deslocamento;
  if (planejamento5x2(config)) {
    for (const d of explorar && config.coberturaAtiva ? config.demandasCobertura || [] : []) {
      if (!d.diasSemana?.includes(dia.weekday) || !habilitadoPara(colaborador, d.funcao)) continue;
      const a = timeToMin(d.inicio), b = timeToMin(d.fim);
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      inicio = Math.min(inicio, a);
      fim = Math.max(fim, b + (b <= a ? 1440 : 0));
    }
    // O horário atual orienta, mas não limita a duração: a saída pode avançar até
    // a carga diária autorizada, sem ultrapassar o funcionamento da empresa.
    // No Turno B, o funcionamento é definido pelo próprio revezamento declarado.
    if (config.ajusteCargaDiaria === "manter") {
      // Manter o horário de hoje: só as folgas mudam; o dia não é estendido para
      // completar a carga (fica abaixo do alvo, sem redução salarial).
    } else if (config.ajusteCargaDiaria === "intervalo") {
      // Completar a carga no almoço: mantém entrada e saída atuais e reduz o intervalo
      // (mínimo de 1h); só estende a saída se nem assim couber.
      const semanalA = Math.min(Number(colaborador?.horasSemana) || 0, referenciaDia(config, dia.data, colaborador).horas);
      const porDia = Math.max(semanalA / 5, porDiaComDiasCurtos(config, colaborador, dia, semanalA));
      const precisa = Math.round(Math.min(limiteDiarioPlanejado(config, dia.data, colaborador), porDia) * 60) + pausaMinimaPlanejada(j.intervalo, intervaloMinimo(config, dia.data));
      fim = Math.max(fim, inicio + precisa);
    } else
      fim = Math.max(fim, inicio + Math.round(limiteDiarioPlanejado(config, dia.data, colaborador) * 60) + j.intervalo);
    // Com turno deslocado: o Turno A do horário importado começa na abertura e não passa
    // do fechamento. O Turno B que entra na primeira metade do funcionamento é entrada
    // escalonada da mesma operação (ex.: loja das 7h30 às 18h com B às 8h) e também fecha
    // com a empresa; entrando na segunda metade (ex.: Jornada das 8h às 18h com B às 14h),
    // é um segundo turno, que estende o funcionamento.
    const doDia = funcionamentoDoDia(config, dia.weekday, colaborador);
    const escalonado = doDia && dia.turno === "B" && inicio >= doDia.entrada &&
      inicio - doDia.entrada < (doDia.saida - doDia.entrada) / 2;
    const funcionamento = !deslocamento || (doDia && dia.turno === "A") || escalonado ? doDia : null;
    // Turno B dentro do funcionamento: ele fecha a empresa (a saída fica no fim da janela,
    // ver atualizarHorarioEfetivo). A janela começa na abertura para que a carga da semana
    // caiba quando um dia é curto (ex.: sábado até 14h); a entrada só antecipa o necessário.
    if (escalonado && deslocamento && config.turnosRevezamento) inicio = funcionamento.entrada;
    if (funcionamento) {
      // Jornada diária realmente necessária: carga da semana em cinco dias, até o limite diário.
      const semanal = Math.min(Number(colaborador?.horasSemana) || 0, referenciaDia(config, dia.data, colaborador).horas);
      const necessario = Math.round(Math.min(limiteDiarioPlanejado(config, dia.data, colaborador), semanal / 5) * 60) + pausaMinimaDoDia(config, dia.data, j.intervalo);
      inicio = Math.max(inicio, funcionamento.entrada);
      fim = Math.min(fim, funcionamento.saida);
      // Saída no fechamento: antecipa a entrada dentro do funcionamento (exceto ao
      // manter o horário de hoje).
      if (fim - inicio < necessario && config.ajusteCargaDiaria !== "manter") inicio = Math.max(funcionamento.entrada, fim - necessario);
    }
  }
  const permitida = janelaPermitida(colaborador, dia);
  if (planejamento5x2(config) && permitida) {
    // A janela explícita é a disponibilidade nova, inclusive se estiver em
    // outro turno. Preserva a entrada atual somente quando ela ainda cabe.
    if (explorar || inicio < permitida.inicio || inicio + j.intervalo >= permitida.fim)
      inicio = permitida.inicio;
    fim = permitida.fim;
  }
  return { inicio: Math.max(0, inicio, permitida?.inicio ?? 0),
    fim: Math.min(fim, permitida?.fim ?? Infinity), intervalo: j.intervalo,
    pausa: j.intInicio + deslocamento };
}
