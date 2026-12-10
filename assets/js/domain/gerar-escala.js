import { pausasConfiguradas, pausasForaDaJornada, minutosPausasDoDia, afastarAlmocoDasPausas } from "./pausas-extras.js";
import { planejamento5x2, pausaMinimaDoDia, pausaMaximaDoDia, funcionamentoDoDia, margensForaHorario } from "./janelas-planejamento.js";
import { analisarRateioSemanal } from "./rateio-semanal.js";
import { ajustarIntervaloDaProposta, iniciosIntervalo } from "./politica-intervalo.js";
import { apurarSemana } from "./resumo-semanal.js";
import { janelaDaProposta } from "./janela-proposta.js";
import { contextoModelo, escalaFixa, conferirSuporteFixo, colaboradorRecorrente } from "./modelo-escala.js";
import {
  aplicarRestricoesDia,
  validarRestricoes,
  bloqueioNaData,
} from "./restricoes.js";
import {
  apurarComputoCCT,
  politicaPlantaoDeclarada,
  computoDaJornada,
} from "./computo-cct.js";
import {
  referenciaDia,
  limiteDiario,
  referenciaSemana,
  instrumentoValido,
  VERSAO_REGRAS,
  intervaloMinimo,
} from "./ec141.js";
import { createPlanejadorFolgas } from "./folgas-semana.js";
import { ehPlanoQuinzenal, folgasDoPlanoQuinzenal } from "./revezamento-quinzenal.js";
import { domingoDevido, conferirDescansos, descansoMinimo, repousoDoDia } from "./descanso.js";
import { createDomain } from "./index.js";
import {
  configDoPerfil,
  verificarPerfil,
  diaDoCiclo,
} from "./perfil-dominio.js";
import { distribuirCargaComAbonos } from "./distribuicao-horas.js";
import { calcularPausaEfetiva, analisarCobertura } from "./cobertura.js";
import {
  jornadaValidaEstrutural,
  diasNoMes,
  isoDate,
  dateFromKey,
  timeToMin,
  minToTime,
  intervaloMin,
  getMonday,
  weekKey,
  addDays,
  normalizarJornada,
} from "./datas-horas.js";

export function createGerador(state, jornada, feriados, validacao) {
  const { obterJornadaDoDia, obterTurno } = jornada;
  const { feriadosNacionais } = feriados;
  const { validarCobertura, validarLegal } = validacao;
  function diasDaSemanaDaEscala(date, idx) {
    /*
     * state.diasTrabalho = dias operacionais da empresa.
     * A escala determina quantos desses dias o colaborador trabalha.
     * Dias não operacionais já são folga e não entram como dias trabalhados.
     */
    const operacionais = [
      ...new Set((state.diasTrabalho || []).filter((d) => d >= 0 && d <= 6)),
    ].sort((a, b) => a - b);
    if (state.tipoEscala === "12x36") return [];
    if (state.tipoEscala === "5x2" && state.folgasFimSemana) {
      return operacionais.filter((d) => d === 0 || d === 6);
    }

    const alvo =
      state.tipoEscala === "5x2"
        ? 5
        : state.tipoEscala === "6x1"
          ? referenciaDia(state, addDays(getMonday(date), 6)).folgas === 2 &&
            !instrumentoValido(
              state,
              isoDate(date.getFullYear(), date.getMonth(), date.getDate()),
              "repousoMensal",
            )
            ? 5
            : 6
          : operacionais.length;

    const quantidadeFolgasOperacionais = Math.max(
      0,
      operacionais.length - alvo,
    );
    let planoConversao =
      state.planoFolgasConversao?.[state.colaboradores[idx]?.id];
    // Revezamento quinzenal: alterna a semana com sábado e a de segunda a sexta.
    if (ehPlanoQuinzenal(planoConversao)) planoConversao = folgasDoPlanoQuinzenal(planoConversao, getMonday(date));
    if (Array.isArray(planoConversao))
      return comDomingo(
        planoConversao
          .filter((d) => operacionais.includes(d))
          .slice(0, quantidadeFolgasOperacionais),
        date, idx, operacionais, quantidadeFolgasOperacionais,
      );
    if (quantidadeFolgasOperacionais === 0) return [];

    const permitidos = (state.folgaDiasPermitidos || []).filter((d) =>
      operacionais.includes(d),
    );
    const candidatos = permitidos.length ? permitidos : operacionais;

    if (!candidatos.length) return [];

    if (state.folgaTipo === "fixa" || escalaFixa(state)) {
      return candidatos.slice(0, quantidadeFolgasOperacionais);
    }

    const monday = getMonday(date);
    const rotacionar = (segunda) => {
      const serial =
        Date.UTC(segunda.getFullYear(), segunda.getMonth(), segunda.getDate()) /
        86400000;
      const desloc = (Math.abs(Math.floor(serial)) + idx) % candidatos.length;
      return candidatos
        .slice(desloc)
        .concat(candidatos.slice(0, desloc))
        .slice(0, quantidadeFolgasOperacionais);
    };
    const folgas = rotacionar(monday);
    if (quantidadeFolgasOperacionais === 2 && folgas.length === 2) {
      // Segunda=0 ... domingo=6. Preservar a última folga nominal torna a
      // decisão estável entre meses, sem depender do início da geração.
      const ordem = (dia) => (dia + 6) % 7;
      const anteriores = rotacionar(addDays(monday, -7));
      const ultimaAnterior = anteriores.reduce((a, b) =>
        ordem(a) > ordem(b) ? a : b,
      );
      const primeira = ordem(folgas[0]) < ordem(folgas[1]) ? 0 : 1;
      if (ordem(folgas[primeira]) > ordem(ultimaAnterior)) {
        // Antecipar uma das duas folgas evita sete dias consecutivos sem
        // acrescentar um terceiro repouso. O dia já pertence aos permitidos.
        folgas[primeira] = ultimaAnterior;
      }
    }
    return state.folgaTipo === "fixa" ? folgas : comDomingo(folgas, date, idx, operacionais, quantidadeFolgasOperacionais);
  }

  /** Rodízio do repouso dominical (Lei 10.101/2000, art. 6º; CLT, art. 386; Portaria
   * MTE 2.041/2026, art. 5º): na semana devida, a última folga passa para o domingo.
   * A primeira folga é preservada para não criar sete dias seguidos de trabalho. Com a
   * empresa fechada em algum dia da semana, resta uma única folga a escolher: ela passa
   * para o domingo, e o dia fechado continua garantindo o repouso semanal. */
  function comDomingo(folgas, date, idx, operacionais, quantidade) {
    const fechada = operacionais.length < 7;
    if (escalaFixa(state) || !operacionais.includes(0) || folgas.includes(0) || folgas.length !== quantidade
      || !(quantidade === 2 || (quantidade === 1 && fechada)))
      return folgas;
    const colab = state.colaboradores[idx] || {};
    // O repouso dominical previsto em lei prevalece sobre a lista de dias permitidos:
    // comércio a cada 3 semanas (Lei 10.101/2000), empregadas a cada 2 (art. 386 da CLT)
    // e os demais a cada 4 (Portaria MTE 2.041/2026, art. 5º, § 5º). É a única exceção
    // à lista de dias da rotação.
    if (!domingoDevido(state, colab, getMonday(date), idx)) return folgas;
    if (quantidade === 1) return [0];
    const ordem = (dia) => (dia + 6) % 7;
    const ultima = ordem(folgas[0]) > ordem(folgas[1]) ? 0 : 1;
    const nova = folgas.slice();
    nova[ultima] = 0;
    return nova;
  }

  /** Descanso mínimo entre jornadas com repouso intercalado (24h + 11h; Portaria MTE
   * 2.041/2026, art. 4º, § 2º). Atrasa a entrada do dia seguinte ao repouso, sem
   * alterar a carga; na escala fixa, o mesmo ajuste vale para todas as semanas. */
  function garantirDescansos(periodo) {
    if (state.tipoEscala === "12x36") return;
    const ordenados = periodo.slice().sort((a, b) => a.data.localeCompare(b.data));
    const ajustavel = (d) => d.status === "T" && !d.reposicaoSabado && !d.restricao;
    const aplicar = (d, minutos) => {
      const novo = Math.ceil(minutos / 5) * 5;
      if (novo <= 0 || novo > 360) return false;
      if (state.aplicarProposta5x2 && d.jornadaAplicada) {
        let fecha = timeToMin(d.jornadaAplicada.saida);
        if (fecha <= timeToMin(d.jornadaAplicada.entrada)) fecha += 1440;
        if (d.saidaMin + novo - (d.ajusteDescansoMin || 0) > fecha) return false;
      }
      d.ajusteDescansoMin = novo;
      atualizarHorarioEfetivo(d);
      return true;
    };
    if (escalaFixa(state)) {
      const porDia = new Map();
      for (const f of conferirDescansos(state, ordenados))
        if (ajustavel(f.dia)) porDia.set(f.dia.weekday, Math.max(porDia.get(f.dia.weekday) || 0, f.minimo - f.real));
      for (const [weekday, minutos] of porDia) {
        const alvo = ordenados.filter((d) => d.weekday === weekday && ajustavel(d));
        // Todas as semanas recebem o mesmo horário para manter o padrão recorrente.
        if (alvo.every((d) => d.saidaMin + Math.ceil(minutos / 5) * 5 - d.entradaMin <= 1440)) alvo.forEach((d) => aplicar(d, minutos));
      }
      return;
    }
    for (let guarda = 0; guarda < ordenados.length; guarda++) {
      const falha = conferirDescansos(state, ordenados).find((f) => ajustavel(f.dia) && !f.dia.ajusteDescansoMin);
      if (!falha || !aplicar(falha.dia, falha.minimo - falha.real)) break;
    }
  }

  function escolherFolgasSemana(date, idx) {
    return diasDaSemanaDaEscala(date, idx);
  }

  function gerarEscalaColaborador(
    colab,
    idx,
    dataInicio,
    dataFim,
    feriadosMap,
  ) {
    if (escalaFixa(state)) {
      colab = colaboradorRecorrente(colab, state);
      feriadosMap = {};
    }
    verificarPerfil(colab);
    const errosRestricoes = validarRestricoes(colab);
    if (errosRestricoes.length)
      throw new Error(`${colab.nome}: ${errosRestricoes.join(" ")}`);
    const individual = configDoPerfil(state, colab);
    if (individual)
      return createDomain(individual).gerarEscalaColaborador(
        colab,
        idx,
        dataInicio,
        dataFim,
        feriadosMap,
      );
    dataInicio = new Date(
      dataInicio.getFullYear(),
      dataInicio.getMonth(),
      dataInicio.getDate(),
    );
    dataFim = new Date(
      dataFim.getFullYear(),
      dataFim.getMonth(),
      dataFim.getDate(),
    );
    const dias = [];
    const planejarFolgas = createPlanejadorFolgas(
      state,
      escolherFolgasSemana,
      feriadosMap,
      idx,
      colab,
    );
    // Contexto anterior mantém as folgas consistentes ao gerar meses adjacentes.
    let cursor = addDays(dataInicio, -14);

    while (cursor <= dataFim) {
      const date = new Date(cursor.getTime());
      const weekday = date.getDay();
      let status = "F";
      const key = isoDate(date.getFullYear(), date.getMonth(), date.getDate());
      const feriado = feriadosMap[key] || null;
      let plano;

      if (state.cicloQuadro) {
        const h = diaDoCiclo(state, date);
        status = h.status === "trabalho" ? "T" : "F";
      } else if (state.tipoEscala === "12x36") {
        const grupo = idx % 2;
        // Alternância contínua, independente das viradas de mês e ano.
        const anchor = dateFromKey(state.ancora12x36);
        const serial = (d) =>
          Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
        const offset = serial(date) - serial(anchor);
        status = ((offset % 2) + 2) % 2 === grupo ? "T" : "F";
      } else {
        const operacional = state.diasTrabalho.includes(weekday);
        if (!operacional) {
          status = "F";
        } else {
          plano = planejarFolgas(date);
          status = plano.opcionais.includes(weekday) ? "F" : "T";
        }
      }

      if (state.sabadoCompensado && weekday === 6) status = "F";
      // Pessoa a contratar com horário sugerido: trabalha só nos dias sugeridos.
      const foraDaSugestao = !!(state.aplicarProposta5x2 && colab.aContratar && colab.restricoes?.horariosPermitidos?.length &&
          !colab.restricoes.horariosPermitidos.some((h) => h.dia === weekday));
      if (foraDaSugestao) status = "F";
      const bloqueio = bloqueioNaData(colab, key);
      if (bloqueio && ["folga", "indisponivel"].includes(bloqueio.tipo))
        status = "F";
      let repousoSeguranca = false;
      if (
        state.tipoEscala !== "12x36" &&
        status === "T" &&
        !(bloqueio && ["ferias", "afastamento"].includes(bloqueio.tipo)) &&
        !(feriado && !feriado.trabalhado)
      ) {
        let seguidos = 0;
        for (
          let i = dias.length - 1;
          i >= 0 &&
          ["T", "FE"].includes(dias[i].status) &&
          !bloqueioNaData(colab, dias[i].data);
          i--
        )
          seguidos++;
        if (seguidos >= 6) {
          status = "F";
          repousoSeguranca = true;
        }
      }
      const previsto =
        feriado && !feriado.trabalhado && plano && !foraDaSugestao
          ? !plano.base.includes(weekday)
          : status === "T";
      if (feriado) {
        if (feriado.trabalhado && status === "T") status = "FE";
        else if (!feriado.trabalhado) status = "F";
      }
      if (
        !escalaFixa(state) &&
        colab.quadroDominio?.admissaoIso &&
        key < colab.quadroDominio.admissaoIso
      )
        status = "NC";

      dias.push({
        colaboradorId: colab.id,
        dia: date.getDate(),
        data: key,
        weekday,
        status,
        horas: 0,
        feriado,
        previsto: status === "NC" ? false : previsto,
        previstoOriginal:
          status === "NC" || (state.sabadoCompensado && weekday === 6)
            ? false
            : state.tipoEscala === "12x36" || state.cicloQuadro
              ? previsto
              : state.diasTrabalho.includes(weekday) &&
                !plano.base.includes(weekday) &&
                !repousoSeguranca,
        repousoSeguranca,
        turno: obterTurno(date, idx, colab),
        ...(state.perfilDominioId
          ? {
              colaboradorId: colab.id,
              jornadaAplicada: state.cicloQuadro
                ? diaDoCiclo(state, date).jornada || state.jornada
                : obterJornadaDoDia(weekday),
            }
          : {}),
      });

      cursor.setDate(cursor.getDate() + 1);
    }

    const periodo = dias.filter((d) => dateFromKey(d.data) >= dataInicio);
    if (planejamento5x2(state))
      for (const d of periodo) d.jornadaAplicada = janelaDaProposta(state, colab, d,
        d.jornadaAplicada || obterJornadaDoDia(d.weekday));
    distribuirHorasIndividuais(colab, periodo);
    if (!state.adiarRestricoes)
      for (const d of periodo)
        aplicarRestricoesDia(colab, d, state, (dia) =>
          Object.assign(dia, apurarComputoCCT(state, dia)),
        );
    if (planejamento5x2(state))
      for (const d of periodo) ajustarIntervaloDaProposta(d, state);
    garantirDescansos(periodo);
    ajustarSabadoCompensado(colab, periodo);
    return periodo;
  }

  function ajustarSabadoCompensado(colab, dias) {
    if (state.sabadoCompensado) {
      const semanas = new Map();
      for (const d of dias) {
        const k = weekKey(dateFromKey(d.data));
        if (!semanas.has(k)) semanas.set(k, []);
        semanas.get(k).push(d);
      }
      for (const semana of semanas.values()) {
        const sabado = semana.find((d) => d.weekday === 6);
        if (
          !sabado ||
          !(
            sabado.status === "F" ||
            sabado.sabadoCompensado ||
            sabado.reposicaoSabado
          ) ||
          sabado.restricao ||
          bloqueioNaData(colab, sabado.data) ||
          sabado.feriado
        )
          continue;
        sabado.status = "FC";
        sabado.horas = 0;
        sabado.previsto = false;
        sabado.previstoOriginal = false;
        sabado.horasPrevistas = 0;
        sabado.reposicaoSabado = false;
        atualizarHorarioEfetivo(sabado);
        const a = apurarSemana(colab, semana, state),
          falta = Math.max(0, a.alvo - a.computadas);
        sabado.sabadoCompensado = true;
        sabado.status = "FC";
        const j = normalizarJornada(state.jornadaPorDia[6]);
        if (
          falta > 0.001 &&
          j &&
          jornadaValidaEstrutural(state.jornadaPorDia[6])
        ) {
          const minutoData = (data) => Date.parse(`${data}T00:00:00Z`) / 60000;
          const base = minutoData(sabado.data);
          const trabalhos = dias.filter(
            (d) =>
              d !== sabado &&
              ["T", "FE"].includes(d.status) &&
              Number.isFinite(d.entradaMin) &&
              Number.isFinite(d.saidaMin),
          );
          // Descanso mínimo conta os repousos de 24h intercalados (Portaria 2.041, art. 4º, § 2º).
          const repousosEntre = (a, b) =>
            dias.filter((d) => d !== sabado && d.data > a && d.data < b && repousoDoDia(d)).length;
          const antes = trabalhos.filter((d) => d.data < sabado.data).sort((a, b) => b.data.localeCompare(a.data))[0];
          const depois = trabalhos.filter((d) => d.data > sabado.data).sort((a, b) => a.data.localeCompare(b.data))[0];
          const anterior = antes
            ? minutoData(antes.data) + antes.saidaMin + descansoMinimo(state, repousosEntre(antes.data, sabado.data))
            : -Infinity;
          const proximo = depois
            ? minutoData(depois.data) + depois.entradaMin - descansoMinimo(state, repousosEntre(sabado.data, depois.data))
            : Infinity;
          const inicio = Math.max(j.entrada, anterior - base),
            fim = Math.min(j.saida, proximo - base);
          const capacidade = (fim - inicio - j.intervalo) / 60;
          const ordem = dias
              .slice()
              .sort((a, b) => a.data.localeCompare(b.data)),
            idx = ordem.indexOf(sabado);
          let seguidos = 0;
          for (
            let i = idx - 1;
            i >= 0 && ["T", "FE"].includes(ordem[i].status);
            i--
          )
            seguidos++;
          for (
            let i = idx + 1;
            i < ordem.length && ["T", "FE"].includes(ordem[i].status);
            i++
          )
            seguidos++;
          if (capacidade <= 0 || seguidos >= 6) continue;
          const margem = Math.min(15, capacidade * 30);
          const pausa = j.intervalo
            ? Math.max(
                inicio + margem,
                Math.min(j.intInicio, fim - j.intervalo - margem),
              )
            : fim;
          sabado.jornadaAplicada = {
            entrada: minToTime(inicio),
            intInicio: minToTime(pausa),
            intFim: minToTime(j.intervalo ? pausa + j.intervalo : fim),
            saida: minToTime(fim),
          };
          sabado.status = "T";
          sabado.reposicaoSabado = true;
          sabado.sabadoCompensado = false;
          sabado.horas = Math.min(
            falta,
            capacidade,
            limiteDiario(state, sabado.data),
            j.intervalo < 15 ? 4 : j.intervalo < 60 ? 6 : Infinity,
          );
          sabado.previsto = true;
          sabado.previstoOriginal = true;
          sabado.horasPrevistas = sabado.horas;
          atualizarHorarioEfetivo(sabado);
          if (!state.adiarRestricoes)
            aplicarRestricoesDia(colab, sabado, state, (d) =>
              Object.assign(d, apurarComputoCCT(state, d)),
            );
        }
      }
    }
  }

  function atualizarHorarioEfetivo(d) {
    const c = state.colaboradores.find((c) => c.id === d.colaboradorId);
    // Pausas além do almoço (aba Jornada): guardadas no dia para a cobertura e os relatórios.
    const pausas = pausasConfiguradas(state, c, d.weekday);
    if (pausas.length) d.pausasExtrasCfg = pausas;
    else delete d.pausasExtrasCfg;
    if (pausas.length && pausasForaDaJornada(state)) d.pausasNaoComputadas = true;
    else delete d.pausasNaoComputadas;
    const individual = c && configDoPerfil(state, c);
    if (individual) return createDomain(individual).atualizarHorarioEfetivo(d);
    const j =
      d.jornadaAplicada ||
      (state.tipoEscala === "12x36"
        ? state.jornada
        : obterJornadaDoDia(d.weekday));
    let pausa = Math.max(0, intervaloMin(j) || 0);
    // Proposta: dia de até 4h de trabalho fica com horário corrido (sem intervalo, art.
    // 71, § 1º, da CLT), em vez de herdar o almoço do horário de referência.
    if (state.aplicarProposta5x2 && !d.ajusteManual && d.horas > 0 && d.horas * 60 <= 240) pausa = 0;
    d.entradaMin = timeToMin(d.turno === "B" && !state.aplicarProposta5x2 ? state.entradaTurnoB : j.entrada) + (d.ajusteDescansoMin || 0);
    delete d.intervaloReduzido;
    if (state.aplicarProposta5x2 && d.jornadaAplicada && pausa > intervaloMinimo(state, d.data) && d.horas > 0) {
      // Funcionamento rígido: reduz a pausa (mínimo 1h) em vez de estender a saída.
      let limite = timeToMin(d.jornadaAplicada.saida);
      if (limite <= d.entradaMin) limite += 1440;
      const cabe = limite - d.entradaMin - Math.round(d.horas * 60);
      if (cabe < pausa) {
        const reduzida = Math.max(pausaMinimaDoDia(state, d.data, pausa), cabe);
        if (reduzida < pausa) { d.intervaloReduzido = { de: pausa, para: reduzida }; pausa = reduzida; }
      }
    }
    // "Reduzir o almoço (mantém entrada e saída)": a saída é a do horário do dia; o almoço
    // ocupa o tempo entre a carga e a saída, até o definido na Jornada (ou 2h).
    if (state.aplicarProposta5x2 && state.ajusteCargaDiaria === "intervalo" && d.jornadaAplicada && !d.ajusteManual &&
        !c?.saidaAntecipada && d.horas > 6 && pausa >= intervaloMinimo(state, d.data)) {
      let limite = timeToMin(d.jornadaAplicada.saida);
      while (Number.isFinite(limite) && limite <= d.entradaMin) limite += 1440;
      const sobra = limite - d.entradaMin - Math.round(d.horas * 60);
      if (sobra > pausa) pausa = Math.min(sobra, pausaMaximaDoDia(state, d.data, intervaloMin(j)));
    }
    // Sair mais cedo (aba Jornada, por colaborador): no dia com almoço, a pausa fica no
    // mínimo legal (1h, ou o reduzido do ACT/CCT) e o dia termina assim que a carga é
    // cumprida, em vez de manter o almoço longo até o fechamento. No Turno B, que fecha a
    // empresa, o mesmo encurtamento vira entrada mais tarde.
    if (state.aplicarProposta5x2 && c?.saidaAntecipada && !d.ajusteManual && d.horas > 6) {
      const minimo = intervaloMinimo(state, d.data);
      if (pausa > minimo) {
        d.intervaloReduzido = { de: d.intervaloReduzido?.de ?? pausa, para: minimo, saidaAntecipada: true };
        pausa = minimo;
      }
    }
    d.intervaloMin = pausa;
    d.saidaMin = d.entradaMin + d.horas * 60 + pausa;
    // Proposta com dois turnos: o Turno B fecha a empresa. Quando a janela do dia é maior
    // que o trabalho (ex.: sábado das 7h30 às 14h com 6h de trabalho), o B sai no fim da
    // janela e o A, que entra na abertura, cobre o início.
    // Só o B escalonado (janela que termina no fechamento); o B de segundo turno, que
    // estende o funcionamento, mantém a entrada declarada.
    if (state.aplicarProposta5x2 && state.turnosRevezamento && d.turno === "B" && d.jornadaAplicada &&
        !d.ajusteManual && d.horas > 0 && !d.ajusteDescansoMin) {
      const colaborador = state.colaboradores.find((c) => c.id === d.colaboradorId);
      const funcionamento = funcionamentoDoDia(state, d.weekday, colaborador);
      let fimJanela = timeToMin(d.jornadaAplicada.saida);
      while (Number.isFinite(fimJanela) && fimJanela < d.entradaMin) fimJanela += 1440;
      const sobra = fimJanela - d.saidaMin;
      if (funcionamento && fimJanela % 1440 === funcionamento.saida % 1440 && sobra > 0) {
        d.entradaMin += sobra;
        d.saidaMin += sobra;
      }
    }
    let intervalo = calcularPausaEfetiva(d, j, { centralizar: !!state.aplicarProposta5x2 });
    d.intervaloInicioMin = intervalo?.inicio ?? null;
    d.intervaloFimMin = intervalo?.fim ?? null;
    // Na proposta, o almoço não cobre nem encosta nas pausas do colaborador (ex.: almoço
    // das 14h às 15h com pausa às 15h): vai para o início permitido mais próximo.
    const afastar = () => {
      if (state.aplicarProposta5x2 && !d.ajusteManual) afastarAlmocoDasPausas(d, iniciosIntervalo(d, state));
    };
    afastar();
    // Pausas fora da jornada (aba Jornada): não contam como trabalho, então a saída
    // avança o tempo delas. Na proposta com funcionamento rígido, o almoço diminui antes
    // (até o mínimo legal). O horário importado da escala atual fica como declarado.
    if (d.pausasNaoComputadas && !d.ajusteManual && d.horas > 0 && !(state.usarHorasQuadro && !state.aplicarProposta5x2)) {
      const extra = minutosPausasDoDia(d);
      if (extra > 0) {
        if (state.aplicarProposta5x2 && d.jornadaAplicada && pausa > 0) {
          let limite = timeToMin(d.jornadaAplicada.saida);
          while (Number.isFinite(limite) && limite <= d.entradaMin) limite += 1440;
          const minimo = d.horas > 6 ? intervaloMinimo(state, d.data) : d.horas > 4 ? 15 : 0;
          const corte = Math.min(Math.max(0, d.saidaMin + extra - limite), Math.max(0, pausa - minimo));
          if (corte > 0) {
            d.intervaloReduzido = { de: d.intervaloReduzido?.de ?? pausa, para: pausa - corte, pausasForaDaJornada: true };
            pausa -= corte;
            d.intervaloMin = pausa;
            d.saidaMin -= corte;
            intervalo = calcularPausaEfetiva(d, j, { centralizar: true });
            d.intervaloInicioMin = intervalo?.inicio ?? null;
            d.intervaloFimMin = intervalo?.fim ?? null;
            afastar();
          }
        }
        let saida = d.saidaMin + minutosPausasDoDia(d);
        // A saída não passa do fechamento (mais a margem de atividades fora do horário):
        // o que não cabe sai das horas do dia, e a falta aparece na carga da semana.
        const funcionamento = state.aplicarProposta5x2 && funcionamentoDoDia(state, d.weekday, c);
        if (funcionamento && Number.isFinite(funcionamento.saida)) {
          let fecha = funcionamento.saida + margensForaHorario(state, c).depois;
          while (fecha < d.entradaMin) fecha += 1440;
          const excesso = saida - Math.max(fecha, d.saidaMin);
          if (excesso > 0) {
            d.horas = Math.round((d.horas - excesso / 60) * 100) / 100;
            if (Number.isFinite(d.horasPrevistas)) d.horasPrevistas = d.horas;
            d.pausasAteFechamento = excesso;
            saida -= excesso;
          }
        }
        d.saidaMin = saida;
      }
    }
    Object.assign(d, apurarComputoCCT(state, d));
  }

  function distribuirHorasIndividuais(colab, dias) {
    const porSemana = new Map();
    dias.forEach((d) => {
      const key = weekKey(dateFromKey(d.data));
      if (!porSemana.has(key)) porSemana.set(key, []);
      porSemana.get(key).push(d);
    });
    porSemana.forEach((semana) => {
      if (
        (state.usarHorasQuadro && !state.aplicarProposta5x2) ||
        (state.tipoEscala === "12x36" && politicaPlantaoDeclarada(state))
      ) {
        const ref = referenciaSemana(state, semana, colab);
        for (const d of semana) {
          const j = d.jornadaAplicada || obterJornadaDoDia(d.weekday);
          const h = j ? jornada.calcHorasDia(d.weekday) : 0;
          const normal = j ? normalizarJornada(j) : null;
          const horas = normal
            ? (normal.saida - normal.entrada - normal.intervalo) / 60
            : h;
          d.horas = ["T", "FE"].includes(d.status) ? horas : 0;
          d.horasPrevistas = d.previstoOriginal ? horas : 0;
          d.alvoSemana = ref.alvo;
          d.limiteSemanal = ref.horas;
          d.regimeAplicado = referenciaDia(state, d.data, colab).chave;
          atualizarHorarioEfetivo(d);
          if (d.previstoOriginal && politicaPlantaoDeclarada(state))
            d.horasPrevistas =
              computoDaJornada(state, j, d.data)?.horasComputadasCCT ?? horas;
        }
        return;
      }
      // Feriado dispensado preserva sua parcela da carga semanal.
      const referencia = referenciaSemana(state, semana, colab);
      const cargaPrevista = distribuirCargaComAbonos(
        { ...colab, horasSemana: referencia.alvo },
        semana,
        state,
      );
      semana.forEach((d) => {
        d.alvoSemana = referencia.alvo;
        d.limiteSemanal =
          referencia.horas === Infinity ? null : referencia.horas;
        d.regimeAplicado = referenciaDia(state, d.data, colab).chave;
        const trabalho = d.status === "T" || d.status === "FE";
        d.horasPrevistas = d.previsto
          ? state.tipoEscala === "12x36"
            ? Math.max(
                0,
                12 - Math.max(0, intervaloMin(state.jornada) || 0) / 60,
              )
            : (cargaPrevista.get(d.data) ?? 0)
          : 0;
        d.horas = trabalho
          ? state.tipoEscala === "12x36"
            ? Math.max(
                0,
                12 - Math.max(0, intervaloMin(state.jornada) || 0) / 60,
              )
            : (cargaPrevista.get(d.data) ?? 0)
          : 0;
        atualizarHorarioEfetivo(d);
      });
    });
  }

  function gerarDadosEscala() {
    conferirSuporteFixo(state);
    const contexto = contextoModelo(state);
    if (contexto !== state) return createDomain(contexto).gerarDadosEscala();
    const diasMes = diasNoMes(state.mes, state.ano);
    const primeiroDia = new Date(state.ano, state.mes, state.diaInicio);
    const ultimoDia = new Date(state.ano, state.mes, diasMes);
    const dataInicio = getMonday(primeiroDia);
    const dataFim = addDays(getMonday(ultimoDia), 6);

    /* A escala passa a conter a semana civil completa, inclusive os
     dias que pertencem ao mês anterior/posterior. */
    const feriadosMap = {};
    feriadosNacionais(state.ano).forEach((f) => {
      const key = isoDate(
        f.data.getFullYear(),
        f.data.getMonth(),
        f.data.getDate(),
      );
      feriadosMap[key] = { ...f, dia: f.data.getDate(), trabalhado: false };
    });
    feriadosNacionais(state.ano - 1).forEach((f) => {
      const key = isoDate(
        f.data.getFullYear(),
        f.data.getMonth(),
        f.data.getDate(),
      );
      feriadosMap[key] = { ...f, dia: f.data.getDate(), trabalhado: false };
    });
    feriadosNacionais(state.ano + 1).forEach((f) => {
      const key = isoDate(
        f.data.getFullYear(),
        f.data.getMonth(),
        f.data.getDate(),
      );
      feriadosMap[key] = { ...f, dia: f.data.getDate(), trabalhado: false };
    });
    // Também respeitar feriados locais anteriores em plantões que cruzam o mês.
    [
      ...(state.feriadosConfigurados ?? []),
      ...(state.feriadosLocais ?? []),
    ].forEach((f) => {
      if (Number.isInteger(f.ano) && Number.isInteger(f.mes)) {
        feriadosMap[isoDate(f.ano, f.mes, Number(f.dia))] = { ...f };
      }
    });
    (state.feriadosExcluidos || []).forEach((key) => delete feriadosMap[key]);
    state.feriados.forEach((f) => {
      const key = isoDate(state.ano, state.mes, Number(f.dia));
      feriadosMap[key] = { ...f };
    });
    if (escalaFixa(state)) for (const key of Object.keys(feriadosMap)) delete feriadosMap[key];

    const resultado = state.colaboradores.map((c, idx) => {
      const inicioMes = getMonday(new Date(state.ano, state.mes, 1));
      const todos = gerarEscalaColaborador(
        c,
        idx,
        addDays(inicioMes, -7),
        dataFim,
        feriadosMap,
      );
      return {
        colaborador: { ...c },
        diasContexto: todos
          .filter((d) => dateFromKey(d.data) < dataInicio)
          .slice(-7),
        diasApuracao: todos.filter((d) => dateFromKey(d.data) >= inicioMes),
        dias: todos.filter((d) => dateFromKey(d.data) >= dataInicio),
      };
    });

    const cobertura = validarCobertura(resultado);
    const validacoes = resultado.map((r) => ({
      colaborador: r.colaborador,
      issues: validarLegal(
        r.colaborador,
        r.dias,
        r.diasContexto,
        r.diasApuracao,
      ),
    }));

    return {
      modeloEscala: state.modeloEscala || "dinamica",
      ...(escalaFixa(state) ? { dataReferenciaFixa: state.dataReferenciaFixa } : {}),
      versaoRegras: VERSAO_REGRAS,
      modoRegime: state.modoRegime,
      diasMes,
      dataInicio: isoDate(
        dataInicio.getFullYear(),
        dataInicio.getMonth(),
        dataInicio.getDate(),
      ),
      dataFim: isoDate(
        dataFim.getFullYear(),
        dataFim.getMonth(),
        dataFim.getDate(),
      ),
      resultado,
      avisosCobertura: cobertura,
      recomendacoesRateio: analisarRateioSemanal(state, resultado),
      coberturaOperacional: analisarCobertura(state, resultado),
      validacoes,
      geradoEm: new Date().toISOString(),
    };
  }
  return {
    gerarDadosEscala,
    diasDaSemanaDaEscala,
    escolherFolgasSemana,
    gerarEscalaColaborador,
    atualizarHorarioEfetivo,
    distribuirHorasIndividuais,
    ajustarSabadoCompensado,
  };
}
