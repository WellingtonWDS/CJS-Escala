/* Seleção em massa: botões "Selecionar todos" e "Remover seleção" para grupos de
 * caixas de marcar ou de botões alternáveis (aria-pressed). Cada clique reaproveita
 * o tratamento já existente do item (o evento de mudança ou o clique do botão),
 * então as regras e o salvamento continuam os mesmos. */
export function botoesSelecao(alvo, rotulo = "") {
  const a = String(alvo).replace(/"/g, "&quot;");
  const nome = rotulo ? ` — ${String(rotulo).replace(/[<>&"]/g, "")}` : "";
  return `<div class="sel-massa no-print" role="group" aria-label="Seleção em massa${nome}"><button type="button" data-sel-acao="todos" data-sel-alvo="${a}">Selecionar todos</button><button type="button" data-sel-acao="nenhum" data-sel-alvo="${a}">Remover seleção</button></div>`;
}
const estado = (el) => (el.matches?.("input") ? el.checked : el.getAttribute?.("aria-pressed") === "true");
const visivel = (el) => !el.disabled && !el.closest?.("[hidden]");
export function instalarSelecaoEmMassa(document) {
  if (!document?.addEventListener || document.__selecaoEmMassa) return;
  document.__selecaoEmMassa = true;
  document.addEventListener("click", (e) => {
    const botao = e.target.closest?.("[data-sel-acao]");
    if (!botao) return;
    e.preventDefault();
    const desejado = botao.dataset.selAcao === "todos", alvo = botao.dataset.selAcao && botao.dataset.selAlvo;
    // A lista pode ser redesenhada a cada clique: consulta de novo a cada passo. Um
    // item que recusar a mudança (regra do próprio campo) não é tentado outra vez.
    const tentados = new Set();
    for (let i = 0; i < 100; i++) {
      const itens = [...document.querySelectorAll(alvo)].filter(visivel);
      const indice = itens.findIndex((el, n) => estado(el) !== desejado && !tentados.has(n));
      if (indice < 0) break;
      tentados.add(indice);
      itens[indice].click();
    }
  });
}
