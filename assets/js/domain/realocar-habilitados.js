import { analisarCobertura } from "./cobertura.js";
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
  for (let rodada = 0; rodada < 3 && total > 0; rodada++) {
    const abertas = new Map();
    for (const l of rel.lacunas) abertas.set(`${l.data}|${normalizarFuncao(l.funcao)}`, l.funcao);
    let mudou = false;
    for (const r of escala.resultado) {
      const outras = funcoesHabilitadas(r.colaborador);
      if (outras.length < 2 || r.colaborador.quadroDominio?.preservarRegime) continue;
      for (const d of r.dias) {
        if (!["T", "FE"].includes(d.status) || d.ajusteManual || d.alocacoesFuncao?.length) continue;
        const atual = funcaoDoDia(r.colaborador, d);
        for (const funcao of outras) {
          if (normalizarFuncao(funcao) === normalizarFuncao(atual) || !abertas.has(`${d.data}|${normalizarFuncao(funcao)}`)) continue;
          const antes = d.funcaoAlocada;
          alocar(r, d, funcao);
          const novo = analisarCobertura(config, escala.resultado), n = faltantes(novo);
          if (n < total && faltantes(novo, atual) <= faltantes(rel, atual)) {
            realocacoes.push({ colaboradorId: r.colaborador.id, nome: r.colaborador.nome, data: d.data, de: atual, para: funcao, minutos: total - n });
            total = n; rel = novo; mudou = true;
            break;
          }
          if (antes === undefined) delete d.funcaoAlocada; else d.funcaoAlocada = antes;
        }
      }
    }
    if (!mudou) break;
  }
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
