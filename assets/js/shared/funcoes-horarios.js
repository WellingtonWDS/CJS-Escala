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
