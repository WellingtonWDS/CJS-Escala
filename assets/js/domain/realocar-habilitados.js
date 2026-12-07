import { analisarCobertura, segmentosTrabalho } from "./cobertura.js";
import { funcoesHabilitadas, normalizarFuncao, funcaoDoDia, ehFuncaoPrincipal } from "./funcoes.js";

const faltantes = (rel, funcao = null) =>
  rel.lacunas
    .filter((l) => funcao === null || normalizarFuncao(l.funcao) === normalizarFuncao(funcao))
    .reduce((s, l) => s + (l.fimMin - l.inicioMin) * l.faltantes, 0);

/** Na proposta, quem é habilitado em outra função cobre a lacuna dela no dia em que
 * a própria função tem folga de pessoal. Regra: a função é ocupada primeiro por quem a
 * tem como principal; a secundária só preenche o que faltar. Por isso a troca só é
 * aceita quando o total de minutos descobertos diminui e a função de origem não fica
 * descoberta. No fim, realocações que deixaram de ser necessárias são desfeitas. */
export function realocarHabilitados(config, original) {
  if (config.coberturaAtiva !== true || !(config.demandasCobertura || []).length) return original;
  const flexiveis = original.resultado.some((r) => funcoesHabilitadas(r.colaborador).length > 1);
  if (!flexiveis) return original;
  const escala = structuredClone(original);
  let rel = analisarCobertura(config, escala.resultado);
  let total = faltantes(rel);
  const realocacoes = [];
  const alocar = (r, d, funcao) => {
    if (ehFuncaoPrincipal(r.colaborador, funcao)) delete d.funcaoAlocada;
    else d.funcaoAlocada = funcao;
  };
  // Cada data é independente para a cobertura: em cada uma, escolhe a cada passo a
  // realocação (pessoa × função) que mais reduz a falta do dia, e não a primeira que
  // reduz alguma coisa. Antes, a primeira função habilitada da lista levava todos os
  // habilitados (ex.: três pessoas em Serviços com 5h de falta na semana, enquanto o
  // Caixa ficava com uma pessoa só nos dias de folga das titulares).
  const relDoDia = (data) => {
    const anterior = new Date(Date.parse(`${data}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const parcial = escala.resultado.map((r) => ({ ...r, diasContexto: [], dias: r.dias.filter((d) => d.data === data || d.data === anterior) }));
    const rel = analisarCobertura(config, parcial);
    return { ...rel, lacunas: rel.lacunas.filter((l) => l.data === data) };
  };
  const datas = [...new Set(rel.lacunas.map((l) => l.data))].sort();
  for (const data of datas) {
    let atualDia = relDoDia(data);
    for (let passo = 0; passo < 40 && faltantes(atualDia) > 0; passo++) {
      const abertas = new Set(atualDia.lacunas.map((l) => normalizarFuncao(l.funcao)));
      let melhor = null;
      for (const r of escala.resultado) {
        const outras = funcoesHabilitadas(r.colaborador);
        if (outras.length < 2 || r.colaborador.quadroDominio?.preservarRegime) continue;
        const d = r.dias.find((x) => x.data === data);
        if (!d || !["T", "FE"].includes(d.status) || d.ajusteManual || d.alocacoesFuncao?.length) continue;
        const atual = funcaoDoDia(r.colaborador, d);
        for (const funcao of outras) {
          if (normalizarFuncao(funcao) === normalizarFuncao(atual) || !abertas.has(normalizarFuncao(funcao))) continue;
          const antes = d.funcaoAlocada;
          alocar(r, d, funcao);
          const novo = relDoDia(data), n = faltantes(novo);
          if (n < faltantes(atualDia) && faltantes(novo, atual) <= faltantes(atualDia, atual) && (!melhor || n < melhor.n))
            melhor = { r, d, funcao, atual, n, novo };
          if (antes === undefined) delete d.funcaoAlocada; else d.funcaoAlocada = antes;
        }
      }
      if (!melhor) break;
      alocar(melhor.r, melhor.d, melhor.funcao);
      realocacoes.push({ colaboradorId: melhor.r.colaborador.id, nome: melhor.r.colaborador.nome, data, de: melhor.atual, para: melhor.funcao, minutos: faltantes(atualDia) - melhor.n });
      atualDia = melhor.novo;
    }
  }
  rel = analisarCobertura(config, escala.resultado);
  total = faltantes(rel);
  if (!realocacoes.length) return original;
  // Limpeza: devolve à função principal quem não é mais necessário na secundária,
  // sozinho ou em par (troca cruzada entre duas pessoas no mesmo dia).
  const mexidos = new Set(realocacoes.map((x) => `${x.colaboradorId}|${x.data}`));
  const secundarias = () => {
    const lista = [];
    for (const r of escala.resultado)
      for (const d of r.dias)
        if (mexidos.has(`${r.colaborador.id}|${d.data}`) && d.funcaoAlocada && !ehFuncaoPrincipal(r.colaborador, d.funcaoAlocada)) lista.push({ r, d });
    return lista;
  };
  const tentar = (itens) => {
    const antes = itens.map(({ d }) => d.funcaoAlocada);
    for (const { d } of itens) delete d.funcaoAlocada;
    const novo = analisarCobertura(config, escala.resultado);
    if (faltantes(novo) <= total) { total = faltantes(novo); rel = novo; return true; }
    itens.forEach(({ d }, i) => (d.funcaoAlocada = antes[i]));
    return false;
  };
  for (let mudou = true; mudou; ) {
    mudou = false;
    const lista = secundarias();
    for (const item of lista) if (item.d.funcaoAlocada && tentar([item])) mudou = true;
    const restantes = secundarias();
    for (let i = 0; i < restantes.length; i++)
      for (let j = i + 1; j < restantes.length; j++) {
        const a = restantes[i], b = restantes[j];
        if (a.d.data !== b.d.data || !a.d.funcaoAlocada || !b.d.funcaoAlocada) continue;
        // Troca cruzada: cada um está na função principal do outro.
        if (ehFuncaoPrincipal(a.r.colaborador, b.d.funcaoAlocada) && ehFuncaoPrincipal(b.r.colaborador, a.d.funcaoAlocada) && tentar([a, b])) mudou = true;
      }
  }
  const finais = realocacoes.filter((x) => {
    const d = escala.resultado.find((r) => r.colaborador.id === x.colaboradorId)?.dias.find((y) => y.data === x.data);
    return d && normalizarFuncao(funcaoDoDia(escala.resultado.find((r) => r.colaborador.id === x.colaboradorId).colaborador, d)) === normalizarFuncao(x.para);
  });
  if (!finais.length) return original;
  return { ...escala, realocacoesHabilitados: finais };
}

/** Estimativa rápida da falta de cobertura (em minutos-pessoa) depois da realocação dos
 * habilitados, para a escolha das folgas da proposta. Sem ela, quem tem a função principal
 * fora da cobertura (ex.: auxiliar de escritório habilitado no caixa) não conta, e as folgas
 * dos titulares podem se concentrar no mesmo dia. Relaxação: a cada faixa de 5 min, cada
 * habilitado cobre a função (entre as suas) com mais falta naquele momento; a realocação
 * real (realocarHabilitados) escolhe uma função por dia e pode ficar acima disso. */
export function faltaEstimadaComHabilitados(config, resultado) {
  const demandadas = new Set((config.demandasCobertura || []).map((d) => normalizarFuncao(d.funcao)));
  const opcoes = (r) => funcoesHabilitadas(r.colaborador).map(normalizarFuncao).filter((f) => demandadas.has(f));
  const flexivel = (r) => !r.colaborador.quadroDominio?.preservarRegime &&
    opcoes(r).some((f) => f !== normalizarFuncao(r.colaborador.cargo));
  const fixos = resultado.filter((r) => !flexivel(r));
  const rel = analisarCobertura(config, fixos);
  const total = faltantes(rel);
  if (fixos.length === resultado.length || !total) return total;
  const PASSO = 5, base = (data) => Date.parse(`${data}T00:00:00Z`) / 60000;
  const falta = new Map(); // minuto absoluto → Map(função → pessoas faltantes)
  for (const l of rel.lacunas) {
    const f = normalizarFuncao(l.funcao), b = base(l.data);
    for (let t = Math.ceil(l.inicioMin / PASSO) * PASSO; t < l.fimMin; t += PASSO) {
      const k = b + t;
      if (!falta.has(k)) falta.set(k, new Map());
      const m = falta.get(k);
      m.set(f, (m.get(f) || 0) + l.faltantes);
    }
  }
  const presentes = new Map(); // minuto absoluto → listas de funções possíveis
  for (const r of resultado) {
    if (!flexivel(r)) continue;
    const funcoes = opcoes(r);
    for (const d of r.dias) {
      if (!["T", "FE"].includes(d.status) || d.alocacoesFuncao?.length) continue;
      const partes = segmentosTrabalho(d, d.jornadaAplicada || {}) || [];
      const b = base(d.data);
      for (const [a, z] of partes)
        for (let t = Math.ceil(a / PASSO) * PASSO; t < z; t += PASSO) {
          const k = b + t;
          if (!falta.has(k)) continue;
          if (!presentes.has(k)) presentes.set(k, []);
          presentes.get(k).push(funcoes);
        }
    }
  }
  let coberto = 0;
  for (const [k, listas] of presentes) {
    const m = falta.get(k);
    for (const funcoes of listas.sort((a, b) => a.length - b.length)) {
      let melhor = null;
      for (const f of funcoes) if ((m.get(f) || 0) > 0 && (!melhor || m.get(f) > m.get(melhor))) melhor = f;
      if (!melhor) continue;
      m.set(melhor, m.get(melhor) - 1);
      coberto += PASSO;
    }
  }
  return Math.max(0, total - coberto);
}
