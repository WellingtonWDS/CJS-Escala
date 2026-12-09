import { escapeHtml } from "../shared/formatacao.js";
import { diasDaPausa, textoDiasPausa } from "../domain/pausas-extras.js";

/* Campos comuns das pausas além do almoço: dias da semana (aba Jornada e cartão do
 * colaborador) e quem faz cada pausa da empresa (aba Jornada).
 * Sem `dias`, a pausa vale todos os dias; sem `colaboradores`, toda a equipe. */
const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const TODOS_DIAS = [0, 1, 2, 3, 4, 5, 6];

/** Caixas dos dias da semana de uma pausa. `attr` identifica a linha (ex.: data-index). */
export function camposDiasPausa(p, rotulo, attr = "") {
  const dias = diasDaPausa(p) || TODOS_DIAS;
  return `<fieldset class="pausa-dias" data-pausa-dias ${attr}><legend class="text-xs font-semibold text-fintria-navySoft">Dias</legend>
    <div class="pausa-dias-opcoes">${DIAS.map((nome, d) => `<label title="${nome}"><input type="checkbox" data-pausa-dia="${d}" ${attr}${dias.includes(d) ? " checked" : ""} aria-label="${escapeHtml(`${rotulo}: ${nome}`)}"><span>${nome}</span></label>`).join("")}</div></fieldset>`;
}

/** Marca ou desmarca um dia. Todos marcados: a pausa volta a valer todos os dias. Não
 * deixa a pausa sem nenhum dia (devolve false para a caixa voltar a ficar marcada). */
export function marcarDiaPausa(p, dia, marcado) {
  const atual = new Set(diasDaPausa(p) || TODOS_DIAS);
  if (marcado) atual.add(dia);
  else atual.delete(dia);
  if (!atual.size) return false;
  if (atual.size === 7) delete p.dias;
  else p.dias = [...atual].sort((a, b) => a - b);
  return true;
}

/** O colaborador usa horários próprios de pausa (aba Configuração)? */
export const proprias = (c) => Array.isArray(c?.pausasExtras) && !c.semPausasExtras;

/** Aviso da aba Jornada: quem não segue as pausas da empresa. */
export function avisoPausasProprias(colaboradores) {
  const nomes = colaboradores.filter(proprias).map((c) => c.nome || "(sem nome)");
  if (!nomes.length) return "";
  const lista = nomes.length > 1 ? `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}` : nomes[0];
  return `${lista} ${nomes.length > 1 ? "têm" : "tem"} horários próprios de pausa (aba Configuração, no cartão do colaborador): as pausas desta lista não valem para ${nomes.length > 1 ? "essas pessoas" : "essa pessoa"}. Para mudar horários ou dias das pausas delas (ex.: tirar a pausa do sábado), altere o cartão ou escolha "Seguir as da empresa".`;
}

/** Resumo de quem faz a pausa da empresa. */
export function textoQuemFaz(p, colaboradores) {
  const ids = Array.isArray(p.colaboradores) && p.colaboradores.length ? p.colaboradores.map(String) : null;
  const seguem = colaboradores.filter((c) => !proprias(c) && !c.semPausasExtras);
  if (!ids) return seguem.length === colaboradores.length ? "toda a equipe" : seguem.length ? `toda a equipe que segue a empresa (${seguem.length})` : "ninguém (todos com horários próprios)";
  const nomes = seguem.filter((c) => ids.includes(String(c.id))).map((c) => c.nome || "(sem nome)");
  return nomes.length ? nomes.join(", ") : "ninguém (todos com horários próprios)";
}

/** Lista de quem faz a pausa da empresa (aba Jornada). */
export function camposQuemFaz(p, i, colaboradores) {
  if (!colaboradores.length) return "";
  const ids = Array.isArray(p.colaboradores) && p.colaboradores.length ? p.colaboradores.map(String) : null;
  return `<details class="pausa-quem" data-pausa-quem="${i}"><summary class="cursor-pointer text-xs font-semibold text-fintria-navySoft">Quem faz: <span class="font-normal">${escapeHtml(textoQuemFaz(p, colaboradores))}</span></summary>
    <div class="mt-2 grid gap-1 sm:grid-cols-2">${colaboradores.map((c) => {
      // Quem tem horários próprios (aba Configuração) ou não faz pausas não usa as da empresa.
      const fora = proprias(c) ? "horários próprios" : c.semPausasExtras ? "sem pausas" : "";
      return `<label class="flex items-center gap-2 text-sm${fora ? " text-slate-500" : ""}"><input type="checkbox" data-pausa-quem-colab="${escapeHtml(String(c.id))}"${fora ? " disabled" : !ids || ids.includes(String(c.id)) ? " checked" : ""}><span class="min-w-0 break-words">${escapeHtml(c.nome || "(sem nome)")}${fora ? ` <span class="text-xs">(${fora})</span>` : ""}</span></label>`;
    }).join("")}</div></details>`;
}

/** Marca ou desmarca alguém numa pausa da empresa. Todos marcados: toda a equipe. */
export function marcarQuemFaz(p, id, marcado, colaboradores) {
  // Só conta quem segue as pausas da empresa (sem horários próprios).
  const seguem = colaboradores.filter((c) => !proprias(c) && !c.semPausasExtras);
  const todos = seguem.map((c) => String(c.id));
  const atual = new Set((Array.isArray(p.colaboradores) && p.colaboradores.length ? p.colaboradores.map(String) : todos).filter((x) => todos.includes(x)));
  if (marcado) atual.add(String(id));
  else atual.delete(String(id));
  if (!atual.size) return false;
  if (todos.every((x) => atual.has(x))) delete p.colaboradores;
  else p.colaboradores = seguem.filter((c) => atual.has(String(c.id))).map((c) => c.id);
  return true;
}

/** "08:30 (15 min, seg a sex)". */
export function textoPausa(p) {
  const dias = textoDiasPausa(p);
  return `${p.inicio} (${Number(p.duracao) || 0} min${dias ? `, ${dias}` : ""})`;
}
