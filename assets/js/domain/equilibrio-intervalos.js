import { normalizarFuncao, habilitadoPara, funcaoDoDia, alocacoesDoDia, validarAlocacoesFuncao } from "./funcoes.js";
import { demandasAbsolutas, segmentosTrabalho, jornadaDoDia } from "./cobertura.js";
import { minToTime } from "./datas-horas.js";
import { alternativasIntervalo } from "./intervalos-cobertura.js";
import { janelasAlmoco } from "./politica-intervalo.js";

/*
 * Equilíbrio dos intervalos na proposta, como o rodízio dos domingos: dentro de cada
 * função e dia, os almoços são espalhados para que a operação não fique descoberta.
 *
 * Só são usados horários de intervalo permitidos (janelas de almoço, intervalo mínimo
 * legal ou do ACT/CCT, tempo mínimo de trabalho antes e depois, restrições individuais);
 * entrada, saída, duração da pausa e horas não mudam. A lei vem antes do equilíbrio:
 * nenhuma alternativa fora das regras é considerada.
 *
 * Critério, em ordem (lexicográfico), medido em cada função e dia:
 *   1. falta de cobertura em relação ao mínimo cadastrado (pessoa × minuto);
 *   2. concentração dessa falta (soma dos quadrados), para não abrir um buraco grande;
 *   3. minutos com a função sem ninguém trabalhando, havendo alguém escalado;
 *   4. intervalos simultâneos (soma dos quadrados de quem está em pausa ao mesmo tempo);
 *   5. menor deslocamento em relação ao horário original.
 *
 * Primeiro cada pessoa recebe o mesmo horário de almoço em todos os dias com o mesmo
 * turno e dia da semana (previsível para o colaborador). Na escala dinâmica, um ajuste
 * fino por data só é aceito quando reduz falta de cobertura ou minutos sem ninguém.
 */
const DIA = 1440;
const minutoData = (key) => {
  const [ano, mes, dia] = key.split("-").map(Number);
  return Date.UTC(ano, mes - 1, dia) / 60000;
};
const CHAVES = ["dias", "diasContexto", "diasApuracao"];
const assinatura = (d) => [d.weekday, d.entradaMin, d.saidaMin, d.intervaloInicioMin, d.intervaloFimMin].join("|");
const trabalha = (d) => ["T", "FE"].includes(d.status);

function comparar(a, b, n = a.length) {
  for (let i = 0; i < n; i++) {
    const diff = a[i] - b[i];
    if (Math.abs(diff) > 1e-9) return diff;
  }
  return 0;
}
const somar = (a, b) => a.map((v, i) => v + b[i]);

export function equilibrarIntervalos(config, original, { rodadas = 6 } = {}) {
  if (config.tipoEscala === "12x36" || !original?.resultado?.length) return original;
  const fixa = config.modeloEscala === "fixa";
  const escala = structuredClone(original);
  const { grupos: demandas } = demandasAbsolutas(config);

  // ── Registro de quem trabalha em cada função, em minutos absolutos ─────────────
  // registros[k] = { pessoa, base, dia, refs: [dias equivalentes nas outras listas] }
  const registros = [];
  const porFuncaoData = new Map(); // `${f}|${base}` -> Set(registro)
  const indexar = (reg, add) => {
    for (const f of reg.funcoes) {
      for (const b of [reg.base, reg.base + DIA]) {
        const k = `${f}|${b}`;
        if (!porFuncaoData.has(k)) porFuncaoData.set(k, new Set());
        porFuncaoData.get(k)[add ? "add" : "delete"](reg);
      }
    }
  };
  const calcularTrechos = (reg) => {
    const { c, dia } = reg;
    const partes = segmentosTrabalho(dia, dia.jornadaAplicada || jornadaDoDia(config, dia));
    reg.trechos = partes
      ? alocacoesDoDia(c, dia, partes).map((a) => ({ f: normalizarFuncao(a.funcao), inicio: reg.base + a.inicioMin, fim: reg.base + a.fimMin }))
      : [];
    reg.funcoes = new Set([normalizarFuncao(funcaoDoDia(c, dia)), ...reg.trechos.map((t) => t.f)]);
    reg.escalado = [reg.base + dia.entradaMin, reg.base + dia.saidaMin];
  };
  escala.resultado.forEach((r, indice) => {
    const c = r.colaborador;
    const pessoa = c.id ?? `linha-${indice}`;
    const dias = new Map([...(r.diasContexto ?? []), ...r.dias].map((d) => [d.data, d]));
    for (const dia of dias.values()) {
      if (!trabalha(dia) || !(dia.horas > 0)) continue;
      if (!habilitadoPara(c, funcaoDoDia(c, dia)) || validarAlocacoesFuncao(c, dia)) continue;
      const reg = { c, r, pessoa, dia, base: minutoData(dia.data) };
      calcularTrechos(reg);
      registros.push(reg);
      indexar(reg, true);
    }
  });
  const registroDe = new Map(registros.map((reg) => [reg.dia, reg]));

  // ── Custo de uma função num trecho de tempo ────────────────────────────────────
  function custo(f, a, b) {
    const vizinhos = new Set();
    for (const base of [a - (a % DIA) - DIA, a - (a % DIA), a - (a % DIA) + DIA])
      for (const reg of porFuncaoData.get(`${f}|${base}`) || []) vizinhos.add(reg);
    const trechos = [], escalados = [];
    for (const reg of vizinhos) {
      for (const t of reg.trechos) if (t.f === f && t.fim > a && t.inicio < b) trechos.push([t.inicio, t.fim]);
      if (reg.escalado[1] > a && reg.escalado[0] < b) escalados.push(reg.escalado);
    }
    // Varredura: +1/−1 para trechos trabalhados e escalados; mínimos por contagem.
    const eventos = [];
    const empurrar = (x, y, tipo, valor) => {
      const i = Math.max(x, a), j = Math.min(y, b);
      if (j > i) eventos.push([i, tipo, valor], [j, tipo, -valor]);
    };
    for (const [x, y] of trechos) empurrar(x, y, 0, 1);
    for (const [x, y] of escalados) empurrar(x, y, 1, 1);
    for (const d of demandas.get(f)?.demandas || []) if (d.fim > a && d.inicio < b) empurrar(d.inicio, d.fim, 2, d.minimo);
    eventos.sort((x, y) => x[0] - y[0]);
    let falta = 0, concentracao = 0, vazio = 0, simultaneos = 0;
    let presentes = 0, escaladosAgora = 0, cursor = a, i = 0;
    const minimos = new Map();
    const necessarios = () => { let m = 0; for (const [v, n] of minimos) if (n > 0 && v > m) m = v; return m; };
    while (cursor < b) {
      while (i < eventos.length && eventos[i][0] <= cursor) {
        const [, tipo, valor] = eventos[i++];
        if (tipo === 0) presentes += valor;
        else if (tipo === 1) escaladosAgora += valor;
        else minimos.set(Math.abs(valor), (minimos.get(Math.abs(valor)) || 0) + Math.sign(valor));
      }
      const proximo = i < eventos.length ? Math.min(eventos[i][0], b) : b;
      const len = proximo - cursor;
      if (len > 0) {
        const faltantes = Math.max(0, necessarios() - presentes);
        falta += faltantes * len;
        concentracao += faltantes * faltantes * len;
        if (escaladosAgora > 0 && presentes === 0) vazio += len;
        const pausa = Math.max(0, escaladosAgora - presentes);
        simultaneos += pausa * pausa * len;
      }
      cursor = proximo;
    }
    return [falta, concentracao, vazio, simultaneos];
  }
  // Custo dos dias de uma unidade: funções da pessoa, no horário escalado de cada dia.
  const custoDias = (regs) =>
    regs.reduce((total, reg) => {
      let v = total;
      for (const f of reg.funcoes) v = somar(v, custo(f, reg.escalado[0], reg.escalado[1]));
      return v;
    }, [0, 0, 0, 0]);

  // ── Aplicação de um horário de intervalo ───────────────────────────────────────
  const aplicar = (reg, inicio) => {
    const d = reg.dia;
    if (d.intervaloInicioMin === inicio) return;
    indexar(reg, false);
    const fim = inicio + d.intervaloMin;
    Object.assign(d, {
      intervaloInicioMin: inicio,
      intervaloFimMin: fim,
      jornadaAplicada: { ...(d.jornadaAplicada || {}), entrada: minToTime(d.entradaMin), intInicio: minToTime(inicio), intFim: minToTime(fim), saida: minToTime(d.saidaMin) },
    });
    calcularTrechos(reg);
    indexar(reg, true);
  };

  // ── Unidades móveis ────────────────────────────────────────────────────────────
  const movel = (r, d) =>
    trabalha(d) && Number.isFinite(d.intervaloInicioMin) && !d.ajusteManual && registroDe.has(d) &&
    r.colaborador.quadroDominio?.tipo !== "ciclo" && !r.colaborador.quadroDominio?.preservarRegime;
  // Só inícios na grade de 15 min (o atual entra se estiver nela): nada de 13:06 herdado
  // da distância até a entrada.
  const iniciosPermitidos = (r, regs) => {
    let comum = null;
    for (const reg of regs) {
      const atual = reg.dia.intervaloInicioMin;
      const s = new Set([...(atual % 15 === 0 ? [atual] : []), ...[...alternativasIntervalo(r.colaborador, reg.dia, config)].map((a) => a.intervaloInicioMin)]);
      comum = comum ? new Set([...comum].filter((x) => s.has(x))) : s;
      if (!comum.size) return [];
    }
    return [...comum].sort((x, y) => x - y);
  };
  // Unidades: o mesmo almoço para a pessoa em todos os dias do mesmo turno (todas as
  // semanas e dias da semana), sem ajuste por data: a folga de um colega não muda o
  // almoço de quem trabalha. Se os dias do turno não tiverem um início permitido em
  // comum, separa pelo horário do dia (entrada e saída) e, por fim, pelo dia da semana.
  const chaves = [
    (d) => [d.turno || "", d.horas > 6].join("|"),
    (d) => [d.turno || "", d.horas > 6, d.entradaMin, d.saidaMin].join("|"),
    assinatura,
  ];
  const unidadesSemana = [];
  const agrupar = (r, regs, nivel) => {
    const grupos = new Map();
    for (const reg of regs) {
      const k = chaves[nivel](reg.dia);
      grupos.set(k, [...(grupos.get(k) || []), reg]);
    }
    for (const lista of grupos.values()) {
      const opcoes = iniciosPermitidos(r, lista);
      if (opcoes.length) unidadesSemana.push({ r, regs: lista, opcoes, original: lista[0].dia.intervaloInicioMin });
      else if (nivel < chaves.length - 1) agrupar(r, lista, nivel + 1);
    }
  };
  for (const r of escala.resultado) agrupar(r, r.dias.filter((d) => movel(r, d)).map((d) => registroDe.get(d)), 0);

  // Desempate: com janelas de almoço cadastradas, o início mais cedo (o primeiro almoço
  // abre a janela: 11:00 numa janela das 11h às 14h); sem janelas, o mais próximo do
  // horário original.
  const comJanelas = janelasAlmoco(config).length > 0;
  // As janelas valem para o almoço (dia acima de 6h); a pausa curta segue a posição original.
  const preferencia = (u, inicio) => (comJanelas && u.regs[0].dia.horas > 6 ? inicio : Math.abs(inicio - u.original));
  function otimizar(unidades) {
    for (let rodada = 0; rodada < rodadas; rodada++) {
      let mudou = false;
      for (const u of unidades) {
        const atual = u.regs[0].dia.intervaloInicioMin;
        // Dias da unidade com inícios diferentes (ex.: um dia ajustado antes): conta
        // como mudança, para que todos fiquem iguais.
        const diferentes = u.regs.some((reg) => reg.dia.intervaloInicioMin !== atual);
        const inicial = custoDias(u.regs);
        let melhor = { inicio: atual, custo: inicial, valido: u.opcoes.includes(atual) && !diferentes };
        for (const inicio of u.opcoes) {
          if (inicio === atual && !diferentes) continue;
          for (const reg of u.regs) aplicar(reg, inicio);
          const v = custoDias(u.regs);
          const ganho = comparar(v, melhor.custo);
          if (!melhor.valido || ganho < 0 || (ganho === 0 && preferencia(u, inicio) < preferencia(u, melhor.inicio)))
            melhor = { inicio, custo: v, valido: true };
        }
        for (const reg of u.regs) aplicar(reg, melhor.inicio);
        if (melhor.inicio !== atual || diferentes) mudou = true;
      }
      if (!mudou) break;
    }
  }
  // Com janelas cadastradas, encaixa os almoços um a um (quem entra antes primeiro), cada
  // um no melhor início dado os já colocados; depois refina. Evita ficar preso em
  // almoços sobrepostos quando dá para espalhar (ex.: 11:00, 12:00, 13:00, 14:00).
  if (comJanelas) {
    const ordem = [...unidadesSemana].sort((a, b) =>
      a.regs[0].dia.entradaMin - b.regs[0].dia.entradaMin || escala.resultado.indexOf(a.r) - escala.resultado.indexOf(b.r));
    for (const u of ordem) for (const reg of u.regs) indexar(reg, false);
    for (const u of ordem) {
      for (const reg of u.regs) indexar(reg, true);
      let melhor = null;
      for (const inicio of u.opcoes) {
        for (const reg of u.regs) aplicar(reg, inicio);
        const v = custoDias(u.regs), g = melhor ? comparar(v, melhor.custo) : -1;
        if (g < 0 || (g === 0 && preferencia(u, inicio) < preferencia(u, melhor.inicio))) melhor = { inicio, custo: v };
      }
      for (const reg of u.regs) aplicar(reg, melhor.inicio);
    }
  }
  otimizar(unidadesSemana);
  // Ainda com falta: tenta mover duas pessoas da mesma função ao mesmo tempo (ex.: a
  // folga de um colega na quarta e a de outros dois na segunda puxam o almoço de alguém
  // para lados opostos; sozinho ele não sai do lugar). Só aceita se a falta diminuir.
  const funcoesDe = (u) => new Set(u.regs.flatMap((reg) => [...reg.funcoes]));
  for (let rodada = 0; rodada < 3; rodada++) {
    let mudou = false;
    for (const u of unidadesSemana) {
      if (!(custoDias(u.regs)[0] > 0)) continue;
      const fu = funcoesDe(u);
      for (const w of unidadesSemana) {
        if (w === u || w.r === u.r || ![...funcoesDe(w)].some((f) => fu.has(f))) continue;
        const regs = [...u.regs, ...w.regs];
        const de = [u.regs[0].dia.intervaloInicioMin, w.regs[0].dia.intervaloInicioMin];
        let melhor = { par: de, custo: custoDias(regs) };
        for (const a of u.opcoes) {
          for (const reg of u.regs) aplicar(reg, a);
          for (const b of w.opcoes) {
            for (const reg of w.regs) aplicar(reg, b);
            const v = custoDias(regs);
            // Só vale se reduzir a falta; entre os pares que reduzem, o melhor nos demais critérios.
            if (v[0] < melhor.custo[0] || (melhor.par !== de && v[0] === melhor.custo[0] && comparar(v, melhor.custo) < 0))
              melhor = { par: [a, b], custo: v };
          }
        }
        for (const reg of u.regs) aplicar(reg, melhor.par[0]);
        for (const reg of w.regs) aplicar(reg, melhor.par[1]);
        if (melhor.par !== de) { mudou = true; break; }
      }
    }
    if (!mudou) break;
    otimizar(unidadesSemana);
  }

  // ── Resultado: replica nas outras listas e registra as mudanças ────────────────
  const alteracoes = [];
  original.resultado.forEach((rOrig, i) => {
    const r = escala.resultado[i];
    const antes = new Map(rOrig.dias.map((d) => [d.data, d]));
    const mudadosPorData = new Map(), mudadosPorAssinatura = new Map();
    for (const d of r.dias) {
      const a = antes.get(d.data);
      if (!a || a.intervaloInicioMin === d.intervaloInicioMin) continue;
      d.intervaloSugerido = true;
      mudadosPorData.set(d.data, d);
      mudadosPorAssinatura.set(assinatura(a), d);
      alteracoes.push({ colaboradorId: r.colaborador.id, data: d.data, antes: [a.intervaloInicioMin, a.intervaloFimMin], depois: [d.intervaloInicioMin, d.intervaloFimMin] });
    }
    if (!mudadosPorData.size) return;
    for (const k of CHAVES.filter((k) => k !== "dias" && r[k])) {
      r[k] = r[k].map((d, j) => {
        const fonte = mudadosPorData.get(d.data) || (fixa ? mudadosPorAssinatura.get(assinatura(rOrig[k][j])) : null);
        return fonte ? { ...d, intervaloInicioMin: fonte.intervaloInicioMin, intervaloFimMin: fonte.intervaloFimMin, intervaloSugerido: true, jornadaAplicada: structuredClone(fonte.jornadaAplicada) } : d;
      });
    }
  });
  if (!alteracoes.length) return original;
  return { ...escala, sugestoesIntervalos: [...(original.sugestoesIntervalos || []), ...alteracoes] };
}
