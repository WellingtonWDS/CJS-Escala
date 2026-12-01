/* Regras de descanso da Portaria MTE nº 2.041/2026 e do Decreto nº 13.173/2026.
 * Centralizadas para que validação, geração e busca de ajustes usem o mesmo critério. */
import { dateFromKey, isoDate } from "./datas-horas.js";
import { instrumentoValido } from "./ec141.js";

export const PORTARIA = "Portaria MTE nº 2.041/2026";
export const DECRETO = "Decreto nº 13.173/2026";
const DIA = 1440;
export const INTERJORNADA_MIN = 660;

/** Dias que contam como repouso de 24h (folga, folga compensada, feriado não trabalhado). */
export const repousoDoDia = (d) => !!d && ["F", "FC"].includes(d.status);
const trabalha = (d) => !!d && ["T", "FE"].includes(d.status);

/** Descanso mínimo entre duas jornadas: 11h (art. 66 da CLT) somadas às 24h de cada
 * repouso intercalado (art. 4º, § 2º, da Portaria 2.041). No 12×36 vale o ciclo de 36h. */
export function descansoMinimo(config, repousos) {
  if (config?.tipoEscala === "12x36") return 2160;
  return INTERJORNADA_MIN + DIA * Math.max(0, repousos || 0);
}
export function descricaoDescanso(config, repousos) {
  if (config?.tipoEscala === "12x36") return "36h do ciclo 12×36";
  return repousos > 0
    ? `${descansoMinimo(config, repousos) / 60}h (${repousos} repouso${repousos > 1 ? "s" : ""} de 24h + 11h entre jornadas; ${PORTARIA}, art. 4º, § 2º)`
    : "11h do art. 66 da CLT";
}

/** Minutos de descanso entre a saída de `a` e a entrada de `b` (datas ISO distintas). */
export function descansoEntre(a, b) {
  const dist = Math.round((dateFromKey(b.data) - dateFromKey(a.data)) / 86400000);
  return dist * DIA + b.entradaMin - a.saidaMin;
}

/** Confere o descanso entre trabalhos consecutivos de uma sequência ordenada por data.
 * `seq` deve conter os dias intercalados (folgas) para contar os repousos. */
export function conferirDescansos(config, seq) {
  const out = [];
  let anterior = null, repousos = 0;
  for (const d of seq) {
    if (trabalha(d) && Number.isFinite(d.entradaMin) && Number.isFinite(d.saidaMin)) {
      if (anterior) {
        const minimo = descansoMinimo(config, repousos);
        const real = descansoEntre(anterior, d);
        if (real < minimo) out.push({ anterior, dia: d, real, minimo, repousos });
      }
      anterior = d;
      repousos = 0;
    } else if (repousoDoDia(d)) repousos++;
  }
  return out;
}

/** Regras de coincidência do repouso com o domingo aplicáveis ao colaborador. */
export function regrasDomingo(config, colab = {}) {
  const regras = [];
  // ACT/CCT vigente com a mesma regra dominical para homens e mulheres (ex.: um domingo
  // por mês): substitui o revezamento quinzenal das empregadas e o preferencial de 4
  // semanas. A regra do comércio (Lei 10.101/2000) continua valendo: a lei prevalece.
  const referencia = config?.modeloEscala === "fixa" ? config.dataReferenciaFixa
    : Number.isInteger(config?.ano) && Number.isInteger(config?.mes) ? isoDate(config.ano, config.mes, 15) : null;
  const coletivo = referencia && config?.instrumentoColetivo && instrumentoValido(config, referencia, "domingoIgual");
  const semanasColetivo = Math.min(5, Math.max(2, Math.round(Number(config?.instrumentoColetivo?.domingoSemanas) || 4)));
  if (config?.atividadeComercio)
    regras.push({
      tipo: "DOMINGO_COMERCIO", semanas: 3, severidade: "erro",
      fundamento: `Lei nº 10.101/2000, art. 6º, parágrafo único, e ${PORTARIA}, art. 5º, § 4º`,
      texto: "no comércio, o repouso deve coincidir com o domingo ao menos uma vez a cada 3 semanas",
    });
  if (coletivo) {
    regras.push({
      tipo: "DOMINGO_COLETIVO", semanas: semanasColetivo, severidade: "alerta",
      fundamento: "ACT/CCT informado (mesma regra para homens e mulheres)",
      texto: `pelo ACT/CCT, o repouso deve coincidir com o domingo ao menos uma vez a cada ${semanasColetivo} semanas, igual para homens e mulheres`,
    });
    return regras;
  }
  if (colab.sexo === "feminino")
    regras.push({
      tipo: "DOMINGO_MULHER", semanas: 2, severidade: "alerta",
      fundamento: `art. 386 da CLT e ${PORTARIA}, art. 5º, § 3º`,
      texto: "para empregadas, o revezamento quinzenal deve favorecer o repouso dominical",
    });
  regras.push({
    tipo: "DOMINGO_PREFERENCIAL", semanas: 4, severidade: "alerta",
    fundamento: `${PORTARIA}, art. 5º, § 5º`,
    texto: "o repouso deve coincidir, preferencialmente, com o domingo ao menos uma vez a cada 4 semanas",
  });
  return regras;
}

/** Menor intervalo de semanas exigido para um domingo de repouso (para a geração). */
export function periodoDomingo(config, colab = {}) {
  return Math.min(...regrasDomingo(config, colab).map((r) => r.semanas));
}

/** Sequências de domingos trabalhados que ultrapassam cada regra. Ausências programadas
 * (férias/afastamento) e dias sem contrato interrompem a contagem. */
export function sequenciasDomingo(config, colab, dias) {
  const domingos = dias.filter((d) => d.weekday === 0).sort((a, b) => a.data.localeCompare(b.data));
  const out = [];
  for (const regra of regrasDomingo(config, colab)) {
    let seguidos = 0, anterior = null;
    for (const d of domingos) {
      // Um domingo ausente da lista (semana sem dados) também interrompe a contagem.
      if (anterior && Math.round((dateFromKey(d.data) - dateFromKey(anterior.data)) / 86400000) !== 7) seguidos = 0;
      anterior = d;
      if (trabalha(d)) {
        seguidos++;
        if (seguidos === regra.semanas) out.push({ regra, dia: d });
      } else seguidos = 0;
    }
  }
  return out;
}

/* Deslocamento do rodízio dominical de cada colaborador. Os domingos de repouso são
 * diluídos dentro de cada função: cada pessoa recebe a semana do ciclo em que menos
 * colegas da mesma função já folgam (as de ciclo menor, como empregadas a cada 2
 * semanas, primeiro). Assim nenhum domingo concentra as folgas de uma função, e a
 * presença dominical fica equilibrada ao longo do mês. */
const cacheDeslocamentos = new WeakMap();
const mdc = (a, b) => (b ? mdc(b, a % b) : a);
function deslocamentosDomingo(config) {
  const pessoas = config.colaboradores || [];
  const chave = pessoas;
  const guardado = cacheDeslocamentos.get(chave);
  const assinatura = JSON.stringify(pessoas.map((c) => [c.id, c.cargo, periodoDomingo(config, c)]));
  if (guardado?.assinatura === assinatura) return guardado.mapa;
  const mapa = new Map(), porFuncao = new Map();
  for (const c of pessoas) {
    const f = String(c.cargo || "").trim().toLocaleLowerCase("pt-BR");
    if (!porFuncao.has(f)) porFuncao.set(f, []);
    porFuncao.get(f).push(c);
  }
  for (const grupo of porFuncao.values()) {
    const ciclos = grupo.map((c) => periodoDomingo(config, c));
    const horizonte = ciclos.reduce((a, n) => (a * n) / mdc(a, n), 1);
    const carga = new Array(horizonte).fill(0);
    grupo.map((c, i) => ({ c, n: ciclos[i], i }))
      .sort((a, b) => a.n - b.n || a.i - b.i)
      .forEach(({ c, n }) => {
        let melhor = 0, melhorPior = Infinity, melhorSoma = Infinity;
        for (let off = 0; off < n; off++) {
          let pior = 0, soma = 0;
          for (let w = off; w < horizonte; w += n) { pior = Math.max(pior, carga[w] + 1); soma += carga[w]; }
          if (pior < melhorPior || (pior === melhorPior && soma < melhorSoma)) { melhor = off; melhorPior = pior; melhorSoma = soma; }
        }
        for (let w = melhor; w < horizonte; w += n) carga[w]++;
        mapa.set(c, { deslocamento: melhor, horizonte });
      });
  }
  cacheDeslocamentos.set(chave, { assinatura, mapa });
  return mapa;
}

/** Semana em que o colaborador deve ter o domingo como repouso na geração dinâmica.
 * Distribui os domingos de repouso dentro de cada função (ver acima). */
export function domingoDevido(config, colab, segunda, idx) {
  const n = periodoDomingo(config, colab);
  const serial = Math.floor(Date.UTC(segunda.getFullYear(), segunda.getMonth(), segunda.getDate()) / 86400000 / 7);
  const d = deslocamentosDomingo(config).get(colab);
  if (!d) return ((serial + idx) % n + n) % n === 0;
  // Semana do ciclo da função (o horizonte é múltiplo de todos os ciclos).
  const semana = ((serial % d.horizonte) + d.horizonte) % d.horizonte;
  return ((semana - d.deslocamento) % n + n) % n === 0;
}

/** Turnos ininterruptos de revezamento: alterna turnos e cobre períodos diurno e noturno. */
export function turnosIninterruptos(dias) {
  const trab = dias.filter((d) => trabalha(d) && Number.isFinite(d.entradaMin) && Number.isFinite(d.saidaMin));
  const turnos = new Set(trab.map((d) => d.turno || "A"));
  if (turnos.size < 2) return false;
  const noturno = (d) => {
    for (let m = d.entradaMin; m < d.saidaMin; m += 15) {
      const h = ((m % DIA) + DIA) % DIA;
      if (h >= 1320 || h < 300) return true;
    }
    return false;
  };
  const diurno = (d) => {
    for (let m = d.entradaMin; m < d.saidaMin; m += 15) {
      const h = ((m % DIA) + DIA) % DIA;
      if (h >= 300 && h < 1320) return true;
    }
    return false;
  };
  return trab.some(noturno) && trab.some(diurno);
}

/** Dias do mês-calendário de uma data, para apurar médias mensais. */
export function diasDoMes(dias, ano, mes) {
  const n = new Date(ano, mes + 1, 0).getDate();
  const inicio = isoDate(ano, mes, 1), fim = isoDate(ano, mes, n);
  return { n, inicio, fim, dias: dias.filter((d) => d.data >= inicio && d.data <= fim) };
}

