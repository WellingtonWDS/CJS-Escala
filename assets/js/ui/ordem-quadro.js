import { closeDialog } from "./motion.js";

/** Modal do quadro da escala: ordem alfabética (padrão) ou agrupado pela função
 * principal. Resolve com "alfabetica", "funcao" ou null (cancelado). */
export function perguntarOrdemQuadro(document, atual = "alfabetica") {
  return new Promise((resolve) => {
    const anterior = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "app-dialog ordem-quadro-dialog no-print";
    dialog.dataset.appDialog = "ordem-quadro";
    dialog.setAttribute("aria-labelledby", "ordem-quadro-titulo");
    const marcado = (v) => ((atual === "funcao" ? "funcao" : "alfabetica") === v ? " checked" : "");
    dialog.innerHTML = `<form method="dialog"><header><span class="app-dialog-symbol" aria-hidden="true">≡</span><h2 id="ordem-quadro-titulo">Ordem do quadro da escala</h2></header>
      <p>Escolha como os colaboradores aparecem nas linhas do quadro.</p>
      <fieldset class="ordem-quadro-opcoes"><legend>Ordem dos colaboradores</legend>
        <label><input type="radio" name="ordem-quadro" value="alfabetica"${marcado("alfabetica")}> <span><b>Ordem alfabética</b><small>Todos os colaboradores pelo nome.</small></span></label>
        <label><input type="radio" name="ordem-quadro" value="funcao"${marcado("funcao")}> <span><b>Agrupado por função principal</b><small>Um bloco por função (cargo), em ordem alfabética dentro de cada função.</small></span></label>
      </fieldset>
      <div class="app-dialog-actions"><button type="button" data-dialog-cancel>Cancelar</button><button type="submit" data-dialog-accept data-ordem-gerar>Gerar quadro</button></div></form>`;
    let terminou = false;
    const fim = async (valor) => {
      if (terminou) return;
      terminou = true;
      await closeDialog(dialog, { remove: true });
      if (anterior?.isConnected) anterior.focus({ preventScroll: true });
      resolve(valor);
    };
    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      fim(dialog.querySelector('[name="ordem-quadro"]:checked')?.value || "alfabetica");
    });
    dialog.querySelector("[data-dialog-cancel]").addEventListener("click", () => fim(null));
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); fim(null); });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('[name="ordem-quadro"]:checked').focus({ preventScroll: true });
  });
}
