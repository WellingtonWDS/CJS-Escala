import { equilibrarIntervalos } from "./equilibrio-intervalos.js";
import { duracaoIntervaloDoDia, jornadaComIntervaloDoDia } from "./politica-intervalo.js";
import { realocarHabilitados, faltaEstimadaComHabilitados } from "./realocar-habilitados.js";
import { alocarFolguistas, colaboradorFolguista, convocarFolguistas, dispensarFolguistas, coordenarAlmocosParaFolguistas } from "./folguista.js";
import { estimarContratacao, agruparSugestao } from "./estimar-contratacao.js";
import { funcionamentoDoDia } from "./janelas-planejamento.js";
import { recomendacoesJornadaCurta } from "./otimizador-cobertura.js";
import { contextoModelo, escalaFixa, diasDoModelo, conferirSuporteFixo, ocorrenciasDoModelo } from "./modelo-escala.js";
import { configDaEscala } from "./contexto-escala.js";
import { diagnosticarEquipe, compararPresencaAtual } from "./diagnostico-equipe.js";
import { aplicarRestricoesDia, validarRestricoes } from "./restricoes.js";
import { apurarComputoCCT } from "./computo-cct.js";
import { semanaComSabadoQuinzenal, planosQuinzenais, motivoSemQuinzenal, sabadoComIntervalo, sabadoMaisCurto } from "./revezamento-quinzenal.js";
import { motivoSemConsecutiva, consecutivosNoMes, planosConsecutivos } from "./folga-consecutiva.js";
import { createDomain } from "./index.js";
import {
  analisarCobertura,
  normalizarFuncao,
  validarDemanda,
} from "./cobertura.js";
import {
  normalizarJornada,
  jornadaValidaEstrutural,
  isoDate,
  dateFromKey,
  getMonday,
  diasNoMes,
} from "./datas-horas.js";
import {
  PRIMEIRA_FASE,
  VERSAO_REGRAS,
  dataValida,
  referenciaDia,
  intervaloMinimo,
} from "./ec141.js";
import { apurarSemana } from "./resumo-semanal.js";
import {
  configDoPerfil,
  perfilAtivo,
  verificarPerfil,
} from "./perfil-dominio.js";

function copiarConfig(state) {
  const { conversao, escalaGerada, ...config } = state;
  return structuredClone(config);
}
function periodo(config) {
  return `${config.ano}-${String(config.mes + 1).padStart(2, "0")}`;
}
function diasPeriodo(config, dias) {
  if (escalaFixa(config)) return diasDoModelo(config, dias);
  const prefix = periodo(config);
  return dias.filter(
    (d) => d.data.startsWith(prefix) && d.dia >= config.diaInicio,
  );
}
function semanas(dias) {
  const map = new Map();
  for (const d of dias) {
    const date = getMonday(dateFromKey(d.data));
    const key = isoDate(date.getFullYear(), date.getMonth(), date.getDate());
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(d);
  }
  return map;
}
function recalcular(config, escala) {
  const domain = createDomain(config);
  escala.validacoes = escala.resultado.map((r) => ({
    colaborador: r.colaborador,
    issues: domain.validarLegal(
      r.colaborador,
      r.dias,
      r.diasContexto,
      r.diasApuracao,
    ),
  }));
  escala.coberturaOperacional = analisarCobertura(config, escala.resultado);
  return escala;
}

/** A referência descreve os horários atuais, sem reduzi-los para o limite futuro. */
export function gerarReferenciaAtual(state) {
  conferirSuporteFixo(state);
  state = contextoModelo(state);
  const config = copiarConfig(state);
  config.tipoEscala = "6x1";
  config.modoRegime = "simulacao";
  config.regimeJornada = "atual44";
  config.planoFolgasConversao = {};
  config.folgasFimSemana = false;
  const instrumento = config.instrumentoColetivo || {};
  const inicioMes = isoDate(config.ano, config.mes, 1);
  const fimMes = isoDate(
    config.ano,
    config.mes,
    diasNoMes(config.mes, config.ano),
  );
  // Um instrumento de outro período não autoriza a referência atual.
  if (
    config.instrumentoCompensacao === "act_cct" &&
    dataValida(instrumento.inicio) &&
    dataValida(instrumento.fim) &&
    instrumento.inicio <= instrumento.fim &&
    (escalaFixa(config)
      ? instrumento.inicio > config.dataReferenciaFixa || instrumento.fim < config.dataReferenciaFixa
      : instrumento.inicio > fimMes || instrumento.fim < inicioMes)
  )
    config.instrumentoCompensacao = "nenhuma";
  config.adiarRestricoes = true;
  const domain = createDomain(config);
  const escala = domain.gerarDadosEscala();
  delete config.adiarRestricoes;
  for (const r of escala.resultado)
    for (const d of new Set([
      ...r.dias,
      ...r.diasContexto,
      ...r.diasApuracao,
    ])) {
      const proprio = perfilAtivo(r.colaborador)
        ? createDomain(configDoPerfil(config, r.colaborador) || config)
        : domain;
      const j = normalizarJornada(
        d.jornadaAplicada || proprio.obterJornadaDoDia(d.weekday),
      );
      const horas = d.reposicaoSabado
        ? d.horas
        : j
          ? (j.saida - j.entrada - j.intervalo) / 60
          : 0;
      d.horas = ["T", "FE"].includes(d.status) ? horas : 0;
      d.horasPrevistas = d.previstoOriginal ? horas : 0;
      domain.atualizarHorarioEfetivo(d);
      aplicarRestricoesDia(
        r.colaborador,
        d,
        configDoPerfil(config, r.colaborador) || config,
        (dia) =>
          Object.assign(
            dia,
            apurarComputoCCT(
              configDoPerfil(config, r.colaborador) || config,
              dia,
            ),
          ),
      );
    }
  for (const r of escala.resultado) {
    const proprio = configDoPerfil(config, r.colaborador) || config;
    if (proprio.sabadoCompensado)
      createDomain(proprio).ajustarSabadoCompensado(r.colaborador, [
        ...new Map(
          [...r.diasContexto, ...r.diasApuracao, ...r.dias].map((d) => [
            d.data,
            d,
          ]),
        ).values(),
      ]);
  }
  escala.referenciaAtual44 = true;
  escala.instrumentoReferencia = {
    base: config.instrumentoCompensacao,
    condicoes: structuredClone(config.instrumentoColetivo),
  };
  return { config, escala: recalcular(config, escala) };
}

function planosPossiveis(config, empresa, colaborador) {
  config = configDoPerfil(config, colaborador) || config;
  const origem = configDoPerfil(empresa, colaborador) || empresa;
  if (config.folgasFimSemana) return [[0, 6]];
  const operacionais = [...new Set(config.diasTrabalho)];
  const quantidade = Math.max(0, operacionais.length - 5);
  if (!quantidade) return [[]];
  // Dias marcados em "Dias permitidos" (aba Folgas) valem para todos, inclusive para
  // quem tem horário importado: o perfil individual só descreve as folgas atuais.
  const permitidos = (empresa.folgaDiasPermitidos || []).filter((d) =>
    operacionais.includes(d),
  );
  const atuaisPerfil = (origem.folgaDiasPermitidos || []).filter((d) => operacionais.includes(d));
  // Folga atual só é mantida (como preferência) quando está entre os dias permitidos.
  const atuais = (atuaisPerfil.length ? atuaisPerfil : operacionais).filter((d) =>
    !Array.isArray(config.diasFolgaProposta) || config.diasFolgaProposta.includes(d));
  // Na folga fixa, os dias marcados descrevem o repouso atual. Se não bastam para as
  // folgas da 5×2 (ex.: só o domingo), o novo repouso pode ir para qualquer dia de
  // funcionamento; se bastam (ex.: domingo, quarta e sábado marcados), a proposta usa
  // apenas os dias marcados, como na folga rotativa.
  const candidatos =
    !permitidos.length || (empresa.folgaTipo === "fixa" && permitidos.length < quantidade)
      ? operacionais
      : permitidos;
  // Pessoa a contratar com horário sugerido: as folgas vão primeiro para os dias fora
  // da sugestão (nesses dias ela não trabalha; ver gerarEscalaColaborador).
  const sugeridos = colaborador.aContratar ? (colaborador.restricoes?.horariosPermitidos || []).map((h) => h.dia) : [];
  const obrigatorias = sugeridos.length
    ? operacionais.filter((d) => !sugeridos.includes(d)).slice(0, quantidade)
    : origem.folgaTipo === "fixa"
      ? atuais.slice(0, Math.max(0, operacionais.length - 6))
      : [];
  const planos = [];
  for (let a = 0; a < candidatos.length; a++) {
    if (quantidade === 1) planos.push([candidatos[a]]);
    else
      for (let b = a + 1; b < candidatos.length; b++)
        planos.push([candidatos[a], candidatos[b]]);
  }
  return planos.filter((p) => obrigatorias.every((d) => p.includes(d)));
}

function feriadosDaEscala(escala) {
  const map = {};
  for (const r of escala.resultado)
    for (const d of [...r.diasContexto, ...r.diasApuracao, ...r.dias])
      if (d.feriado) map[d.data] = d.feriado;
  return map;
}
function gerarPessoa(config, escala, indice, feriados) {
  const domain = createDomain(config);
  const inicio = dateFromKey(escala.dataInicio);
  const mes = getMonday(new Date(config.ano, config.mes, 1));
  const inicioContexto = new Date(mes);
  inicioContexto.setDate(inicioContexto.getDate() - 7);
  const todos = domain.gerarEscalaColaborador(
    config.colaboradores[indice],
    indice,
    inicioContexto,
    dateFromKey(escala.dataFim),
    feriados,
  );
  return {
    colaborador: structuredClone(config.colaboradores[indice]),
    dias: todos.filter((d) => d.data >= escala.dataInicio),
    diasContexto: todos.filter((d) => dateFromKey(d.data) < inicio).slice(-7),
    diasApuracao: todos.filter((d) => dateFromKey(d.data) >= mes),
  };
}
function pontuacao(config, escala, cache, alvoDomingo = null) {
  // Folguistas assumem, a cada dia, a função com mais horas descobertas.
  alocarFolguistas(config, escala);
  // Habilitados em outra função contam onde a realocação poderá usá-los (estimativa).
  const faltantes = faltaEstimadaComHabilitados(config, escala.resultado);
  const domain = createDomain(config);
  // A carga do folguista vem depois da cobertura: ele existe para cobrir as folgas, e um
  // dia trabalhado com falta (ex.: sábado mais curto) vale mais que completar a meta.
  let erros = 0, deficit = 0, deficitFolguista = 0;
  for (const r of escala.resultado) {
    let valor = cache.get(r);
    if (!valor) {
      valor = [domain.validarLegal(r.colaborador, r.dias, r.diasContexto, r.diasApuracao)
        .filter((i) => i.severidade === "erro").length,
      [...semanas(r.dias).values()].filter((dias) => !semanaComSabadoQuinzenal(config, dias)).map((dias) => apurarSemana(r.colaborador, dias, config))
        .filter((a) => a.completa)
        .reduce((s, a) => s + Math.max(0, Math.round((a.alvo - a.computadas) * 60)), 0)];
      cache.set(r, valor);
    }
    erros += valor[0];
    if (r.colaborador.folguista) deficitFolguista += valor[1]; else deficit += valor[1];
  }
  // Cobrir uma faixa não autoriza deixar horas contratuais sem distribuição
  // quando existe um plano legal que completa a meta semanal. Primeiro mantém
  // legalidade e carga; entre planos equivalentes, minimiza as lacunas.
  // Com prioridade na cobertura (opção da proposta), a cobertura vem antes da
  // carga: a pessoa pode ficar abaixo do alvo semanal, sem redução salarial.
  const equilibrio = criteriosQuinzenais(config, escala);
  if (config.prioridadeProposta === "cobertura")
    return [erros, faltantes, deficit + deficitFolguista, ...criteriosDominicais(config, escala, alvoDomingo), ...equilibrio];
  return [erros, deficit, faltantes, deficitFolguista, ...criteriosDominicais(config, escala, alvoDomingo), ...equilibrio];
}

/* Revezamento quinzenal do sábado: depois da legalidade, da carga e da cobertura, a
 * equipe de cada função se divide o mais igualmente possível entre os sábados, e as
 * folgas em dia útil das semanas com sábado não se concentram no mesmo dia.
 * [diferença entre o sábado mais cheio e o mais vazio, somada por função;
 *  soma dos quadrados das folgas úteis por função e data]. */
const cacheQuinzenal = new WeakMap();
function criteriosQuinzenais(config, escala) {
  if (!config.folgasQuinzenal) return [0, 0];
  const sabados = new Map(), uteis = new Map();
  for (const r of escala.resultado) {
    let p = cacheQuinzenal.get(r);
    if (!p) {
      const dias = diasPeriodo(config, r.dias);
      p = { funcao: normalizarFuncao(r.colaborador.cargo),
        sabados: dias.filter((d) => d.weekday === 6).map((d) => [d.data, trabalhaNoDia(d) ? 1 : 0]),
        folgasUteis: dias.filter((d) => d.weekday >= 1 && d.weekday <= 5 && d.status === "F" && !d.feriado).map((d) => d.data) };
      cacheQuinzenal.set(r, p);
    }
    for (const [data, n] of p.sabados) {
      const k = `${p.funcao}|${data}`;
      sabados.set(k, (sabados.get(k) || 0) + n);
    }
    for (const data of p.folgasUteis) {
      const k = `${p.funcao}|${data}`;
      uteis.set(k, (uteis.get(k) || 0) + 1);
    }
  }
  const porFuncao = new Map();
  for (const [k, n] of sabados) {
    const f = k.split("|")[0];
    porFuncao.set(f, [...(porFuncao.get(f) || []), n]);
  }
  let diferenca = 0;
  for (const lista of porFuncao.values()) diferenca += Math.max(...lista) - Math.min(...lista);
  let concentracao = 0;
  for (const n of uteis.values()) concentracao += n * n;
  return [diferenca, concentracao];
}
const melhor = (a, b) => a.some((v, i) => v < b[i] && a.slice(0, i).every((n, j) => n === b[j]));

/* Inciso XV do art. 7º (EC 141): um dos dois repousos preferencialmente aos
 * domingos. "Preferencialmente" não se sobrepõe à legalidade, à carga contratual
 * nem à cobertura informada: entra como critério depois desses três. Sem
 * cobertura cadastrada, a preferência não esvazia o domingo: cada função mantém
 * ao menos a presença dominical atual reduzida na proporção de 6 para 5 dias. */
const trabalhaNoDia = (d) => ["T", "FE"].includes(d.status);
function presencaDominical(config, resultado) {
  const datas = new Set(), porFuncao = new Map();
  let trabalhados = 0;
  for (const r of resultado)
    for (const d of diasPeriodo(config, r.dias)) {
      if (dateFromKey(d.data).getDay() !== 0) continue;
      datas.add(d.data);
      if (!trabalhaNoDia(d)) continue;
      trabalhados++;
      const f = normalizarFuncao(r.colaborador.cargo);
      porFuncao.set(f, (porFuncao.get(f) || 0) + 1);
    }
  const n = datas.size || 1;
  return { domingos: datas.size, trabalhados,
    media: new Map([...porFuncao].map(([f, v]) => [f, v / n])) };
}
function coberturaInformada(config) {
  return config.coberturaAtiva === true && (config.demandasCobertura || []).length > 0;
}
export function alvoDominical(config, referencia) {
  if (config.folgasFimSemana || !(config.diasTrabalho || []).includes(0)) return null;
  const minimos = new Map();
  if (!coberturaInformada(config))
    for (const [f, v] of presencaDominical(config, referencia).media)
      if (v > 0) minimos.set(f, Math.max(1, Math.round((v * 5) / 6)));
  return { minimos };
}
const cacheDominical = new WeakMap();
function criteriosDominicais(config, escala, alvo) {
  if (!alvo) return [0, 0];
  const datas = new Set(), porFuncao = new Map();
  let trabalhados = 0;
  for (const r of escala.resultado) {
    let p = cacheDominical.get(r);
    if (!p) {
      const domingos = diasPeriodo(config, r.dias).filter((d) => dateFromKey(d.data).getDay() === 0);
      p = { datas: domingos.map((d) => d.data), trabalhados: domingos.filter(trabalhaNoDia).length,
        funcao: normalizarFuncao(r.colaborador.cargo) };
      cacheDominical.set(r, p);
    }
    for (const d of p.datas) datas.add(d);
    trabalhados += p.trabalhados;
    porFuncao.set(p.funcao, (porFuncao.get(p.funcao) || 0) + p.trabalhados);
  }
  const n = datas.size || 1;
  let abaixo = 0;
  for (const [f, minimo] of alvo.minimos)
    abaixo += Math.max(0, minimo - (porFuncao.get(f) || 0) / n);
  return [Math.round(abaixo * 100), trabalhados];
}
function ordenarPlanos(planos, cota) {
  // Garante que planos com folga no domingo sejam avaliados mesmo quando a cota
  // da busca não cobre todas as combinações.
  if (planos.length <= cota) return planos;
  const domingo = (p) => Array.isArray(p) && p.includes(0);
  return [...planos.filter(domingo), ...planos.filter((p) => !domingo(p))];
}
export function resumoDominical(config, resultado) {
  const operacional = (config.diasTrabalho || []).includes(0);
  let comFolga = 0, total = 0, domingos = 0;
  for (const r of resultado) {
    const dias = diasPeriodo(config, r.dias).filter((d) => dateFromKey(d.data).getDay() === 0 && d.status !== "NC");
    if (!dias.length) continue;
    total++;
    domingos = Math.max(domingos, dias.length);
    if (dias.some((d) => !trabalhaNoDia(d))) comFolga++;
  }
  return { operacional, pessoas: total, comFolga, semFolga: total - comFolga, domingos };
}

export function converterEscala(state, opcoes = {}) {
  conferirSuporteFixo(state);
  state = contextoModelo(state);
  if (escalaFixa(state)) opcoes = { ...opcoes,
    periodo: `${state.ano}-${String(state.mes + 1).padStart(2, "0")}` };
  for (const c of state.colaboradores) {
    const erros = validarRestricoes(c);
    if (erros.length) throw new Error(`${c.nome}: ${erros.join(" ")}`);
  }
  // A proposta 5×2 parte da escala 6×1. Quem está com o horário individual em uso fora
  // desse modelo (outro número de dias na semana ou regime em ciclo, ex.: 12×36) mantém
  // o regime atual na proposta: mesmos dias, horários e ciclo, sem mudança automática.
  // O aviso acompanha o resultado e os relatórios; a validação legal continua valendo.
  const regimesPreservados = [];
  for (const c of state.colaboradores)
    if (perfilAtivo(c)) {
      verificarPerfil(c);
      const p = c.quadroDominio;
      if (p.tipo === "ciclo") regimesPreservados.push({ id: c.id, nome: c.nome, descricao: "regime em ciclo, ex.: 12×36" });
      else if (p.modelo !== "6x1") {
        const dias = Object.values(p.semana || {}).filter((h) => h.status === "trabalho" || h.status === "compensado").length;
        regimesPreservados.push({ id: c.id, nome: c.nome, descricao: `${dias} dia${dias === 1 ? "" : "s"} de trabalho por semana${dias === 5 ? " — já é 5×2" : ""}` });
      }
    }
  const preservados = new Set(regimesPreservados.map((x) => x.id));
  if (
    state.tipoEscala !== "6x1" &&
    !state.colaboradores.every(
      (c) => perfilAtivo(c) && (c.quadroDominio.modelo === "6x1" || preservados.has(c.id)),
    )
  )
    throw new Error(
      "Preencha a escala atual no modelo 6×1 antes de converter.",
    );
  if (state.colaboradores.length && state.colaboradores.every((c) => preservados.has(c.id)))
    throw new Error(
      "Nenhum colaborador está em 6×1 para converter: todos estão com o horário individual em uso fora desse modelo (outro número de dias na semana ou regime em ciclo). Desmarque “Usar este horário individual na geração e cobertura” de quem deve ser convertido.",
    );
  if (!state.colaboradores.length)
    throw new Error("Cadastre ao menos um colaborador.");
  if (!state.diasTrabalho.length)
    throw new Error("Informe os dias de funcionamento da empresa.");
  if (!/^\d{4}-\d{2}$/.test(opcoes.periodo || ""))
    throw new Error("Informe o mês e o ano da proposta.");
  const [ano, mes] = opcoes.periodo.split("-").map(Number);
  if (mes < 1 || mes > 12 || ano < 2026 || ano > 2100)
    throw new Error("Período da proposta inválido.");
  if (!["automatico", "transicao42", "definitivo40"].includes(opcoes.fase))
    throw new Error("Escolha uma fase válida para a conversão.");
  if (
    opcoes.fase === "automatico" &&
    !escalaFixa(state) &&
    `${opcoes.periodo}-01` < PRIMEIRA_FASE.slice(0, 7) + "-01"
  )
    throw new Error(
      "A exigência do segundo repouso começa em dezembro de 2026. Escolha um período dessa fase ou uma simulação explícita.",
    );
  if (!["distribuir", "fim_semana", "quinzenal"].includes(opcoes.folgas))
    throw new Error("Escolha como distribuir as folgas da proposta.");
  if (opcoes.folgas === "quinzenal" && motivoSemQuinzenal(state))
    throw new Error(motivoSemQuinzenal(state));
  const cadaMeses = opcoes.folgas === "fim_semana" ? 0 : Number(opcoes.consecutiva) || 0;
  if (![0, 2, 3].includes(cadaMeses)) throw new Error("Escolha a periodicidade da folga consecutiva.");
  if (cadaMeses && motivoSemConsecutiva(state)) throw new Error(motivoSemConsecutiva(state));
  for (const c of state.colaboradores)
    if (
      !String(c.nome).trim() ||
      !String(c.cargo).trim() ||
      !Number.isFinite(Number(c.horasSemana)) ||
      c.horasSemana <= 0 ||
      c.horasSemana > 44
    )
      throw new Error(
        "Confira nome, função e carga contratual de todos os colaboradores.",
      );
  for (const dia of state.diasTrabalho)
    if (
      !jornadaValidaEstrutural(
        state.horarioPorDia
          ? state.jornadaPorDia[dia] || state.jornada
          : state.jornada,
      )
    )
      throw new Error(
        "Corrija os horários da escala atual antes de converter.",
      );
  if (state.coberturaAtiva)
    for (const d of state.demandasCobertura) {
      const erro = validarDemanda(d);
      if (erro) throw new Error(`Cobertura: ${erro}`);
    }
  const origem = state.escalaGerada
    ? {
        config: copiarConfig(configDaEscala(state)),
        escala: structuredClone(state.escalaGerada),
      }
    : gerarReferenciaAtual(state);
  const config = copiarConfig(state);
  // Regime atual preservado: a configuração individual dessas pessoas ignora as regras
  // da proposta (ver configDoPerfil) e a busca de ajustes não as altera.
  config.regimesPreservados = regimesPreservados;
  for (const c of config.colaboradores) if (preservados.has(c.id)) c.quadroDominio.preservarRegime = true;
  config.ano = ano;
  config.mes = mes - 1;
  config.diaInicio = 1;
  // Datas explícitas impedem que feriados locais da origem mudem de mês.
  config.feriados = [];
  config.feriadosConfigurados = [
    ...(config.feriadosConfigurados || []),
    ...state.feriados.map((f) => ({
      ...f,
      ano: f.ano ?? state.ano,
      mes: f.mes ?? state.mes,
    })),
  ];
  createDomain(config).inicializarFeriadosDoMes();
  const referencia = gerarReferenciaAtual(config);
  // Contratações simuladas: pessoas "a contratar" entram só na proposta (depois da
  // referência, que descreve a escala atual sem elas), com a carga
  // da fase (42h ou 40h) e horário e folgas definidos pela própria busca.
  const contratacoes = (opcoes.contratacoes || []).filter((x) => String(x?.funcao || "").trim()).slice(0, 30);
  if (contratacoes.length) {
    const numericos = config.colaboradores.every((c) => Number.isInteger(c.id));
    let proximo = numericos ? Math.max(0, ...config.colaboradores.map((c) => c.id)) + 1 : 1;
    // Funções existentes (cargos da equipe) que um folguista pode cobrir.
    const funcoesEquipe = new Map(config.colaboradores.filter((c) => !c.aContratar && String(c.cargo || "").trim())
      .map((c) => [normalizarFuncao(c.cargo), String(c.cargo).trim()]));
    contratacoes.forEach((x, i) => config.colaboradores.push(x.folguista ? colaboradorFolguista({
      id: numericos ? proximo++ : `a-contratar-${i + 1}`, indice: i + 1,
      funcoes: (Array.isArray(x.funcoes) && x.funcoes.length ? x.funcoes : [...funcoesEquipe.values()])
        .map((f) => funcoesEquipe.get(normalizarFuncao(f))).filter(Boolean),
    }) : {
      id: numericos ? proximo++ : `a-contratar-${i + 1}`,
      nome: `A contratar ${i + 1} — ${String(x.funcao).trim()}`,
      cargo: String(x.funcao).trim(),
      horasSemana: Math.min(44, Math.max(1, Number(x.horasSemana) || 40)),
      aContratar: true,
      // Sugestão do sistema: horário por dia da semana onde a função fica descoberta.
      ...(Array.isArray(x.horarios) && x.horarios.length ? { restricoes: { horariosPermitidos: x.horarios.map((h) => ({ dia: h.dia, entrada: h.entrada, saida: h.saida })) } } : {}),
    }));
  }
  config.horariosOrigemCobertura = {
    jornada: structuredClone(state.jornada),
    jornadaPorDia: structuredClone(state.jornadaPorDia),
    horarioPorDia: state.horarioPorDia,
    turnosRevezamento: state.turnosRevezamento,
    entradaTurnoB: state.entradaTurnoB,
  };
  config.folgasFixasOrigemCobertura =
    state.folgaTipo === "fixa"
      ? (state.folgaDiasPermitidos || [])
          .filter((d) => state.diasTrabalho.includes(d))
          .slice(0, Math.max(0, state.diasTrabalho.length - 6))
      : [];
  // Dias em que a proposta e a busca de ajustes podem colocar folga (aba Folgas). Na
  // folga fixa com dias insuficientes para a 5×2, qualquer dia de funcionamento.
  {
    const operacionais = [...new Set(state.diasTrabalho || [])];
    const marcados = (state.folgaDiasPermitidos || []).filter((d) => operacionais.includes(d));
    const quantidade = Math.max(0, operacionais.length - 5);
    config.diasFolgaProposta = !marcados.length || (state.folgaTipo === "fixa" && marcados.length < quantidade)
      ? null : marcados;
  }
  config.tipoEscala = "5x2";
  config.aplicarProposta5x2 = true;
  config.modoRegime = opcoes.fase === "automatico" ? "automatico" : "simulacao";
  // 42h antes de 16/12/2026: antecipação, com 8h24 diárias como pendência de acordo.
  config.antecipacao42 = opcoes.fase === "transicao42" &&
    (escalaFixa(state) ? String(state.dataReferenciaFixa) < PRIMEIRA_FASE : `${opcoes.periodo}-01` < PRIMEIRA_FASE);
  if (opcoes.fase !== "automatico") config.regimeJornada = opcoes.fase;
  config.folgasFimSemana = opcoes.folgas === "fim_semana";
  config.folgasQuinzenal = opcoes.folgas === "quinzenal";
  // Como completar a carga diária: estender a jornada (padrão) ou reduzir o almoço.
  config.ajusteCargaDiaria = ["intervalo", "manter"].includes(opcoes.ajusteCarga) ? opcoes.ajusteCarga : "jornada";
  config.prioridadeProposta = opcoes.prioridade === "cobertura" ? "cobertura" : "carga";
  config.folgaTipo = "fixa";
  config.planoFolgasConversao = {};
  // Horários atuais são referência; restrições explícitas e ACT/CCT limitam a proposta.
  config.horarioPorDia = true;
  config.jornadaPorDia = {};
  for (let dia = 0; dia < 7; dia++) {
    const fonte = state.horarioPorDia ? state.jornadaPorDia[dia] || state.jornada : state.jornada;
    config.jornadaPorDia[dia] = structuredClone(fonte);
  }
  // No revezamento quinzenal, o sábado sem intervalo ficaria limitado a 4h de trabalho
  // (art. 71, § 1º, da CLT). Com funcionamento maior, prevê 15 min de intervalo para
  // aproveitar o período aberto (até 6h de trabalho).
  // Também quando a cobertura exige gente no sábado e o sábado é o dia curto da semana:
  // permite um sábado de até 6h. Com o mesmo horário sem intervalo em todos os dias, o
  // sábado segue os demais (intervalo legal), sem ficar limitado a 6h.
  config.sabadoComPausa = config.folgasQuinzenal ||
    (config.coberturaAtiva !== false && (config.demandasCobertura || []).some((d) => d.diasSemana?.includes(6)) &&
      sabadoMaisCurto(config.jornadaPorDia, config.diasTrabalho));
  if (config.sabadoComPausa) config.jornadaPorDia[6] = sabadoComIntervalo(config.jornadaPorDia[6]);
  // Intervalo diferente em algum dia (aba Jornada, ex.: sábado com 15 min em vez de 1h).
  for (let dia = 0; dia < 7; dia++)
    config.jornadaPorDia[dia] = jornadaComIntervaloDoDia(config.jornadaPorDia[dia], duracaoIntervaloDoDia(config, dia),
      intervaloMinimo(config, isoDate(config.ano, config.mes, 1)));
  // Folga consecutiva periódica: neste mês, parte de cada função tem a segunda folga
  // colada ao domingo (sábado ou segunda); nos meses seguintes, os demais.
  const consecutivos = consecutivosNoMes(config.colaboradores.filter((c) => !preservados.has(c.id)), config.ano, config.mes, cadaMeses);
  config.folgaConsecutiva = cadaMeses ? { cadaMeses, ids: [...consecutivos], semOpcao: [] } : null;
  const planosPorPessoa = config.colaboradores.map((c) => {
    if (preservados.has(c.id)) return [null];
    const base = planosPossiveis(config, state, c);
    const planos = config.folgasQuinzenal ? planosQuinzenais(base) : base;
    if (!consecutivos.has(c.id)) return planos;
    const juntos = planosConsecutivos(planos);
    if (!juntos.length) config.folgaConsecutiva.semOpcao.push(c.id);
    return juntos.length ? juntos : planos;
  });
  if (planosPorPessoa.some((p) => !p.length))
    throw new Error(
      "Os dias permitidos para folga não comportam o 5×2. Revise as restrições de folga.",
    );
  // Plano inicial. No revezamento quinzenal, alterna a semana do sábado e o dia útil de
  // folga dentro de cada função (não pela posição no cadastro geral), para começar com a
  // equipe de cada função dividida igualmente entre os sábados.
  const posicaoNaFuncao = new Map(), contagem = new Map();
  for (const c of config.colaboradores) {
    const f = normalizarFuncao(c.cargo);
    posicaoNaFuncao.set(c.id, contagem.get(f) || 0);
    contagem.set(f, (contagem.get(f) || 0) + 1);
  }
  config.colaboradores.forEach((c, i) => {
    const planos = planosPorPessoa[i];
    let plano = planos[i % planos.length];
    if (config.folgasQuinzenal && planos.every((p) => p?.quinzenal)) {
      const k = posicaoNaFuncao.get(c.id), dias = [...new Set(planos.map((p) => p.comSabado[0]))];
      plano = planos.find((p) => p.fase === k % 2 && p.comSabado[0] === dias[Math.floor(k / 2) % dias.length])
        || planos.find((p) => p.fase === k % 2) || plano;
    }
    config.planoFolgasConversao[c.id] = plano;
  });
  // Folguistas entram sem dias: a convocação é feita depois, sobre as lacunas da equipe.
  let escala = dispensarFolguistas(createDomain(config).gerarDadosEscala());
  const feriados = feriadosDaEscala(escala);
  const cache = new WeakMap();
  const alvoDomingo = alvoDominical(config, referencia.escala.resultado);
  let score = pontuacao(config, escala, cache, alvoDomingo),
    tentativas = 0;
  // Busca limitada e determinística. Lacunas remanescentes não provam inviabilidade.
  const limiteBusca = Math.max(120, Math.min(2400, config.colaboradores.length * 42));
  const cotaPorPessoa = Math.max(1, Math.floor(limiteBusca / (config.colaboradores.length * 2)));
  for (let rodada = 0; rodada < 2; rodada++) {
    let mudou = false;
    for (
      let i = 0;
      i < config.colaboradores.length && tentativas < limiteBusca;
      i++
    ) {
      const c = config.colaboradores[i],
        anterior = escala.resultado[i];
      if (preservados.has(c.id) || c.folguista) continue;
      let escolhido = anterior,
        planoEscolhido = config.planoFolgasConversao[c.id];
      const planos = ordenarPlanos(planosPorPessoa[i], cotaPorPessoa);
      for (const plano of planos.slice(0, cotaPorPessoa)) {
        if (tentativas >= limiteBusca) break;
        tentativas++;
        config.planoFolgasConversao[c.id] = plano;
        escala.resultado[i] = gerarPessoa(config, escala, i, feriados);
        const atual = pontuacao(config, escala, cache, alvoDomingo);
        if (melhor(atual, score)) {
          score = atual;
          escolhido = escala.resultado[i];
          planoEscolhido = plano;
          mudou = true;
        }
      }
      config.planoFolgasConversao[c.id] = planoEscolhido;
      escala.resultado[i] = escolhido;
    }
    if (
      !mudou ||
      tentativas >= limiteBusca ||
      score.every((v) => v === 0)
    )
      break;
  }
  alocarFolguistas(config, escala);
  escala = realocarHabilitados(config, escala);
  // Intervalos equilibrados por função e dia (cobertura, função sem ninguém, pausas simultâneas).
  escala = equilibrarIntervalos(config, escala);
  // Folguistas (intermitentes): convocados só onde a equipe deixou lacunas.
  escala = coordenarAlmocosParaFolguistas(config, escala);
  escala = convocarFolguistas(config, escala, createDomain(config));
  config.escalaGerada = recalcular(config, escala);
  const conversao = {
    versaoRegras: VERSAO_REGRAS,
    origem,
    referencia,
    proposta: { config },
    opcoes: structuredClone(opcoes),
    tentativas,
    limiteBusca,
    buscaParcial: planosPorPessoa.some((p) => p.length > cotaPorPessoa) || tentativas >= limiteBusca,
  };
  conversao.comparacao = compararConversao(conversao);
  return conversao;
}

export function compararConversao(conversao) {
  const { config } = conversao.proposta;
  const escala = config.escalaGerada;
  recalcular(config, escala);
  const coberturaInformada = escala.coberturaOperacional;
  const inferida = !coberturaInformada.configurada;
  const cobertura = inferida
    ? compararPresencaAtual(config, conversao.referencia.escala.resultado, escala.resultado)
    : coberturaInformada;
  const antes = inferida
    ? { lacunas: [] }
    : analisarCobertura(
    { ...config, tipoEscala: "6x1" },
    conversao.referencia.escala.resultado,
  );
  const diagnostico = diagnosticarEquipe(config, escala.resultado, cobertura);
  diagnostico.referenciaInferida = inferida;
  if (inferida) diagnostico.limitacoes.unshift(
    "Sem cobertura operacional informada, a análise compara a presença da escala atual no mesmo período. Se essa presença precisar ser mantida, uma insuficiência exige reforço da equipe ou revisão da operação. Não presume atendimento durante os intervalos nem certifica a demanda real. A busca inicial não otimiza essa referência inferida; cadastre a cobertura para buscar ajustes dirigidos a ela.",
  );
  const grupos = new Map(
    diagnostico.funcoes.map((f) => [normalizarFuncao(f.funcao), f]),
  );
  const pessoas = escala.resultado.map((r) => {
    const dias = diasPeriodo(config, r.dias);
    const original = conversao.referencia.escala.resultado.find(
      (a) => a.colaborador.id === r.colaborador.id,
    );
    const anteriores = diasPeriodo(config, original?.dias || []);
    const soma = (list) => list.reduce((s, d) => s + d.horas, 0);
    const trabalho = (list) =>
      list.filter((d) => ["T", "FE"].includes(d.status)).length;
    // Intermitente (folguista): sem carga fixa, não há semana "abaixo do alvo".
    const deficits = r.colaborador.intermitente ? [] : [...semanas(escalaFixa(config) ? dias : r.dias).values()]
      .filter((s) => !semanaComSabadoQuinzenal(config, s))
      .map((s) => apurarSemana(r.colaborador, s, config))
      .filter((s) => s.completa && s.estado === "abaixo");
    return {
      id: r.colaborador.id,
      nome: r.colaborador.nome,
      funcao: r.colaborador.cargo,
      horasAntes: soma(anteriores),
      horasDepois: soma(dias),
      diasAntes: trabalho(anteriores),
      diasDepois: trabalho(dias),
      folgasAntes: anteriores.filter(
        (d) => !["T", "FE", "NC"].includes(d.status),
      ).length,
      folgasDepois: dias.filter((d) => !["T", "FE", "NC"].includes(d.status))
        .length,
      deficits: deficits.length,
    };
  });
  const erros = escala.validacoes.flatMap((v) =>
    ocorrenciasDoModelo(config, v.issues).filter((i) => i.severidade === "erro"),
  );
  const pendencias = escala.validacoes.flatMap((v) =>
    ocorrenciasDoModelo(config, v.issues).filter((i) => ["pendencia", "alerta"].includes(i.severidade)),
  );
  const dadosIncompletos = pendencias.some(
    (i) => i.tipo === "DADOS_DOMINIO" || i.tipo === "ADMISSAO_PARCIAL",
  );
  const capacidadeInsuficiente = [...grupos.values()].some(
    (g) => g.insuficiencias.length,
  );
  const naoAvaliada =
    !cobertura.configurada ||
    !cobertura.periodos.length ||
    diagnostico.avisos.length > 0;
  const status = naoAvaliada
    ? "nao_avaliada"
    : cobertura.lacunas.length
      ? capacidadeInsuficiente
        ? "insuficiente"
        : "ajustes"
      : erros.length
        ? "incompativel"
        : dadosIncompletos || pessoas.some((p) => p.deficits)
          ? "ajustes"
          : "suficiente";
  // Contratação sugerida: funções com capacidade insuficiente, pelo pico de faltantes.
  const cargaContratacao = referenciaDia(config, isoDate(config.ano, config.mes, 1)).horas;
  // Horas descobertas por função e carga sugerida para cada pessoa a contratar.
  const prefixo = `${config.ano}-${String(config.mes + 1).padStart(2, "0")}`;
  const estimativa = estimarContratacao(
    cobertura.lacunas.filter((l) => escalaFixa(config) || l.data.startsWith(prefixo)),
    { carga: Math.min(44, cargaContratacao || 40), funcionamento: (wd) => funcionamentoDoDia(config, wd) });
  const contratacaoSugerida = [...grupos.values()]
    .filter((g) => g.insuficiencias.length && g.pico > 0)
    .flatMap((g) => {
      const e = estimativa.find((x) => normalizarFuncao(x.funcao) === normalizarFuncao(g.funcao));
      return e?.pessoas.length ? agruparSugestao(g.funcao, e.pessoas)
        : [{ funcao: g.funcao, quantidade: Math.min(10, g.pico), horasSemana: Math.min(44, cargaContratacao || 40) }];
    });
  return {
    status,
    contratacaoSugerida,
    descobertoPorFuncao: estimativa.map((e) => ({ ...e, sugestao: agruparSugestao(e.funcao, e.pessoas) })),
    cargaContratacao: Math.min(44, cargaContratacao || 40),
    funcoesContratacao: [...new Map(config.colaboradores.filter((c) => !c.aContratar && String(c.cargo || "").trim())
      .map((c) => [String(c.cargo).trim().toLocaleLowerCase("pt-BR"), String(c.cargo).trim()])).values()],
    contratados: config.colaboradores.filter((c) => c.aContratar).map((c) => ({ id: c.id, nome: c.nome, funcao: c.cargo, horasSemana: c.horasSemana,
      ...(c.folguista ? (() => {
        // Intermitente: horas e dias convocados no mês da proposta.
        const dias = diasPeriodo(config, escala.resultado.find((r) => r.colaborador.id === c.id)?.dias || []).filter((d) => ["T", "FE"].includes(d.status));
        return { folguista: true, intermitente: true, funcoes: [...(c.funcoesHabilitadas || [])], diasConvocados: dias.length, horasConvocadas: dias.reduce((t, d) => t + d.horas, 0) };
      })() : {}) })),
    jornadaCurta: recomendacoesJornadaCurta(config, escala, cobertura.lacunas),
    domingo: {
      antes: resumoDominical(config, conversao.referencia.escala.resultado),
      depois: resumoDominical(config, escala.resultado),
    },
    baseCobertura: inferida ? "escala_atual" : "informada",
    coberturaReferencia: inferida ? cobertura : null,
    funcoes: [...grupos.values()],
    pessoas,
    erros: erros.length,
    pendencias: pendencias.length,
    avisos: diagnostico.avisos,
    // Pessoas fora do 6×1 com o regime atual mantido na proposta (aviso permanente).
    regimesPreservados: structuredClone(config.regimesPreservados || []),
    diagnostico,
    lacunas: cobertura.lacunas,
    faltantesAntes: antes.lacunas.reduce(
      (s, l) => s + ((l.fimMin - l.inicioMin) * l.faltantes) / 60,
      0,
    ),
    faltantesDepois: cobertura.lacunas.reduce(
      (s, l) => s + ((l.fimMin - l.inicioMin) * l.faltantes) / 60,
      0,
    ),
  };
}
