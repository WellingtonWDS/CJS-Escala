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
/** Trechos do dia em função diferente da principal (cargo), para a linha de cobertura
 * do quadro (PDF): "Caixa, 13:00 às 17:00". Vazio quando o dia é todo na função principal. */
export function coberturaOutraFuncao(c,d) {
  if (!["T","FE"].includes(d.status)) return "";
  const norm = (f) => String(f || "").trim().toLocaleLowerCase("pt-BR");
  const cargo = norm(c.cargo);
  let trechos;
  if (d.alocacoesFuncao?.length) trechos = alocacoesDoDia(c,d).map((a) => ({ ...a }));
  else {
    const f = funcaoDoDia(c,d);
    trechos = f && Number.isFinite(d.entradaMin) && Number.isFinite(d.saidaMin) ? [{ funcao: f, inicioMin: d.entradaMin, fimMin: d.saidaMin }] : [];
  }
  const juntos = [];
  for (const a of trechos) {
    const u = juntos.at(-1);
    if (u && u.funcao === a.funcao) u.fimMin = a.fimMin; else juntos.push(a);
  }
  return juntos.filter((a) => norm(a.funcao) !== cargo)
    .map((a) => `${a.funcao}, ${horarioComDia(a.inicioMin)} às ${horarioComDia(a.fimMin)}`).join("\n");
}
