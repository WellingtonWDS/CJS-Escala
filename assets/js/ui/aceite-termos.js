/* Aceite dos Termos de Uso e Privacidade no primeiro acesso de cada usuário (login
 * individual). O aceite fica registrado no servidor com a versão; uma nova versão
 * (TERMOS_VERSAO) pede novo aceite. Os termos completos ficam em /termos. */
export const TERMOS_VERSAO = "2026-12-01";

export async function exigirAceiteTermos({ document, window, fetchImpl = window.fetch.bind(window) }) {
  let status;
  try {
    const r = await fetchImpl(`/api/account?termos=${TERMOS_VERSAO}`, { cache: "no-store" });
    // Sem a migração no banco (501) ou sem o serviço: não bloqueia o uso.
    if (!r.ok) return { exigido: false, motivo: r.status };
    status = await r.json();
  } catch {
    return { exigido: false, motivo: "rede" };
  }
  if (status?.accepted) return { exigido: false, aceito: true };
  document.documentElement.style.visibility = "visible";
  return new Promise((resolve) => {
    const dialog = document.createElement("dialog");
    dialog.className = "app-dialog termos-dialog no-print";
    dialog.dataset.appDialog = "termos";
    dialog.dataset.termosAceite = "";
    dialog.setAttribute("aria-labelledby", "termos-aceite-titulo");
    dialog.innerHTML = `<form method="dialog"><header><span class="app-dialog-symbol" aria-hidden="true">§</span><h2 id="termos-aceite-titulo">Termos de Uso e Privacidade</h2></header>
      <p>Antes de começar, leia e aceite os termos. O aceite fica registrado no seu primeiro acesso.</p>
      <ul class="termos-resumo">
        <li><b>Ferramenta de apoio:</b> o Reescala apoia o cálculo e a elaboração de escalas. Não presta assessoria jurídica nem contábil.</li>
        <li><b>Responsabilidade do usuário:</b> o escritório confere os dados que cadastra, as escalas, os relatórios e os termos aditivos, e os adequa à convenção coletiva e à situação de cada cliente antes de entregar ou colher assinaturas.</li>
        <li><b>Termos aditivos:</b> são modelos de referência e precisam de revisão jurídica.</li>
        <li><b>Limitação de responsabilidade:</b> a Fintria não responde por autuações, passivos trabalhistas ou prejuízos decorrentes do uso dos documentos; a responsabilidade fica limitada ao valor pago nos últimos 12 meses.</li>
        <li><b>Dados pessoais (LGPD):</b> os dados dos colaboradores são tratados só para prestar o serviço, conforme as instruções do escritório (controlador). Não cadastre dados sensíveis, como motivos de saúde de afastamentos.</li>
        <li><b>Aceite registrado:</b> guardamos a versão aceita, a data e a hora e o navegador usado.</li>
      </ul>
      <p><a href="/termos" target="_blank" rel="noopener" data-termos-completos>Ler os Termos de Uso e a Política de Privacidade completos</a> (versão de ${TERMOS_VERSAO.split("-").reverse().join("/")}).</p>
      <label class="termos-confirma"><input type="checkbox" data-termos-li> Li e aceito os Termos de Uso e a Política de Privacidade.</label>
      <p class="termos-erro" data-termos-erro role="alert" hidden></p>
      <div class="app-dialog-actions"><button type="button" data-termos-sair>Sair</button><button type="submit" data-termos-aceitar data-dialog-accept disabled>Aceitar e continuar</button></div></form>`;
    const caixa = dialog.querySelector("[data-termos-li]"), aceitar = dialog.querySelector("[data-termos-aceitar]");
    const erro = dialog.querySelector("[data-termos-erro]");
    caixa.addEventListener("change", () => { aceitar.disabled = !caixa.checked; });
    dialog.addEventListener("cancel", (e) => e.preventDefault());
    dialog.querySelector("[data-termos-sair]").addEventListener("click", async () => {
      try {
        await fetchImpl("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "logout" }) });
      } catch {}
      window.location.replace("/login.html");
    });
    dialog.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!caixa.checked) return;
      aceitar.disabled = true;
      erro.hidden = true;
      try {
        const r = await fetchImpl("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "acceptTerms", version: TERMOS_VERSAO }) });
        const corpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(corpo.error || "Não foi possível registrar o aceite.");
        dialog.close();
        dialog.remove();
        resolve({ exigido: true, aceito: true, acceptedAt: corpo.acceptedAt });
      } catch (error) {
        erro.textContent = `${error.message} Tente novamente.`;
        erro.hidden = false;
        aceitar.disabled = !caixa.checked;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
    caixa.focus({ preventScroll: true });
  });
}
