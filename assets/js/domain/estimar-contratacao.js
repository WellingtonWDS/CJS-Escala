import { dateFromKey, getMonday, isoDate } from "./datas-horas.js";
import { normalizarFuncao } from "./funcoes.js";

/* Estimativa de contratação a partir dos horários descobertos da proposta.
 * Para cada função, a k-ésima pessoa a contratar cobre os minutos em que faltam
 * ao menos k pessoas. Como o turno é contínuo, a necessidade do dia vai do
 * primeiro ao último minuto descoberto (limitada ao limite diário); por semana, no
 * máximo cinco dias (os de maior necessidade). A carga sugerida é a da semana
 * mais descoberta (turno mínimo de 4h, pausa legal descontada), em quartos de
 * hora e limitada à carga da fase (ex.: 42h). Quem cobriria menos de 2h por semana não é sugerido. */
const chave = (d) => isoDate(d.getFullYear(), d.getMonth(), d.getDate());
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** Turno mínimo considerado para quem será contratado (4h por dia trabalhado). */
export const TURNO_MINIMO = 240;

export function estimarContratacao(lacunas, { carga = 44, limiteDiario = null, maxPessoas = 10, funcionamento = () => null } = {}) {
  const cargaMax = Math.min(44, carga || 44);
  const limite = (limiteDiario || Math.max(8, cargaMax / 5)) * 60;
  const porFuncao = new Map();
  for (const l of lacunas || []) {
    if (!(l.faltantes > 0) || !(l.fimMin > l.inicioMin)) continue;
    const f = normalizarFuncao(l.funcao);
    if (!porFuncao.has(f)) porFuncao.set(f, { funcao: l.funcao, lacunas: [] });
    porFuncao.get(f).lacunas.push(l);
  }
  const resultado = [];
  for (const { funcao, lacunas: ls } of porFuncao.values()) {
    const totalMin = ls.reduce((s, l) => s + (l.fimMin - l.inicioMin) * l.faltantes, 0);
    const pico = Math.max(...ls.map((l) => l.faltantes));
    // Semana (segunda) → dia → camada k → minutos.
    const semanas = new Map();
    for (const l of ls) {
      const semana = chave(getMonday(dateFromKey(l.data)));
      if (!semanas.has(semana)) semanas.set(semana, new Map());
      const dias = semanas.get(semana);
      if (!dias.has(l.data)) dias.set(l.data, Array.from({ length: Math.min(pico, maxPessoas) }, () => ({ min: 0, ini: Infinity, fim: -Infinity })));
      const camadas = dias.get(l.data);
      for (let k = 0; k < Math.min(l.faltantes, camadas.length); k++) {
        const c = camadas[k];
        c.min += l.fimMin - l.inicioMin;
        c.ini = Math.min(c.ini, l.inicioMin);
        c.fim = Math.max(c.fim, l.fimMin);
      }
    }
    const pessoas = [];
    for (let k = 0; k < Math.min(pico, maxPessoas); k++) {
      let pior = 0;
      for (const dias of semanas.values()) {
        // Turno contínuo: do primeiro ao último minuto descoberto da camada no dia.
        // Turno contínuo: do primeiro ao último minuto descoberto, com turno mínimo de 4h.
        const porDia = [...dias.values()].map((c) => (c[k]?.min ? Math.min(limite, Math.max(TURNO_MINIMO, c[k].fim - c[k].ini)) : 0)).sort((a, b) => b - a).slice(0, 5);
        pior = Math.max(pior, porDia.reduce((s, m) => s + m, 0));
      }
      if (pior < 120) continue;
      // Horário sugerido por dia da semana: onde a camada fica descoberta.
      const porSemana = new Map();
      for (const dias of semanas.values())
        for (const [data, c] of dias) {
          if (!c[k]?.min) continue;
          const wd = dateFromKey(data).getDay(), atual = porSemana.get(wd);
          porSemana.set(wd, atual ? { ini: Math.min(atual.ini, c[k].ini), fim: Math.max(atual.fim, c[k].fim) } : { ini: c[k].ini, fim: c[k].fim });
        }
      const horarios = [...porSemana].sort((a, b) => a[0] - b[0]).map(([dia, { ini, fim }]) => {
        let a = ini, b = fim;
        if (b - a < TURNO_MINIMO) { const falta = TURNO_MINIMO - (b - a); a -= Math.floor(falta / 2 / 15) * 15; b = a + TURNO_MINIMO; }
        if (b - a > 360) b += 60; // jornada acima de 6h: cabe 1h de intervalo
        else if (b - a > 240) b += 15; // acima de 4h: 15 min de intervalo
        const f = funcionamento(dia);
        if (f) { // desloca para dentro do funcionamento, sem encurtar
          if (b > f.saida) { a -= b - f.saida; b = f.saida; }
          if (a < f.entrada) { b = Math.min(f.saida, b + (f.entrada - a)); a = f.entrada; }
        }
        a = Math.max(0, a);
        const pausa = b - a > 375 ? 60 : b - a > 240 ? 15 : 0;
        return { dia, entrada: hhmm(a), saida: hhmm(b), trabalho: Math.min(limite, b - a - pausa) };
      });
      // Carga: o que cabe nas janelas sugeridas em até cinco dias, em quartos de hora.
      const minutos = horarios.map((h) => h.trabalho).sort((x, y) => y - x).slice(0, 5).reduce((t, m) => t + m, 0);
      const horas = Math.min(cargaMax, Math.floor(minutos / 15) / 4);
      if (horas < 2) continue;
      pessoas.push({ horas, horarios: horarios.map(({ trabalho, ...h }) => h) });
    }
    const piorSemanaMin = Math.max(0, ...[...semanas.values()].map((dias) =>
      [...dias.values()].reduce((s, c) => s + c.reduce((a, b) => a + b.min, 0), 0)));
    resultado.push({ funcao, horasDescobertas: totalMin / 60, piorSemana: piorSemanaMin / 60, pico, pessoas });
  }
  return resultado.sort((a, b) => b.horasDescobertas - a.horasDescobertas);
}

/** Agrupa as pessoas sugeridas em {funcao, quantidade, horasSemana, horarios}
 * (mesma carga e mesmos horários contam juntos). */
export function agruparSugestao(funcao, pessoas) {
  const mapa = new Map();
  for (const p of pessoas) {
    const k = JSON.stringify([p.horas, p.horarios]);
    const atual = mapa.get(k);
    if (atual) atual.quantidade++;
    else mapa.set(k, { funcao, quantidade: 1, horasSemana: p.horas, horarios: p.horarios });
  }
  return [...mapa.values()].sort((a, b) => b.horasSemana - a.horasSemana);
}
