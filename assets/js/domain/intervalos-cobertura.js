import { funcaoDoDia } from "./funcoes.js";
import { analisarCobertura, normalizarFuncao } from "./cobertura.js";
import { minToTime } from "./datas-horas.js";
import { violacoesDia } from "./restricoes.js";

export { faixaInicioIntervalo } from "./politica-intervalo.js";
import { iniciosIntervalo } from "./politica-intervalo.js";
import { intervaloMinimo } from "./ec141.js";
import { pausasPerdidasPeloAlmoco } from "./pausas-extras.js";

export function* alternativasIntervalo(c, d, config) {
  if (
    !["T", "FE"].includes(d.status) ||
    d.ajusteManual ||
    (d.restricao && d.restricao.tipo !== "horario") ||
    d.creditoIntervaloCCT ||
    d.creditoNoturnoCCT ||
    !Number.isFinite(d.intervaloMin) ||
    d.intervaloMin <= 0 ||
    d.intervaloMin > 120 ||
    (d.horas > 6 && d.intervaloMin < (config ? intervaloMinimo(config, d.data) : 60)) ||
    (d.horas > 4 && d.intervaloMin < 15) ||
    violacoesDia(c, d).length
  )
    return;
  const perdidas = pausasPerdidasPeloAlmoco(d);
  for (const pausa of iniciosIntervalo(d, config)) {
    if (pausa === d.intervaloInicioMin) continue;
    // O almoço não tira pausas do dia (com pausas fora da jornada, a saída já conta com elas).
    if (pausasPerdidasPeloAlmoco({ ...d, intervaloInicioMin: pausa, intervaloFimMin: pausa + d.intervaloMin }) > perdidas) continue;
    yield {
      ...d,
      intervaloInicioMin: pausa,
      intervaloFimMin: pausa + d.intervaloMin,
      intervaloSugerido: true,
      jornadaAplicada: {
        entrada: minToTime(d.entradaMin),
        intInicio: minToTime(pausa),
        intFim: minToTime(pausa + d.intervaloMin),
        saida: minToTime(d.saidaMin),
      },
    };
  }
}
const faltas = (rel) =>
  rel.lacunas.reduce((s, l) => s + (l.fimMin - l.inicioMin) * l.faltantes, 0);
export function coberturaSemPiora(antes, depois) {
  return depois.lacunas.every((novo) => {
    let cursor = novo.inicioMin;
    for (const anterior of antes.lacunas
      .filter(
        (a) =>
          a.data === novo.data &&
          a.funcao === novo.funcao &&
          a.fimMin > novo.inicioMin &&
          a.inicioMin < novo.fimMin,
      )
      .sort((a, b) => a.inicioMin - b.inicioMin)) {
      if (anterior.inicioMin > cursor || anterior.faltantes < novo.faltantes)
        return false;
      cursor = Math.max(cursor, anterior.fimMin);
      if (cursor >= novo.fimMin) return true;
    }
    return cursor >= novo.fimMin;
  });
}
function substituir(escala, id, data, novo, fixo = false) {
  return {
    ...escala,
    resultado: escala.resultado.map((r) =>
      r.colaborador.id !== id
        ? r
        : {
            ...r,
            ...Object.fromEntries(
              ["dias", "diasContexto", "diasApuracao"]
                .filter((k) => r[k])
                .map((k) => [
                  k,
                  r[k].map((d) =>
                    d.data === data ? structuredClone(novo) : fixo && d.weekday === novo.weekday
                      ? { ...d, intervaloInicioMin: novo.intervaloInicioMin,
                          intervaloFimMin: novo.intervaloFimMin,
                          intervaloSugerido: true, jornadaAplicada: structuredClone(novo.jornadaAplicada) }
                      : d,
                  ),
                ]),
            ),
          },
    ),
  };
}
/** Busca limitada: mantém duração, entrada/saída, horas, função e dias. */
export function sugerirIntervalosCobertura(config, original, limite = 1200) {
  if (!config.coberturaAtiva || !config.demandasCobertura?.length)
    return original;
  let escala = original,
    rel = analisarCobertura(config, escala.resultado),
    tentativas = 0;
  if (rel.avisos.length || !rel.lacunas.length) return original;
  const alteracoes = [];
  for (const r of original.resultado) {
    if (
      r.colaborador.quadroDominio?.tipo === "ciclo" ||
      config.tipoEscala === "12x36"
    )
      continue;
    for (const dia of r.dias) {
      if (
        !rel.lacunas.some(
          (l) =>
            l.data === dia.data &&
            normalizarFuncao(l.funcao) ===
              normalizarFuncao(funcaoDoDia(r.colaborador, dia)),
        )
      )
        continue;
      let escolhido = null,
        melhor = rel;
      for (const novo of alternativasIntervalo(r.colaborador, dia, config)) {
        if (++tentativas > limite) break;
        const proposta = substituir(escala, r.colaborador.id, dia.data, novo, config.modeloEscala === "fixa"),
          cobertura = analisarCobertura(config, proposta.resultado);
        if (
          faltas(cobertura) < faltas(melhor) &&
          coberturaSemPiora(rel, cobertura)
        ) {
          escolhido = novo;
          melhor = cobertura;
        }
      }
      if (escolhido) {
        escala = substituir(escala, r.colaborador.id, dia.data, escolhido, config.modeloEscala === "fixa");
        alteracoes.push({
          colaboradorId: r.colaborador.id,
          data: dia.data,
          antes: [dia.intervaloInicioMin, dia.intervaloFimMin],
          depois: [escolhido.intervaloInicioMin, escolhido.intervaloFimMin],
        });
        rel = melhor;
      }
      if (tentativas >= limite) break;
    }
    if (tentativas >= limite) break;
  }
  return {
    ...escala,
    sugestoesIntervalos: alteracoes,
    limiteBuscaIntervalos: tentativas >= limite,
  };
}

/* Almoços que deixam a função sem ninguém. Sem cobertura cadastrada para a função, a
 * proposta ainda evita que todos de uma mesma função estejam em intervalo ao mesmo
 * tempo, dentro do período em que alguém dessa função trabalha. Mantém duração,
 * entrada, saída e horas; a escolha vale para o mesmo horário em todas as semanas. */
const assinaturaDia = (d) => [d.weekday, d.entradaMin, d.saidaMin, d.intervaloInicioMin, d.intervaloFimMin].join("|");
function minutosSemNinguem(dias) {
  if (dias.length < 2) return 0;
  const ini = Math.min(...dias.map((d) => d.entradaMin)), fim = Math.max(...dias.map((d) => d.saidaMin));
  const pontos = new Set([ini, fim]);
  for (const d of dias) for (const p of [d.entradaMin, d.saidaMin, d.intervaloInicioMin, d.intervaloFimMin]) if (Number.isFinite(p)) pontos.add(p);
  const ord = [...pontos].sort((a, b) => a - b);
  let vazio = 0;
  for (let i = 0; i < ord.length - 1; i++) {
    const a = ord[i], b = ord[i + 1], meio = (a + b) / 2;
    const alguem = dias.some((d) => meio > d.entradaMin && meio < d.saidaMin &&
      !(Number.isFinite(d.intervaloInicioMin) && meio > d.intervaloInicioMin && meio < d.intervaloFimMin));
    if (!alguem) vazio += b - a;
  }
  return vazio;
}
export function separarIntervalosNaFuncao(config, original) {
  if (config.tipoEscala === "12x36") return original;
  const comDemanda = new Set(config.coberturaAtiva ? (config.demandasCobertura || []).map((d) => normalizarFuncao(d.funcao)) : []);
  let escala = structuredClone(original);
  const trabalha = (d) => ["T", "FE"].includes(d.status) && Number.isFinite(d.intervaloInicioMin) && !d.ajusteManual;
  // Dias de cada função por data, para medir os minutos sem ninguém.
  const porData = () => {
    const m = new Map();
    for (const r of escala.resultado) for (const d of r.dias) {
      if (!["T", "FE"].includes(d.status)) continue;
      const f = normalizarFuncao(funcaoDoDia(r.colaborador, d));
      if (comDemanda.has(f)) continue;
      const k = `${d.data}|${f}`;
      m.set(k, [...(m.get(k) || []), d]);
    }
    return m;
  };
  const alteracoes = [];
  for (let rodada = 0; rodada < 2; rodada++) {
    let mudou = false;
    for (const r of escala.resultado) {
      if (r.colaborador.quadroDominio?.tipo === "ciclo") continue;
      const grupos = new Map();
      for (const d of r.dias) if (trabalha(d)) grupos.set(assinaturaDia(d), [...(grupos.get(assinaturaDia(d)) || []), d]);
      for (const dias of grupos.values()) {
        const f = normalizarFuncao(funcaoDoDia(r.colaborador, dias[0]));
        if (comDemanda.has(f)) continue;
        const mapa = porData();
        const custo = () => dias.reduce((s, d) => s + minutosSemNinguem(mapa.get(`${d.data}|${f}`) || []), 0);
        const atual = custo();
        if (!atual) continue;
        const original = { inicio: dias[0].intervaloInicioMin, fim: dias[0].intervaloFimMin, jornada: structuredClone(dias[0].jornadaAplicada) };
        let melhor = { custo: atual, alt: null };
        for (const alt of alternativasIntervalo(r.colaborador, dias[0], config)) {
          for (const d of dias) Object.assign(d, { intervaloInicioMin: alt.intervaloInicioMin, intervaloFimMin: alt.intervaloFimMin });
          const c = custo();
          const distancia = (x) => Math.abs(x.intervaloInicioMin - original.inicio);
          if (c < melhor.custo || (c === melhor.custo && melhor.alt && distancia(alt) < distancia(melhor.alt))) melhor = { custo: c, alt };
        }
        for (const d of dias) Object.assign(d, { intervaloInicioMin: original.inicio, intervaloFimMin: original.fim, jornadaAplicada: original.jornada });
        if (melhor.alt && melhor.custo < atual) {
          for (const d of dias) {
            Object.assign(d, { intervaloInicioMin: melhor.alt.intervaloInicioMin, intervaloFimMin: melhor.alt.intervaloFimMin, intervaloSugerido: true,
              jornadaAplicada: { ...(d.jornadaAplicada || {}), intInicio: minToTime(melhor.alt.intervaloInicioMin), intFim: minToTime(melhor.alt.intervaloFimMin) } });
            alteracoes.push({ colaboradorId: r.colaborador.id, data: d.data, antes: [original.inicio, original.fim], depois: [melhor.alt.intervaloInicioMin, melhor.alt.intervaloFimMin] });
          }
          mudou = true;
        }
      }
    }
    if (!mudou) break;
  }
  if (!alteracoes.length) return original;
  return { ...escala, sugestoesIntervalos: [...(original.sugestoesIntervalos || []), ...alteracoes] };
}
