import { alocacoesDoDia, funcaoDoDia } from "../domain/funcoes.js";
import { horarioComDia } from "../domain/datas-horas.js";
export function descricaoFuncoes(c,d) {
  return d.alocacoesFuncao?.length
    ? alocacoesDoDia(c,d).map(a=>`${horarioComDia(a.inicioMin)}–${horarioComDia(a.fimMin)}: ${a.funcao}`).join(" · ")
    : funcaoDoDia(c,d);
}
/** Versão curta para o card: só os períodos em outra função que a do cargo
 * (o restante do dia é na função do cargo). A descrição completa fica no título. */
export function descricaoFuncoesCurta(c,d) {
  if (!d.alocacoesFuncao?.length) return funcaoDoDia(c,d);
  const cargo = String(c.cargo || "").trim().toLocaleLowerCase("pt-BR");
  const outras = alocacoesDoDia(c,d).filter(a=>String(a.funcao||"").trim().toLocaleLowerCase("pt-BR") !== cargo);
  return outras.length
    ? outras.map(a=>`${a.funcao} ${horarioComDia(a.inicioMin)}–${horarioComDia(a.fimMin)}`).join(" · ")
    : funcaoDoDia(c,d);
}
/** Função do dia para a célula do quadro (PDF), curta: "Função: Caixa" ou, no dia
 * dividido, uma linha por trecho ("Caixa até 12:00", "Repositor 13:00–17:00"). */
export function funcaoNoQuadro(c,d) {
  if (!d.alocacoesFuncao?.length) return `Função: ${funcaoDoDia(c,d) || c.cargo || "—"}`;
  const juntos = [];
  for (const a of alocacoesDoDia(c,d)) {
    const u = juntos.at(-1);
    if (u && u.funcao === a.funcao) u.fimMin = a.fimMin; else juntos.push({ ...a });
  }
  return juntos.length === 1 ? `Função: ${juntos[0].funcao}` : juntos.map(a=>`${a.funcao} ${horarioComDia(a.inicioMin)}–${horarioComDia(a.fimMin)}`).join("\n");
}
