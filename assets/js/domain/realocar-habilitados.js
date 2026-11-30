import { analisarCobertura } from "./cobertura.js";
import { funcoesHabilitadas, normalizarFuncao, funcaoDoDia } from "./funcoes.js";

const faltantes = (rel) => rel.lacunas.reduce((s, l) => s + (l.fimMin - l.inicioMin) * l.faltantes, 0);

/** Na proposta, quem é habilitado em outra função cobre a lacuna dela no dia
 * em que a própria função tem folga de pessoal. Só aceita a troca quando o total
 * de minutos descobertos (todas as funções) diminui. */
export function realocarHabilitados(config, original) {
  if (config.coberturaAtiva !== true || !(config.demandasCobertura || []).length) return original;
  const flexiveis = original.resultado.some((r) => funcoesHabilitadas(r.colaborador).length > 1);
  if (!flexiveis) return original;
  const escala = structuredClone(original);
  let rel = analisarCobertura(config, escala.resultado);
  let total = faltantes(rel);
  const realocacoes = [];
  for (let rodada = 0; rodada < 3 && total > 0; rodada++) {
    const abertas = new Map();
    for (const l of rel.lacunas) abertas.set(`${l.data}|${normalizarFuncao(l.funcao)}`, l.funcao);
    let mudou = false;
    for (const r of escala.resultado) {
      const outras = funcoesHabilitadas(r.colaborador);
      if (outras.length < 2) continue;
      for (const d of r.dias) {
        if (!["T", "FE"].includes(d.status) || d.ajusteManual || d.alocacoesFuncao?.length) continue;
        const atual = funcaoDoDia(r.colaborador, d);
        for (const funcao of outras) {
          if (normalizarFuncao(funcao) === normalizarFuncao(atual) || !abertas.has(`${d.data}|${normalizarFuncao(funcao)}`)) continue;
          const antes = d.funcaoAlocada;
          if (normalizarFuncao(funcao) === normalizarFuncao(r.colaborador.cargo)) delete d.funcaoAlocada;
          else d.funcaoAlocada = funcao;
          const novo = analisarCobertura(config, escala.resultado), n = faltantes(novo);
          if (n < total) {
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
  return { ...escala, realocacoesHabilitados: realocacoes };
}
