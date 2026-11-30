import { escapeHtml } from "../shared/formatacao.js";
import { fmtHoras } from "../domain/datas-horas.js";

/* Marcas no canto superior do card, sem ocupar linha. Antes, cada aviso (ajuste
 * da busca, intervalo sugerido, intervalo reduzido) ocupava uma linha; como todos
 * os cards do quadro têm a mesma altura, um card com avisos aumentava todos. */
const MARCAS = [
  ["ajusteAutomatico", "↻", "ajuste de cobertura aplicado"],
  ["intervaloSugerido", "⇄", "intervalo sugerido para cobertura"],
  ["intervaloReduzido", "↓", "intervalo ajustado ao expediente"],
];
export function marcasCard(d) {
  const marcas = MARCAS.filter(([campo]) => d[campo]).map(([campo, simbolo, texto]) =>
    [simbolo, campo === "intervaloReduzido" ? `${texto} (${fmtHoras(d.intervaloReduzido.para / 60)})` : texto]);
  if (!marcas.length) return "";
  return `<span class="escala-colaborador-marcas">${marcas.map(([simbolo, texto]) =>
    `<span class="escala-marca" title="${escapeHtml(texto[0].toUpperCase() + texto.slice(1))}"><span aria-hidden="true">${simbolo}</span><span class="escala-marca-texto">${escapeHtml(texto[0].toUpperCase() + texto.slice(1))}.</span></span>`).join("")}</span>`;
}
/** Legenda das marcas presentes no quadro (vazia se não houver). */
export function legendaMarcas(html) {
  const presentes = MARCAS.filter(([, simbolo]) => html.includes(`<span aria-hidden="true">${simbolo}</span>`));
  return presentes.length
    ? `<p class="escala-legenda-marcas" data-legenda-marcas>${presentes.map(([, s, t]) => `<span><b aria-hidden="true">${s}</b> ${t}</span>`).join("")}</p>`
    : "";
}
