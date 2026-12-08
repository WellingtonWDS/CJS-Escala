import { demandasAbsolutas, segmentosTrabalho, jornadaDoDia } from "./cobertura.js";
import { normalizarFuncao, funcoesHabilitadas, alocacoesDoDia } from "./funcoes.js";
import { minToTime } from "./datas-horas.js";
import { intervaloMinimo } from "./ec141.js";
import { alternativasIntervalo } from "./intervalos-cobertura.js";

/* Folguista (contratação "coringa"): contrato intermitente (art. 452-A da CLT), sem
 * carga semanal fixa e sem função fixa, habilitado nas funções escolhidas.
 *
 * Ele é convocado só quando a equipe deixa lacunas: depois que a proposta da equipe está
 * pronta (folgas, horários e almoços), o sistema monta, para cada dia, o turno que cobre
 * as lacunas das funções marcadas (folgas, almoços, faixas descobertas). Limites: até 10h
 * de trabalho no dia (8h normais + até 2h extras, art. 59), o limite semanal da fase da
 * EC 141, ao menos um dia sem convocação por semana, intervalo legal (15 min acima de 4h,
 * mínimo legal acima de 6h) e as demais regras da validação legal: um dia que gere erro
 * legal deixa de ser convocado. Na semana com limite apertado, ficam os dias que cobrem
 * mais. Dentro do turno, o horário é dividido entre as funções conforme o que falta em
 * cada momento (ex.: cobre o almoço do Atendente e, em seguida, o do Caixa). */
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

const MIN_CONVOCACAO = 120;   // turno mínimo de uma convocação (min)
const MIN_UTIL = 30;          // só convoca se cobrir ao menos isto (min)
const LIMITE_DIARIO = 600;    // 10h de trabalho efetivo no dia
const CUSTO_OCIOSO = 0.5;     // peso de um minuto convocado sem lacuna para cobrir
const semanaDe = (data) => Math.floor((minutoData(data) / DIA + 3) / 7);

/** Dia sem convocação. */
function naoConvocar(d) {
  Object.assign(d, { status: "F", horas: 0, horasComputadasCCT: 0, naoConvocado: true });
  delete d.convocado; delete d.funcaoAlocada; delete d.alocacoesFuncao;
}
/** Dia convocado: turno [a, b] (minutos do dia) com a pausa em [i, i + pausa]. */
function convocar(d, { a, b, pausa, i }) {
  const horas = (b - a - pausa) / 60;
  Object.assign(d, {
    status: d.feriado ? "FE" : "T", entradaMin: a, saidaMin: b, intervaloMin: pausa,
    intervaloInicioMin: pausa ? i : null, intervaloFimMin: pausa ? i + pausa : null,
    horas, horasPrevistas: horas, horasComputadasCCT: horas, creditoIntervaloCCT: 0, creditoNoturnoCCT: 0,
    jornadaAplicada: { entrada: minToTime(a % DIA), intInicio: pausa ? minToTime(i % DIA) : "", intFim: pausa ? minToTime((i + pausa) % DIA) : "", saida: minToTime(b % DIA) },
    convocado: true,
  });
  delete d.naoConvocado; delete d.intervaloReduzido; delete d.intervaloAjustadoPolitica; delete d.funcaoAlocada; delete d.alocacoesFuncao;
}

/** Na escala inicial da proposta, o folguista não tem dias: a convocação vem no fim. */
export function dispensarFolguistas(escala) {
  for (const r of escala.resultado)
    if (ehFolguista(r.colaborador))
      for (const d of new Set([...(r.diasContexto || []), ...r.dias, ...(r.diasApuracao || [])])) naoConvocar(d);
  return escala;
}

const sobreposicao = (lista, x, y) => lista.reduce((t, [p, q]) => t + Math.max(0, Math.min(q, y) - Math.max(p, x)), 0);

/** Melhor turno do dia para cobrir os minutos úteis (lacunas), em minutos do dia. */
function melhorTurno(uteis, { limite, minimoPausa, janela }) {
  let melhor = null;
  for (let p = 0; p < uteis.length; p++)
    for (let q = p; q < uteis.length; q++) {
      const a = uteis[p][0], b = uteis[q][1], span = b - a;
      const pausa = span <= 240 ? 0 : span - 15 <= 360 ? 15 : minimoPausa;
      const trabalho = span - pausa;
      if (trabalho > limite || trabalho <= 0) continue;
      let i = null, perdido = 0;
      if (pausa) {
        // Pausa onde menos atrapalha, com ao menos 1h de trabalho antes e depois.
        let menor = Infinity;
        for (let x = a + 60; x + pausa <= b - 60; x += 5) {
          const v = sobreposicao(uteis, x, x + pausa);
          if (v < menor) { menor = v; i = x; }
        }
        if (i === null) continue;
        perdido = menor;
      }
      const util = sobreposicao(uteis, a, b) - perdido;
      if (util < MIN_UTIL) continue;
      const nota = util - CUSTO_OCIOSO * (trabalho - util);
      if (!melhor || nota > melhor.nota) melhor = { a, b, pausa, i, util, trabalho, nota };
    }
  if (!melhor) return null;
  // Convocação mínima: completa o turno dentro da faixa com demanda (sem pausa).
  if (melhor.trabalho < MIN_CONVOCACAO && !melhor.pausa) {
    const falta = Math.min(MIN_CONVOCACAO, limite) - melhor.trabalho;
    const depois = Math.max(0, Math.min(falta, janela[1] - melhor.b));
    const antes = Math.max(0, Math.min(falta - depois, melhor.a - janela[0]));
    melhor.b += depois; melhor.a -= antes; melhor.trabalho += depois + antes;
  }
  return melhor;
}

/** Minutos do dia (relativos à data) em que alguma das funções tem falta. */
function lacunasDoDia(config, grupos, funcoes, regs, data) {
  const base = minutoData(data);
  const doDia = funcoes.flatMap((f) => (grupos.get(f)?.demandas || []).filter((x) => x.inicio < base + DIA && x.fim > base));
  if (!doDia.length) return null;
  const a0 = Math.min(...doDia.map((x) => x.inicio)), b0 = Math.max(...doDia.map((x) => x.fim));
  // Ele cobre uma função de cada vez: basta que alguma tenha falta no minuto.
  const faltas = funcoes.flatMap((f) => perfilFalta(grupos.get(f)?.demandas || [], regs.flatMap((x) => x.trechos.filter((t) => t.f === f)), a0, b0));
  const uteis = [];
  let total = 0;
  for (const [x, y, n] of faltas.map(([x, y, n]) => [x - base, y - base, n]).sort((p, q) => p[0] - q[0])) {
    total += (y - x) * n;
    const u = uteis.at(-1);
    if (u && x <= u[1]) u[1] = Math.max(u[1], y); else uteis.push([x, y]);
  }
  if (!uteis.length) return null;
  return { uteis, total, opcoes: { minimoPausa: intervaloMinimo(config, data), janela: [a0 - base, b0 - base] } };
}

/** Antes da convocação, em cada data, os almoços da equipe nas funções dos folguistas
 * podem mudar (só para horários permitidos) quando isso deixa as lacunas juntas o
 * bastante para uma convocação cobrir mais, com menos horas convocadas. Não se aplica ao
 * padrão fixo. Critério: falta que sobra depois do turno do folguista; depois, horas do
 * turno; depois, menor deslocamento. */
export function coordenarAlmocosParaFolguistas(config, original) {
  const folguistas = original.resultado.filter((r) => ehFolguista(r.colaborador));
  if (!folguistas.length || config.modeloEscala === "fixa" || config.coberturaAtiva === false || !(config.demandasCobertura || []).length) return original;
  const escala = structuredClone(original);
  const { grupos, inicio, fim } = demandasAbsolutas(config);
  const funcoes = [...new Set(folguistas.flatMap((r) => funcoesHabilitadas(r.colaborador).filter((f) => normalizarFuncao(f) !== normalizarFuncao(r.colaborador.cargo)).map(normalizarFuncao)))];
  const alteracoes = [];
  const datas = [...new Set(escala.resultado.flatMap((r) => r.dias.map((d) => d.data)))].filter((x) => minutoData(x) >= inicio && minutoData(x) < fim);
  for (const data of datas) {
    const regs = contextoData(config, escala, data).filter((x) => !ehFolguista(x.r.colaborador));
    const avaliar = () => {
      const dia = lacunasDoDia(config, grupos, funcoes, regs, data);
      if (!dia) return [0, 0];
      const t = melhorTurno(dia.uteis, { ...dia.opcoes, limite: LIMITE_DIARIO });
      // Falta que sobra: total menos o que o turno cobre (uma pessoa por minuto).
      return [dia.total - (t?.util || 0), t?.trabalho || 0];
    };
    const moveis = regs.filter((x) => {
      const c = x.r.colaborador, d = x.d;
      return Number.isFinite(d.intervaloInicioMin) && !d.ajusteManual && !c.quadroDominio?.preservarRegime && c.quadroDominio?.tipo !== "ciclo" && x.trechos.some((t) => funcoes.includes(t.f));
    });
    if (!moveis.length) continue;
    let atual = avaliar();
    if (!atual[0]) continue;
    const inicial = new Map(moveis.map((x) => [x, x.d.intervaloInicioMin]));
    const aplicar = (x, ini) => {
      const d = x.d, dur = d.intervaloFimMin - d.intervaloInicioMin;
      Object.assign(d, {
        intervaloInicioMin: ini, intervaloFimMin: ini + dur,
        jornadaAplicada: { ...(d.jornadaAplicada || {}), entrada: minToTime(d.entradaMin % DIA), intInicio: minToTime(ini % DIA), intFim: minToTime((ini + dur) % DIA), saida: minToTime(d.saidaMin % DIA) },
      });
      x.trechos = trechosDoDia(config, x.r.colaborador, d);
    };
    const opcoes = new Map(moveis.map((x) => [x, [...new Set([...alternativasIntervalo(x.r.colaborador, x.d, config)]
      .filter((v) => v.intervaloFimMin - v.intervaloInicioMin === x.d.intervaloFimMin - x.d.intervaloInicioMin)
      .map((v) => v.intervaloInicioMin))]]));
    const melhor = (v, w) => v[0] < w[0] || (v[0] === w[0] && v[1] < w[1]);
    for (let rodada = 0; rodada < 3; rodada++) {
      let mudou = false;
      for (const x of moveis) {
        const de = x.d.intervaloInicioMin;
        let escolha = { ini: de, v: atual };
        for (const ini of opcoes.get(x)) {
          if (ini === de) continue;
          aplicar(x, ini);
          const v = avaliar();
          if (melhor(v, escolha.v) || (v[0] === escolha.v[0] && v[1] === escolha.v[1] && escolha.ini !== de && Math.abs(ini - inicial.get(x)) < Math.abs(escolha.ini - inicial.get(x))))
            escolha = { ini, v };
        }
        aplicar(x, escolha.ini);
        if (escolha.ini !== de) { mudou = true; atual = escolha.v; }
      }
      if (!mudou) break;
    }
    for (const x of moveis) {
      const antes = inicial.get(x);
      if (x.d.intervaloInicioMin === antes) continue;
      x.d.intervaloSugerido = true;
      const dur = x.d.intervaloFimMin - x.d.intervaloInicioMin;
      alteracoes.push({ colaboradorId: x.r.colaborador.id, data, antes: [antes, antes + dur], depois: [x.d.intervaloInicioMin, x.d.intervaloFimMin] });
      for (const k of ["diasContexto", "diasApuracao"]) {
        const outro = x.r[k]?.find((y) => y.data === data);
        if (outro && outro !== x.d) Object.assign(outro, { intervaloInicioMin: x.d.intervaloInicioMin, intervaloFimMin: x.d.intervaloFimMin, intervaloSugerido: true, jornadaAplicada: structuredClone(x.d.jornadaAplicada) });
      }
    }
  }
  if (!alteracoes.length) return original;
  return { ...escala, sugestoesIntervalos: [...(escala.sugestoesIntervalos || []), ...alteracoes] };
}

/** Convoca os folguistas da escala (altera os dias). Use com a equipe já definida. */
export function convocarFolguistas(config, escala, domain = null) {
  const folguistas = escala.resultado.filter((r) => ehFolguista(r.colaborador));
  if (!folguistas.length) return escala;
  dispensarFolguistas(escala);
  const demandas = config.coberturaAtiva !== false ? config.demandasCobertura || [] : [];
  if (!demandas.length) return escala;
  const { grupos, inicio, fim } = demandasAbsolutas(config);
  for (const r of folguistas) {
    const c = r.colaborador;
    const funcoes = funcoesHabilitadas(c).filter((f) => normalizarFuncao(f) !== normalizarFuncao(c.cargo)).map(normalizarFuncao);
    const candidatos = [];
    for (const d of r.dias) {
      const base = minutoData(d.data);
      if (base < inicio || base >= fim) continue;
      const dia = lacunasDoDia(config, grupos, funcoes, contextoData(config, escala, d.data), d.data);
      if (!dia) continue;
      const turno = melhorTurno(dia.uteis, { ...dia.opcoes, limite: LIMITE_DIARIO });
      if (turno) candidatos.push({ d, uteis: dia.uteis, opcoes: dia.opcoes, turno });
    }
    // Os dias que mais cobrem primeiro, dentro do limite semanal e do repouso semanal.
    // Repousos da escala da proposta (5×2: dois por semana) também valem para ele.
    const maxDias = 7 - (config.tipoEscala === "6x1" ? 1 : 2);
    const usado = new Map(), dias = new Map(), convocados = [];
    for (const cand of candidatos.sort((x, y) => y.turno.nota - x.turno.nota)) {
      const sem = semanaDe(cand.d.data);
      const limiteSemana = 60 * (Number(cand.d.limiteSemanal) || 44);
      if ((dias.get(sem) || 0) >= maxDias) continue;
      const resta = Math.min(LIMITE_DIARIO, limiteSemana - (usado.get(sem) || 0));
      if (resta < MIN_UTIL) continue;
      const turno = cand.turno.trabalho <= resta ? cand.turno : melhorTurno(cand.uteis, { ...cand.opcoes, limite: resta });
      if (!turno) continue;
      convocar(cand.d, turno);
      cand.turno = turno;
      usado.set(sem, (usado.get(sem) || 0) + turno.trabalho);
      dias.set(sem, (dias.get(sem) || 0) + 1);
      convocados.push(cand);
    }
    // A lei vem antes: um dia que gere erro legal deixa de ser convocado.
    if (domain)
      for (let k = 0; k < 60; k++) {
        const erros = domain.validarLegal(c, r.dias, r.diasContexto, r.diasApuracao).filter((x) => x.severidade === "erro");
        if (!erros.length) break;
        const data = erros.map((x) => x.data || String(x.mensagem).match(/\d{4}-\d{2}-\d{2}/)?.[0]).find(Boolean);
        if (!data) break;
        const ativos = convocados.filter((x) => trabalha(x.d));
        const alvo = ativos.find((x) => x.d.data === data)
          || ativos.filter((x) => semanaDe(x.d.data) === semanaDe(data)).sort((x, y) => x.turno.nota - y.turno.nota)[0];
        if (!alvo) break;
        naoConvocar(alvo.d);
      }
    // Funções do dia já definidas: o próximo folguista vê esta presença.
    alocarFolguistas(config, escala);
  }
  if (folguistas.length > 1) revezarFolgasDosFolguistas(config, escala, folguistas, { grupos, inicio, fim }, domain);
  return escala;
}

/** Com mais de um folguista, as folgas deles não coincidem: em cada data com lacuna nas
 * funções deles, ao menos um é convocado. Quem tem folga sobrando na semana é convocado
 * direto; senão, troca por um dia da mesma semana em que outro folguista já trabalha (o
 * dia trocado continua coberto). A lei vem antes: troca que gere erro legal é desfeita. */
function revezarFolgasDosFolguistas(config, escala, folguistas, { grupos, inicio, fim }, domain) {
  const maxDias = 7 - (config.tipoEscala === "6x1" ? 1 : 2);
  const funcoesDe = (r) => funcoesHabilitadas(r.colaborador).filter((f) => normalizarFuncao(f) !== normalizarFuncao(r.colaborador.cargo)).map(normalizarFuncao);
  const diaDe = (r, data) => r.dias.find((d) => d.data === data);
  const minutos = (d) => (trabalha(d) ? Math.round((Number(d.horas) || 0) * 60) : 0);
  const legal = (r) => !domain || !domain.validarLegal(r.colaborador, r.dias, r.diasContexto, r.diasApuracao).some((x) => x.severidade === "erro");
  const datas = [...new Set(folguistas.flatMap((r) => r.dias.map((d) => d.data)))]
    .filter((x) => minutoData(x) >= inicio && minutoData(x) < fim).sort();
  const alteradas = new Set();
  for (const data of datas) {
    if (folguistas.some((r) => { const d = diaDe(r, data); return d && trabalha(d); })) continue;
    const contexto = contextoData(config, escala, data);
    const opcoes = folguistas.map((r) => {
      const d = diaDe(r, data);
      // Só dias sem convocação; férias, afastamentos e ajustes manuais ficam como estão.
      if (!d || !d.naoConvocado || d.ajusteManual) return null;
      const dia = lacunasDoDia(config, grupos, funcoesDe(r), contexto, data);
      if (!dia) return null;
      const turno = melhorTurno(dia.uteis, { ...dia.opcoes, limite: LIMITE_DIARIO });
      return turno ? { r, d, dia, turno } : null;
    }).filter(Boolean).sort((x, y) => y.turno.nota - x.turno.nota);
    for (const { r, d, dia } of opcoes) {
      const sem = semanaDe(data);
      const daSemana = r.dias.filter((x) => x !== d && semanaDe(x.data) === sem);
      const limiteSemana = 60 * (Number(d.limiteSemanal) || 44);
      // Dias da semana que podem ser trocados: outro folguista também trabalha neles.
      const trocas = [null, ...daSemana.filter((x) => trabalha(x) && x.convocado && !x.ajusteManual
        && folguistas.some((o) => o !== r && trabalha(diaDe(o, x.data) || {})))
        .sort((x, y) => minutos(x) - minutos(y))];
      let feito = false;
      for (const troca of trocas) {
        const ativos = daSemana.filter((x) => trabalha(x) && x !== troca);
        if (ativos.length >= maxDias) continue;
        const resta = Math.min(LIMITE_DIARIO, limiteSemana - ativos.reduce((t, x) => t + minutos(x), 0));
        if (resta < MIN_UTIL) continue;
        const turno = melhorTurno(dia.uteis, { ...dia.opcoes, limite: resta });
        if (!turno) continue;
        const antes = troca && structuredClone(troca);
        if (troca) naoConvocar(troca);
        convocar(d, turno);
        if (legal(r)) {
          alteradas.add(data);
          if (troca) alteradas.add(troca.data);
          feito = true;
          break;
        }
        naoConvocar(d);
        if (troca) { for (const k of Object.keys(troca)) delete troca[k]; Object.assign(troca, antes); }
      }
      if (feito) break;
    }
  }
  if (alteradas.size) alocarFolguistas(config, escala, alteradas);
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
export function colaboradorFolguista({ id, indice, funcoes }) {
  return {
    id,
    nome: `A contratar ${indice} — ${FUNCAO_FOLGUISTA}`,
    cargo: FUNCAO_FOLGUISTA,
    funcoesHabilitadas: [...new Set(funcoes)],
    // Intermitente: sem carga fixa; 44h é só o teto contratual de referência.
    horasSemana: 44,
    intermitente: true,
    aContratar: true,
    folguista: true,
  };
}
