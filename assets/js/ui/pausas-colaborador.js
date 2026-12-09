import { escapeHtml } from "../shared/formatacao.js";
import { pausaDoColaborador } from "../domain/pausas-extras.js";
import { atualizarPerfilDominio } from "../import/dominio.js";
import { camposDiasPausa, marcarDiaPausa, textoPausa } from "./pausas-campos.js";

/** Pausas além do almoço no cartão do colaborador (aba Configuração): segue a empresa
 * (aba Jornada), horários próprios (`c.pausasExtras`) ou sem pausas (`c.semPausasExtras`). */
const DURACOES = [5, 10, 15, 20, 30];
const inputClass = "mt-1 block px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white";
const modo = (c) => (c.semPausasExtras ? "sem" : Array.isArray(c.pausasExtras) ? "proprias" : "empresa");
const texto = (lista) => (lista || []).filter((p) => p?.inicio).map(textoPausa).join(", ");
/** Pausas da empresa (aba Jornada) que valem para o colaborador. */
const daEmpresa = (state, c) => (Array.isArray(state.pausasExtras) ? state.pausasExtras : []).filter((p) => pausaDoColaborador(p, c));

export function camposPausas(c, state) {
  const m = modo(c);
  const empresa = texto(daEmpresa(state, c));
  const resumo = m === "sem" ? "sem pausas" : m === "proprias" ? texto(c.pausasExtras) || "horários próprios" : empresa ? `as da empresa: ${empresa}` : "opcional";
  const linhas = m === "proprias" ? c.pausasExtras.map((p, i) => `<div class="flex flex-wrap items-end gap-2" data-pausa-colab-linha="${i}">
      <label class="text-xs font-semibold text-fintria-navySoft">Começa às<input type="time" data-pausa-colab-campo="inicio" data-index="${i}" value="${escapeHtml(p.inicio || "")}" class="${inputClass}"></label>
      <label class="text-xs font-semibold text-fintria-navySoft">Duração<select data-pausa-colab-campo="duracao" data-index="${i}" class="${inputClass}">${DURACOES.map((d) => `<option value="${d}"${Number(p.duracao) === d ? " selected" : ""}>${d} min</option>`).join("")}</select></label>
      ${camposDiasPausa(p, `Pausa ${i + 1} de ${c.nome || "colaborador"}`, `data-index="${i}"`)}
      <button type="button" data-pausa-colab-remover="${i}" class="text-sm text-red-700 underline pb-2" aria-label="Remover pausa ${i + 1}">Remover</button></div>`).join("") : "";
  return `<details data-pausas-colab="${c.id}" class="md:col-span-5 border border-slate-200 rounded-lg bg-white">
  <summary class="cursor-pointer px-3 py-2 text-sm font-semibold text-fintria-navy">Pausas além do almoço <span class="font-normal text-slate-500">· ${escapeHtml(resumo)}</span></summary>
  <div class="p-3 border-t border-slate-100 space-y-3">
    <label class="text-xs font-semibold text-fintria-navySoft block">Pausas deste colaborador<select data-pausa-colab-modo class="${inputClass}">
      <option value="empresa"${m === "empresa" ? " selected" : ""}>Seguir as da empresa (aba Jornada)${empresa ? `: ${escapeHtml(empresa)}` : ""}</option>
      <option value="proprias"${m === "proprias" ? " selected" : ""}>Horários próprios</option>
      <option value="sem"${m === "sem" ? " selected" : ""}>Sem pausas</option>
    </select></label>
    ${m === "proprias" ? `<div class="space-y-2">${linhas || '<p class="text-xs text-slate-500">Nenhuma pausa informada.</p>'}</div>
    <button type="button" data-pausa-colab-adicionar class="text-sm font-semibold text-fintria-azul underline">+ Adicionar pausa</button>` : ""}
    <p class="text-xs text-slate-500">Horários próprios retratam o horário de hoje: valem para a escala atual (e para a carga calculada pelos horários). Na proposta 5×2, valem as pausas da aba Jornada, com os dias e “Quem faz” marcados lá. Se as pausas contam ou não como trabalho é definido na aba Jornada e vale para todos.</p>
  </div></details>`;
}

export function bindPausas({ list, state, onChange, render }) {
  for (const box of list.querySelectorAll("details[data-pausas-colab]")) {
    const c = state.colaboradores.find((x) => String(x.id) === box.dataset.pausasColab);
    if (!c) continue;
    const mudou = () => { if (c.quadroDominio) atualizarPerfilDominio(c, state); onChange(); render(); };
    box.querySelector("[data-pausa-colab-modo]").onchange = (e) => {
      delete c.semPausasExtras;
      if (e.target.value === "sem") { c.semPausasExtras = true; delete c.pausasExtras; }
      else if (e.target.value === "proprias") {
        // Parte das pausas da empresa que valem para ele (sem a lista de quem faz).
        const base = daEmpresa(state, c).map(({ colaboradores, ...p }) => structuredClone(p));
        c.pausasExtras = base.length ? base : [{ inicio: "09:30", duracao: 15 }];
      }
      else delete c.pausasExtras;
      mudou();
    };
    for (const campo of box.querySelectorAll("[data-pausa-colab-campo]"))
      campo.onchange = () => {
        const p = c.pausasExtras?.[Number(campo.dataset.index)];
        if (!p) return;
        p[campo.dataset.pausaColabCampo] = campo.dataset.pausaColabCampo === "duracao" ? Number(campo.value) : campo.value;
        mudou();
      };
    for (const caixa of box.querySelectorAll("[data-pausa-dia]"))
      caixa.onchange = () => {
        const p = c.pausasExtras?.[Number(caixa.dataset.index)];
        if (!p) return;
        if (!marcarDiaPausa(p, Number(caixa.dataset.pausaDia), caixa.checked)) { caixa.checked = true; return; }
        if (c.quadroDominio) atualizarPerfilDominio(c, state);
        onChange();
      };
    for (const b of box.querySelectorAll("[data-pausa-colab-remover]"))
      b.onclick = () => { c.pausasExtras.splice(Number(b.dataset.pausaColabRemover), 1); mudou(); };
    const add = box.querySelector("[data-pausa-colab-adicionar]");
    if (add) add.onclick = () => {
      c.pausasExtras.push({ inicio: ["09:30", "15:00"][c.pausasExtras.length] || "", duracao: 15 });
      mudou();
    };
  }
}
