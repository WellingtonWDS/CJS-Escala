import { demandasAbsolutas, segmentosTrabalho, jornadaDoDia } from "./cobertura.js";
import { normalizarFuncao, funcoesHabilitadas, alocacoesDoDia } from "./funcoes.js";
import { minToTime } from "./datas-horas.js";
import { alternativasIntervalo } from "./intervalos-cobertura.js";

/* Folguista (contratação "coringa"): pessoa a contratar sem função fixa, habilitada nas
 * funções escolhidas, para cobrir as folgas e as pausas da equipe.
 *
 * A cada dia, o horário dela é dividido entre as funções marcadas conforme o que falta
 * em cada momento (ex.: cobre o almoço do Atendente e, em seguida, o do Caixa). Trechos
 * curtos demais não viram troca de função. Sem falta no dia, fica numa só função.
 * Como a escolha das folgas da proposta mede a cobertura com essa alocação, as folgas
 * do folguista tendem a cair nos dias em que a equipe está completa. Depois do
 * equilíbrio dos intervalos, os almoços da equipe e do folguista são coordenados para
 * que ele consiga cobrir as pausas, sempre dentro das regras de intervalo. */
export const FUNCAO_FOLGUISTA = "Folguista";
export const ehFolguista = (c) => !!c?.folguista;
const trabalha = (d) => ["T", "FE"].includes(d.status);
const DIA = 1440;
const TRECHO_MINIMO = 30;
const minutoData = (key) => {
  const [ano, mes, dia] = key.split("-").map(Number);
  return Date.UTC(ano, mes - 1, dia) / 60000;
};

/** Trechos trabalhados (minutos absolutos) por função de um dia. */
function trechosDoDia(config, c, d) {
  const partes = segmentosTrabalho(d, d.jornadaAplicada || jornadaDoDia(config, d));
  if (!partes) return [];
  const base = minutoData(d.data);
  return alocacoesDoDia(c, d, partes).map((a) => ({ f: normalizarFuncao(a.funcao), inicio: base + a.inicioMin, fim: base + a.fimMin }));
}

/** Faltantes de uma função ao longo de [a, b): lista de [inicio, fim, faltantes > 0]. */
function perfilFalta(demandas, trechos, a, b) {
  const eventos = [];
  const empurrar = (x, y, tipo, valor) => {
    const i = Math.max(x, a), j = Math.min(y, b);
    if (j > i) eventos.push([i, tipo, valor], [j, tipo, -valor]);
  };
  for (const t of trechos) empurrar(t.inicio, t.fim, 0, 1);
  for (const d of demandas) empurrar(d.inicio, d.fim, 1, d.minimo);
  eventos.sort((x, y) => x[0] - y[0]);
  const minimos = new Map(), saida = [];
  let presentes = 0, cursor = a, i = 0;
  while (cursor < b) {
    while (i < eventos.length && eventos[i][0] <= cursor) {
      const [, tipo, valor] = eventos[i++];
      if (tipo === 0) presentes += valor;
      else minimos.set(Math.abs(valor), (minimos.get(Math.abs(valor)) || 0) + Math.sign(valor));
    }
    const proximo = i < eventos.length ? Math.min(eventos[i][0], b) : b;
    let necessario = 0;
    for (const [v, n] of minimos) if (n > 0 && v > necessario) necessario = v;
    const falta = necessario - presentes;
    if (proximo > cursor && falta > 0) saida.push([cursor, proximo, falta]);
    cursor = proximo;
  }
  return saida;
}

/** Contexto de uma data: trechos de cada pessoa que trabalha nela. */
function contextoData(config, escala, data) {
  const regs = [];
  for (const r of escala.resultado) {
    const d = r.dias.find((x) => x.data === data);
    if (d && trabalha(d)) regs.push({ r, d, trechos: trechosDoDia(config, r.colaborador, d) });
  }
  return regs;
}

/** Divide o horário do folguista no dia entre as funções com falta. */
function alocarDia(config, grupos, reg, regs) {
  const { r, d } = reg, c = r.colaborador;
  const opcoes = funcoesHabilitadas(c).filter((f) => normalizarFuncao(f) !== normalizarFuncao(c.cargo));
  if (!opcoes.length || d.ajusteManual) return;
  delete d.alocacoesFuncao;
  d.funcaoAlocada = opcoes[0];
  const partes = trechosDoDia(config, c, d);
  if (!partes.length) return;
  const a = Math.min(...partes.map((p) => p.inicio)), b = Math.max(...partes.map((p) => p.fim));
  const perfis = opcoes.map((f) => {
    const k = normalizarFuncao(f);
    const outros = regs.filter((x) => x !== reg).flatMap((x) => x.trechos.filter((t) => t.f === k));
    return { f, perfil: perfilFalta(grupos.get(k)?.demandas || [], outros, a, b) };
  });
  // Pontos de corte: limites das partes trabalhadas e das faltas de cada função.
  const pontos = [...new Set([...partes.flatMap((p) => [p.inicio, p.fim]), ...perfis.flatMap((p) => p.perfil.flatMap(([x, y]) => [x, y]))])].sort((x, y) => x - y);
  let pedacos = [];
  for (const p of partes)
    for (let i = 0; i < pontos.length - 1; i++) {
      const x = Math.max(pontos[i], p.inicio), y = Math.min(pontos[i + 1], p.fim);
      if (y <= x) continue;
      let melhor = null, maior = 0;
      for (const { f, perfil } of perfis) {
        const v = perfil.find(([i0, i1]) => i0 <= x && i1 >= y)?.[2] || 0;
        if (v > maior) { maior = v; melhor = f; }
      }
      pedacos.push({ inicio: x, fim: y, f: melhor });
    }
  if (!pedacos.some((p) => p.f)) return;
  // Trechos sem falta seguem a função anterior (ou a seguinte); trechos curtos não viram troca.
  const preencher = () => {
    for (let i = 0; i < pedacos.length; i++) if (!pedacos[i].f) pedacos[i].f = pedacos[i - 1]?.f || pedacos.slice(i + 1).find((p) => p.f)?.f;
  };
  preencher();
  const juntar = () => {
    const out = [];
    for (const p of pedacos) {
      const u = out.at(-1);
      if (u && u.f === p.f && u.fim === p.inicio) u.fim = p.fim;
      else out.push({ ...p });
    }
    pedacos = out;
  };
  juntar();
  for (let mudou = true; mudou && pedacos.length > 1; ) {
    mudou = false;
    const i = pedacos.findIndex((p) => p.fim - p.inicio < TRECHO_MINIMO);
    if (i < 0) break;
    const viz = [pedacos[i - 1], pedacos[i + 1]].filter(Boolean).sort((x, y) => (y.fim - y.inicio) - (x.fim - x.inicio))[0];
    if (viz && viz.f !== pedacos[i].f) { pedacos[i].f = viz.f; juntar(); mudou = true; }
  }
  const minutos = new Map();
  for (const p of pedacos) minutos.set(p.f, (minutos.get(p.f) || 0) + p.fim - p.inicio);
  const principal = [...minutos].sort((x, y) => y[1] - x[1])[0][0];
  d.funcaoAlocada = principal;
  const base = minutoData(d.data);
  const outras = pedacos.filter((p) => p.f !== principal);
  if (outras.length) d.alocacoesFuncao = outras.map((p) => ({ inicioMin: p.inicio - base, fimMin: p.fim - base, funcao: p.f }));
}

/** Define a função (ou funções) de cada dia trabalhado dos folguistas (altera os dias). */
export function alocarFolguistas(config, escala, datas = null) {
  const folguistas = escala.resultado.filter((r) => ehFolguista(r.colaborador));
  if (!folguistas.length) return escala;
  const demandas = config.coberturaAtiva !== false ? config.demandasCobertura || [] : [];
  const grupos = demandas.length ? demandasAbsolutas(config).grupos : new Map();
  const alvo = datas || new Set(folguistas.flatMap((r) => r.dias.filter(trabalha).map((d) => d.data)));
  // Sem os folguistas primeiro; cada um vê a presença dos anteriores.
  for (const r of folguistas) for (const d of r.dias) if (alvo.has(d.data) && trabalha(d) && !d.ajusteManual) { delete d.funcaoAlocada; delete d.alocacoesFuncao; }
  for (const data of alvo) {
    const regs = contextoData(config, escala, data);
    for (const reg of regs.filter((x) => ehFolguista(x.r.colaborador))) {
      alocarDia(config, grupos, reg, regs);
      reg.trechos = trechosDoDia(config, reg.r.colaborador, reg.d);
    }
  }
  return escala;
}

/** Coordena os almoços da equipe e dos folguistas, data a data, para que o folguista
 * cubra as pausas das funções em que atua. Só usa horários de intervalo permitidos e
 * só muda quando reduz a falta de cobertura. Não se aplica ao padrão fixo. */
export function coordenarIntervalosFolguistas(config, original) {
  const folguistas = original.resultado.filter((r) => ehFolguista(r.colaborador));
  if (!folguistas.length || config.modeloEscala === "fixa" || config.coberturaAtiva === false || !(config.demandasCobertura || []).length) return original;
  const escala = structuredClone(original);
  const { grupos } = demandasAbsolutas(config);
  const funcoesFolg = new Set(escala.resultado.filter((r) => ehFolguista(r.colaborador)).flatMap((r) => funcoesHabilitadas(r.colaborador).map(normalizarFuncao)));
  const datas = [...new Set(escala.resultado.filter((r) => ehFolguista(r.colaborador)).flatMap((r) => r.dias.filter(trabalha).map((d) => d.data)))];
  const alteracoes = [];
  for (const data of datas) {
    const base = minutoData(data);
    const regs = contextoData(config, escala, data);
    const avaliar = () => {
      for (const reg of regs.filter((x) => ehFolguista(x.r.colaborador))) {
        alocarDia(config, grupos, reg, regs);
        reg.trechos = trechosDoDia(config, reg.r.colaborador, reg.d);
      }
      let falta = 0, concentracao = 0;
      for (const f of funcoesFolg) {
        const trechos = regs.flatMap((x) => x.trechos.filter((t) => t.f === f));
        for (const [x, y, n] of perfilFalta(grupos.get(f)?.demandas || [], trechos, base, base + DIA)) { falta += n * (y - x); concentracao += n * n * (y - x); }
      }
      return [falta, concentracao];
    };
    const moveis = regs.filter((x) => {
      const c = x.r.colaborador, d = x.d;
      if (!Number.isFinite(d.intervaloInicioMin) || d.ajusteManual || c.quadroDominio?.preservarRegime || c.quadroDominio?.tipo === "ciclo") return false;
      return ehFolguista(c) || x.trechos.some((t) => funcoesFolg.has(t.f));
    });
    if (!moveis.length) continue;
    const original0 = new Map(moveis.map((x) => [x, x.d.intervaloInicioMin]));
    const opcoes = new Map(moveis.map((x) => [x, [...new Set([...alternativasIntervalo(x.r.colaborador, x.d, config)]
      .filter((v) => v.intervaloFimMin - v.intervaloInicioMin === x.d.intervaloFimMin - x.d.intervaloInicioMin)
      .map((v) => v.intervaloInicioMin))]]));
    const aplicar = (x, inicio) => {
      const d = x.d, fim = inicio + (d.intervaloFimMin - d.intervaloInicioMin);
      Object.assign(d, {
        intervaloInicioMin: inicio, intervaloFimMin: fim,
        jornadaAplicada: { ...(d.jornadaAplicada || {}), entrada: minToTime(d.entradaMin), intInicio: minToTime(inicio), intFim: minToTime(fim), saida: minToTime(d.saidaMin) },
      });
      x.trechos = trechosDoDia(config, x.r.colaborador, d);
    };
    const melhor = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
    let atual = avaliar();
    for (let rodada = 0; rodada < 3 && atual[0] > 0; rodada++) {
      let mudou = false;
      for (const x of moveis) {
        const inicial = x.d.intervaloInicioMin;
        let escolha = { inicio: inicial, valor: atual };
        for (const inicio of opcoes.get(x)) {
          if (inicio === inicial) continue;
          aplicar(x, inicio);
          const v = avaliar();
          if (melhor(v, escolha.valor) || (v[0] === escolha.valor[0] && v[1] === escolha.valor[1] && escolha.inicio !== inicial && Math.abs(inicio - original0.get(x)) < Math.abs(escolha.inicio - original0.get(x))))
            escolha = { inicio, valor: v };
        }
        aplicar(x, escolha.inicio);
        if (escolha.inicio !== inicial) { mudou = true; atual = avaliar(); } else avaliar();
      }
      if (!mudou) break;
    }
    for (const x of moveis) {
      const antes = original0.get(x);
      if (x.d.intervaloInicioMin === antes) continue;
      x.d.intervaloSugerido = true;
      alteracoes.push({ colaboradorId: x.r.colaborador.id, data, antes: [antes, antes + (x.d.intervaloFimMin - x.d.intervaloInicioMin)], depois: [x.d.intervaloInicioMin, x.d.intervaloFimMin] });
      // Mesma data nas listas de contexto e apuração.
      for (const k of ["diasContexto", "diasApuracao"]) {
        const outro = x.r[k]?.find((y) => y.data === data);
        if (outro) Object.assign(outro, { intervaloInicioMin: x.d.intervaloInicioMin, intervaloFimMin: x.d.intervaloFimMin, intervaloSugerido: true, jornadaAplicada: structuredClone(x.d.jornadaAplicada) });
      }
    }
  }
  alocarFolguistas(config, escala);
  if (!alteracoes.length) return escala;
  return { ...escala, sugestoesIntervalos: [...(escala.sugestoesIntervalos || []), ...alteracoes] };
}

const SITUACAO = { F: "folga", FC: "folga compensada", VA: "férias", AF: "afastamento", I: "indisponível", NC: "não contratado" };

/** Resumo de um folguista para relatórios: em cada dia trabalhado, o horário, a função
 * de cada trecho e quem ele cobre (folga ou pausa de quem tem a função como principal). */
export function resumoFolguista(config, resultado, r, dias) {
  const c = r.colaborador;
  const equipe = resultado.filter((x) => !ehFolguista(x.colaborador));
  const porFuncao = new Map();
  const linhas = [];
  for (const d of dias) {
    if (!trabalha(d)) continue;
    const partes = segmentosTrabalho(d, d.jornadaAplicada || jornadaDoDia(config, d));
    const trechos = partes ? alocacoesDoDia(c, d, partes) : [];
    const cobre = [];
    for (const t of trechos) {
      porFuncao.set(t.funcao, (porFuncao.get(t.funcao) || 0) + t.fimMin - t.inicioMin);
      for (const x of equipe) {
        if (normalizarFuncao(x.colaborador.cargo) !== normalizarFuncao(t.funcao)) continue;
        const dx = x.dias.find((y) => y.data === d.data);
        if (!dx) continue;
        const texto = !trabalha(dx)
          ? `${SITUACAO[dx.status] || "ausência"} de ${x.colaborador.nome}`
          : Number.isFinite(dx.intervaloInicioMin) && dx.intervaloInicioMin < t.fimMin && dx.intervaloFimMin > t.inicioMin
            ? `almoço de ${x.colaborador.nome} (${minToTime(dx.intervaloInicioMin % DIA)}–${minToTime(dx.intervaloFimMin % DIA)})`
            : null;
        if (texto && !cobre.includes(texto)) cobre.push(texto);
      }
    }
    linhas.push({
      data: d.data, weekday: d.weekday, entradaMin: d.entradaMin, saidaMin: d.saidaMin,
      intervalo: Number.isFinite(d.intervaloInicioMin) ? [d.intervaloInicioMin, d.intervaloFimMin] : null,
      trechos: trechos.map((t) => ({ funcao: t.funcao, inicioMin: t.inicioMin, fimMin: t.fimMin })),
      cobre,
    });
  }
  return {
    nome: c.nome,
    horasSemana: c.horasSemana,
    funcoes: funcoesHabilitadas(c).filter((f) => normalizarFuncao(f) !== normalizarFuncao(c.cargo)),
    diasTrabalhados: linhas.length,
    diasSemTrabalho: dias.filter((d) => !trabalha(d)).length,
    horasPorFuncao: [...porFuncao].map(([funcao, minutos]) => ({ funcao, minutos })).sort((a, b) => b.minutos - a.minutos),
    dias: linhas,
  };
}

/** Monta a pessoa a contratar como folguista. */
export function colaboradorFolguista({ id, indice, horasSemana, funcoes }) {
  return {
    id,
    nome: `A contratar ${indice} — ${FUNCAO_FOLGUISTA}`,
    cargo: FUNCAO_FOLGUISTA,
    funcoesHabilitadas: [...new Set(funcoes)],
    horasSemana: Math.min(44, Math.max(1, Number(horasSemana) || 40)),
    aContratar: true,
    folguista: true,
  };
}
