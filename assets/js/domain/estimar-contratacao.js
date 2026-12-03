import { dateFromKey, getMonday, isoDate } from "./datas-horas.js";
import { normalizarFuncao } from "./funcoes.js";

/* Estimativa de contratação a partir dos horários descobertos da proposta.
 * Para cada função, a k-ésima pessoa a contratar cobre os minutos em que faltam
 * ao menos k pessoas. Como o turno é contínuo, a necessidade do dia vai do
 * primeiro ao último minuto descoberto (limitada ao limite diário); por semana, no
 * máximo cinco dias (os de maior necessidade). A carga sugerida é a da semana
 * mais descoberta (turno mínimo de 4h, pausa legal descontada), em horas
 * inteiras e limitada à carga da fase (ex.: 42h). Quem cobriria menos de 2h por semana não é sugerido. */
const chave = (d) => isoDate(d.getFullYear(), d.getMonth(), d.getDate());
const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** Turno mínimo considerado para quem será contratado (4h por dia trabalhado). */
export const TURNO_MINIMO = 240;
const unir = (lista) => lista.sort((a, b) => a[0] - b[0]).reduce((acc, t) => {
  const u = acc.at(-1);
  if (u && t[0] <= u[1]) u[1] = Math.max(u[1], t[1]); else acc.push([...t]);
  return acc;
}, []);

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
    // Dia → camada k → trechos descobertos [início, fim) em minutos do dia.
    const camadasMax = Math.min(pico, maxPessoas);
    const trechos = new Map();
    for (const l of ls) {
      if (!trechos.has(l.data)) trechos.set(l.data, Array.from({ length: camadasMax }, () => []));
      const camadas = trechos.get(l.data);
      for (let k = 0; k < Math.min(l.faltantes, camadasMax); k++) camadas[k].push([l.inicioMin, l.fimMin]);
    }
    for (const camadas of trechos.values()) camadas.forEach((c, k) => { camadas[k] = unir(c); });
    // Noite descoberta: onde o funcionamento atravessa a meia-noite, a madrugada (a partir
    // de 00:00) continua o trecho que vai até a meia-noite do dia anterior. Os dois formam um só período, iniciado na véspera
    // (ex.: 22h às 6h), e não se juntam à noite seguinte num turno do dia inteiro.
    const datas = [...trechos.keys()].sort(), noturno = new Set();
    for (const data of datas) {
      const d = dateFromKey(data);
      const anterior = trechos.get(chave(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)));
      // Só onde o funcionamento da véspera passa da meia-noite (ex.: empresa 24 horas).
      const f = funcionamento((d.getDay() + 6) % 7), vira = !f || f.saida > 1440;
      if (!anterior) continue;
      trechos.get(data).forEach((c, k) => {
        const cauda = anterior[k]?.at(-1), madrugada = c[0];
        if (!cauda || !madrugada || cauda[1] !== 1440 || madrugada[0] !== 0 || cauda[0] === 0 || !vira) return;
        cauda[1] = 1440 + madrugada[1];
        c.shift();
        noturno.add(k);
      });
    }
    // A madrugada do 1º dia do período é o fim da noite anterior a ele: fica com quem
    // cobre essa noite, sem formar com a noite do próprio dia um turno do dia inteiro.
    trechos.get(datas[0])?.forEach((c, k) => { if (noturno.has(k) && c[0]?.[0] === 0 && c[0][1] < 1440) c.shift(); });
    // Semana (segunda) → dia → camada k → minutos, primeiro e último minuto descoberto.
    const semanas = new Map();
    for (const [data, camadas] of trechos) {
      const semana = chave(getMonday(dateFromKey(data)));
      if (!semanas.has(semana)) semanas.set(semana, new Map());
      semanas.get(semana).set(data, camadas.map((c) => c.length
        ? { min: c.reduce((s, [a, b]) => s + b - a, 0), ini: c[0][0], fim: c.at(-1)[1] }
        : { min: 0, ini: Infinity, fim: -Infinity }));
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
      // Janelas que se sobrepõem se unem; dias com janelas separadas (ex.: a madrugada do
      // 1º dia sem a noite anterior no período) ficam com a janela mais frequente.
      const porSemana = new Map();
      for (const dias of semanas.values())
        for (const [data, c] of dias) {
          if (!c[k]?.min) continue;
          const wd = dateFromKey(data).getDay(), janelas = porSemana.get(wd) || [];
          const j = janelas.find((x) => c[k].ini < x.fim && x.ini < c[k].fim);
          if (j) Object.assign(j, { ini: Math.min(j.ini, c[k].ini), fim: Math.max(j.fim, c[k].fim), min: j.min + c[k].min });
          else janelas.push({ ini: c[k].ini, fim: c[k].fim, min: c[k].min });
          porSemana.set(wd, janelas);
        }
      for (const [wd, janelas] of porSemana) porSemana.set(wd, janelas.sort((x, y) => y.min - x.min)[0]);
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
        // Janela de no máximo 23h45: com 24h ou mais, a saída daria a volta no relógio
        // (ex.: 00:00 às 25:00 viraria 00:00 às 01:00) e a entrada igual à saída é inválida.
        b = Math.min(b, a + 1425);
        const pausa = b - a > 375 ? 60 : b - a > 240 ? 15 : 0;
        return { dia, entrada: hhmm(a), saida: hhmm(b), trabalho: Math.min(limite, b - a - pausa) };
      });
      // Carga: o que cabe nas janelas sugeridas em até cinco dias, em horas inteiras.
      const minutos = horarios.map((h) => h.trabalho).sort((x, y) => y - x).slice(0, 5).reduce((t, m) => t + m, 0);
      const horas = Math.min(cargaMax, Math.floor(minutos / 60));
      if (horas < 2) continue;
      pessoas.push({ horas, horarios: horarios.map(({ trabalho, ...h }) => h) });
    }
    const porSemanaMin = new Map();
    for (const l of ls) {
      const semana = chave(getMonday(dateFromKey(l.data)));
      porSemanaMin.set(semana, (porSemanaMin.get(semana) || 0) + (l.fimMin - l.inicioMin) * l.faltantes);
    }
    const piorSemanaMin = Math.max(0, ...porSemanaMin.values());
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
