/* Textos do resultado da proposta 5×2, compartilhados pela tela (Conversão e
 * comparação) e pelos relatórios em PDF, para que digam exatamente o mesmo. */

export const TITULOS_RESULTADO = {
  suficiente: "O quadro atual é suficiente para cobrir a operação informada nesta proposta 5×2.",
  insuficiente: "O quadro atual é insuficiente para manter esta operação nas condições cadastradas.",
  ajustes: "A proposta precisa de ajustes de horários ou distribuição.",
  incompativel: "A operação está coberta, mas há incompatibilidades a corrigir.",
  nao_avaliada: "Ainda não é possível concluir se o quadro atual é suficiente.",
};

/** Carga contratual: "21h45", "30h". */
export const cargaHoras = (h) => {
  const m = Math.round(h * 60);
  return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;
};

const SIGLAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** "Seg a Sex 10:00–14:00; Sáb 08:00–14:00": agrupa dias seguidos com o mesmo horário. */
export function horariosTexto(horarios) {
  const grupos = [];
  for (const h of [...horarios].sort((a, b) => ((a.dia + 6) % 7) - ((b.dia + 6) % 7))) {
    const g = grupos.at(-1), faixa = `${h.entrada}–${h.saida}`;
    if (g && g.faixa === faixa && (g.ultimo + 1) % 7 === h.dia) { g.ultimo = h.dia; g.n++; }
    else grupos.push({ primeiro: h.dia, ultimo: h.dia, faixa, n: 1 });
  }
  return grupos.map((g) => `${SIGLAS[g.primeiro]}${g.n > 1 ? ` a ${SIGLAS[g.ultimo]}` : ""} ${g.faixa}`).join("; ");
}

/** Sugestão de contratação de uma função (horas descobertas → pessoas e horários). */
export const textoSugestaoContratacao = (d) => d.sugestao.length
  ? d.sugestao.map((x) => `${x.quantidade} pessoa${x.quantidade > 1 ? "s" : ""} de ${cargaHoras(x.horasSemana)}/semana${x.horarios?.length ? ` (${horariosTexto(x.horarios)})` : ""}`).join(" + ")
  : "Menos de 2h por semana: ajuste horários em vez de contratar";

/** Conclusão principal do resultado. */
export function tituloResultado(c) {
  const m = c.comparacao, inferida = m.baseCobertura === "escala_atual";
  if (c.desatualizada) return "Comparação desatualizada — conclusão suspensa.";
  if (inferida && m.status === "insuficiente") return "Para manter a presença atual, será necessário reforçar a equipe ou rever a operação.";
  if (inferida && m.status === "suficiente") return "A proposta mantém a presença observada na escala atual.";
  return TITULOS_RESULTADO[m.status] || TITULOS_RESULTADO.nao_avaliada;
}
export const baseResultado = (m) => m.baseCobertura === "escala_atual"
  ? "Referência estimada a partir dos horários efetivamente trabalhados na escala atual. Não é uma demanda operacional confirmada; os intervalos não contam como presença. A conclusão vale se a empresa precisar manter essa mesma cobertura."
  : "Análise das faixas, funções e quantidades informadas na cobertura operacional.";

export function proximoPasso(c) {
  const m = c.comparacao;
  if (c.desatualizada) return "Gere uma nova proposta antes de decidir ou exportar.";
  if (m.erros) return "Corrija as incompatibilidades da escala. Depois, reavalie os horários descobertos.";
  if (m.status === "insuficiente") return "Confira as funções e horários indicados no diagnóstico. Planeje reforço, cobertura parcial ou revisão da operação; o pico de faltantes não é o total exato de contratações.";
  if (m.faltantesDepois) return "Teste os ajustes de cobertura e revise as disponibilidades. Lacunas de distribuição, isoladamente, não comprovam necessidade de contratar.";
  return "Confira a grade e os intervalos antes de salvar e compartilhar.";
}

/** Pessoas a contratar já incluídas e sugestão restante, em texto corrido. */
export function textoContratacao(m) {
  const incluidos = m.contratados || [], sugestao = m.contratacaoSugerida || [];
  if (incluidos.length)
    return `Inclui ${incluidos.length} pessoa(s) a contratar: ${incluidos.map((x) => `${x.nome} (${cargaHoras(x.horasSemana)})`).join(", ")}. Os horários e folgas estão na escala.${sugestao.length ? ` Ainda falta capacidade: sugestão de mais ${sugestao.map((x) => `${x.quantidade} ${x.funcao}`).join(", ")}.` : ""}`;
  if (sugestao.length)
    return `Contratação sugerida: ${sugestao.map((x) => `${x.quantidade} ${x.funcao} (${cargaHoras(x.horasSemana)})`).join(", ")}, com carga e horário calculados a partir dos horários descobertos.`;
  return "";
}
