import { sabadoComIntervalo } from "./revezamento-quinzenal.js";
import { ciclo12x36 } from "./computo-cct.js";
import {
  normalizarJornada,
  jornadaValidaEstrutural,
  minToTime,
  dateFromKey,
} from "./datas-horas.js";
import { dataValida } from "./ec141.js";
export function perfilAtivo(c) {
  return c?.quadroDominio && c.quadroDominio.ativo !== false;
}
export function verificarPerfil(c) {
  const p = c.quadroDominio;
  if (!perfilAtivo(c)) return;
  const dias = Object.values(p.tipo === "ciclo" ? p.ciclo : p.semana);
  if (
    !dias.length ||
    dias.some(
      (h) =>
        ![
          "folga",
          "trabalho",
          ...(p.tipo === "semanal" && p.semana[6] === h ? ["compensado"] : []),
        ].includes(h.status) ||
        (h.status === "trabalho" && !normalizarJornada(h.jornada)),
    )
  )
    throw new Error(
      `${c.nome}: revise os dias e horários não informados no cadastro importado.`,
    );
  if (!Number.isFinite(c.horasSemana) || c.horasSemana <= 0)
    throw new Error(`${c.nome}: informe a carga de referência no cadastro.`);
  if (p.tipo === "ciclo" && !dataValida(p.ancora))
    throw new Error(
      `${c.nome}: informe uma data válida para o 1º dia do ciclo.`,
    );
}
export function limitarJornada(fonte, limite) {
  const j = normalizarJornada(fonte);
  if (!j) return fonte;
  const horas = Math.min(limite, (j.saida - j.entrada - j.intervalo) / 60),
    fim = j.entrada + horas * 60 + j.intervalo;
  const pausa = Math.min(j.intInicio, fim - j.intervalo);
  return {
    ...fonte,
    intInicio: minToTime(j.turnoUnico ? fim : pausa),
    intFim: minToTime(j.turnoUnico ? fim : pausa + j.intervalo),
    saida: minToTime(fim),
  };
}
/** Dias de folga atual (horário semanal importado) que a proposta 5×2 pode ocupar, com o
 * horário mais frequente da pessoa para trabalhar neles. Fora dos dias permitidos para
 * folga, a folga atual não é mantida; num dia permitido, é só preferência do plano
 * (planosPossiveis em conversao.js) e cede, por exemplo, ao domingo de repouso legal. */
export function folgasLiberadas(config, c) {
  const p = c?.quadroDominio;
  if (!perfilAtivo(c) || p.tipo !== "semanal" || p.preservarRegime || !config?.aplicarProposta5x2 || !Array.isArray(config.diasFolgaProposta)) return null;
  const abertos = config.diasEmpresa || config.diasTrabalho || [];
  const dias = [0, 1, 2, 3, 4, 5, 6].filter((d) => abertos.includes(d) && p.semana?.[d]?.status === "folga");
  if (!dias.length) return null;
  const contagem = new Map();
  for (const [d, h] of Object.entries(p.semana))
    if (h.status === "trabalho" && normalizarJornada(h.jornada)) {
      const chave = JSON.stringify(h.jornada);
      contagem.set(chave, (contagem.get(chave) || 0) + (Number(d) === 6 ? 0.5 : 1));
    }
  const maisFrequente = [...contagem].sort((a, b) => b[1] - a[1])[0]?.[0];
  return maisFrequente ? { dias, jornada: JSON.parse(maisFrequente) } : null;
}
export function configDoPerfil(state, c) {
  if (!perfilAtivo(c) || state.perfilDominioId === c.id) return null;
  const p = c.quadroDominio,
    // Regime atual preservado na proposta (fora do 6×1): gerado como na escala atual.
    preservar = !!state.aplicarProposta5x2 && !!p.preservarRegime,
    proposta = !!state.aplicarProposta5x2 && !preservar;
  const fonte =
    Object.values(p.tipo === "ciclo" ? p.ciclo : p.semana).find(
      (h) => h.status === "trabalho",
    )?.jornada || state.jornada;
  const plantao12 = ciclo12x36(state, p);
  const tipo = proposta
    ? "5x2"
    : p.tipo === "ciclo"
      ? plantao12
        ? "12x36"
        : "custom"
      : p.modelo;
  const config = {
    ...state,
    perfilDominioId: c.id,
    // Dias de funcionamento da empresa (o perfil troca diasTrabalho pelos dias da pessoa).
    diasEmpresa: state.diasEmpresa || state.diasTrabalho,
    funcionamentoEmpresa: state.funcionamentoEmpresa || { jornada: state.jornada, jornadaPorDia: state.jornadaPorDia, horarioPorDia: state.horarioPorDia, funcionamento24h: !!state.funcionamento24h },
    tipoEscala: tipo,
    jornada: fonte,
    jornadaPorDia: {},
    horarioPorDia: true,
    // Na proposta, os turnos A/B da aba Jornada também valem para quem tem horário
    // importado: o Turno A segue a entrada da empresa e o B, a entrada declarada.
    turnosRevezamento: !!(proposta && state.turnosRevezamento && p.tipo === "semanal" && !plantao12),
    folgasFimSemana: proposta ? state.folgasFimSemana : false,
    folgaTipo: "fixa",
    usarHorasQuadro: !proposta,
    sabadoCompensado:
      !proposta && p.tipo === "semanal" && p.semana[6]?.status === "compensado",
  };
  const dias = Object.entries(p.semana)
    .filter(
      ([, h]) =>
        h.status === "trabalho" ||
        (h.status === "compensado" &&
          (!proposta || jornadaValidaEstrutural(h.jornada))),
    )
    .map(([d]) => Number(d));
  config.diasTrabalho = p.tipo === "ciclo" ? [0, 1, 2, 3, 4, 5, 6] : dias;
  config.folgaDiasPermitidos = proposta
    ? state.folgaDiasPermitidos
    : [0, 1, 2, 3, 4, 5, 6].filter((d) => !dias.includes(d));
  for (const [d, h] of Object.entries(p.semana))
    if (
      h.status === "trabalho" ||
      (h.status === "compensado" && jornadaValidaEstrutural(h.jornada))
    )
      config.jornadaPorDia[d] = h.jornada;
  // Folga atual na proposta: o dia passa a poder ser trabalhado, com o horário mais
  // frequente da pessoa, e as folgas da 5×2 saem dos dias permitidos (aba Folgas). A folga
  // atual num dia permitido continua como preferência (ver folgasLiberadas).
  const liberadas = proposta ? folgasLiberadas(state, c) : null;
  if (liberadas) {
    for (const d of liberadas.dias) config.jornadaPorDia[d] = { ...liberadas.jornada };
    config.diasTrabalho = [...config.diasTrabalho, ...liberadas.dias].sort((a, b) => a - b);
  }
  // Revezamento quinzenal na proposta: sábado sem intervalo ganha 15 min para permitir
  // até 6h de trabalho dentro do funcionamento (ver revezamento-quinzenal.js).
  if (proposta && (state.folgasQuinzenal || state.sabadoComPausa) && config.jornadaPorDia[6])
    // Na empresa 24 horas, o horário da Jornada é só o turno padrão: não serve de referência.
    config.jornadaPorDia[6] = sabadoComIntervalo(config.jornadaPorDia[6], state.funcionamento24h ? null : state.jornadaPorDia?.[6]);
  if (config.sabadoCompensado)
    config.jornadaPorDia[6] = p.semana[6].jornada || {
      entrada: "",
      intInicio: "",
      intFim: "",
      saida: "",
    };
  if (p.tipo === "ciclo" && !proposta)
    config.cicloQuadro = { dias: p.ciclo, ancora: p.ancora };
  if (plantao12) {
    config.ancora12x36 = p.ancora;
    config.horarioPorDia = false;
  }
  if (preservar) {
    config.aplicarProposta5x2 = false;
    config.regimePreservado = true;
    delete config.planoFolgasConversao;
  }
  return config;
}
export function diaDoCiclo(config, date) {
  const ciclo = config.cicloQuadro;
  const anchor = dateFromKey(ciclo.ancora);
  const serial = (d) =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  const n = Object.keys(ciclo.dias).length;
  const idx = ((((serial(date) - serial(anchor)) % n) + n) % n) + 1;
  return ciclo.dias[idx];
}
