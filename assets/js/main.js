import { initSeasonalDecorations } from "./seasonal.js";
import { requireSession } from "./session.js";
import { getDialogs } from "./ui/dialogs.js";
import { initLoading } from "./ui/loading.js";
import { initWindowMotion } from "./ui/motion.js";
initWindowMotion(document);
initLoading(document);
initSeasonalDecorations(document);
document.body.dataset.loadingLabel = "Abrindo sua sessão";
document.body.setAttribute("aria-busy", "true");
const session = await requireSession();
document.body.removeAttribute("aria-busy");
// Termos de Uso e Privacidade: aceite no primeiro acesso de cada usuário (login individual).
if (session?.user?.id) {
  const { exigirAceiteTermos } = await import("./ui/aceite-termos.js");
  await exigirAceiteTermos({ document, window });
}
if (session) {
  const { createApplication } = await import("./app.js");
  const env = {
    document,
    localStorage: {
      getItem: (...args) => window.localStorage.getItem(...args),
      setItem: (...args) => window.localStorage.setItem(...args),
      removeItem: (...args) => window.localStorage.removeItem(...args),
    },
    location,
    window,
    Blob,
    URL,
    ...getDialogs(document),
    setTimeout: (...args) => window.setTimeout(...args),
  };
  let workspace, remote = null;
  if (session.user) {
    const { createWorkspace } = await import("./state/workspace.js");
    workspace = createWorkspace(window.localStorage, session.user.id);
    const context = workspace.context();
    if (context) {
      try {
        const { createRemotePersistence } = await import(
          "./services/persistence.js"
        );
        const companies = await createRemotePersistence().listCompanies(
          context.officeId,
        );
        if (!companies.some((c) => c.id === context.companyId))
          workspace.reset();
        // Sem cópia local (faltou espaço no navegador): reabre o preenchimento salvo
        // pelo servidor, mantendo a empresa que estava aberta.
        else if (context.draftId && !workspace.temCopia()) {
          const persistence = createRemotePersistence();
          const row = await persistence.getDraft(context.officeId, context.companyId, context.draftId).catch(() => null);
          if (row?.state && row.schema_version === 1) {
            const { validateSnapshot } = await import("./state/workspace.js");
            try {
              workspace.activate({ ...context, revision: row.revision }, validateSnapshot(row.state), { allowVolatile: true });
            } catch {} // formato incompatível: segue com o preenchimento vazio da empresa
          }
        }
      } catch {
        document.body.innerHTML =
          "<main><p>Não foi possível conferir o acesso à empresa. Recarregue a página para tentar novamente.</p></main>";
        document.documentElement.style.visibility = "visible";
        throw Error("Acesso à empresa não confirmado.");
      }
    }
    env.localStorage = {
      ...workspace.storage,
      setItem: (...args) => {
        try { workspace.storage.setItem(...args); }
        finally { window.dispatchEvent(new Event("cjs-local-save")); }
      },
    };
    env.beforeClearState = async () => {
      if (workspace.pending()) {
        await env.alert(
          "Há um envio pendente de confirmação. Resolva esse envio antes de limpar o preenchimento.",
        );
        return false;
      }
      return true;
    };
    document.getElementById("btn-limpar-dados").textContent =
      "Limpar preenchimento local";
    // Com servidor, os preenchimentos ficam salvos por empresa: o botão de limpeza local não é necessário.
    document.getElementById("btn-limpar-dados").hidden = !!session.persistenceEnabled;
    env.individual = true;
    env.preserveSavedPeriod = Boolean(workspace.context());
  }
  const app = createApplication({ env });
  app.bindEvents();
  app.init();
  if (session.persistenceEnabled && workspace) {
    const { createDominioCompanyResolver } = await import(
      "./ui/dominio-company.js"
    );
    env.resolveDominioImport = createDominioCompanyResolver({
      document,
      window,
      workspace,
      state: app.state,
    });
    document.getElementById("storage-description").textContent =
      "Preencha e salve planejamentos por empresa";
    const { initRemoteWorkspace } = await import("./ui/remote-workspace.js");
    let planControl = null;
    remote = await initRemoteWorkspace({ app, workspace, document, window, planGate: (acao) => (planControl ? planControl.exigir(acao) : true) });
    const { initPlanControl } = await import("./ui/plan-gate.js");
    planControl = initPlanControl({ document, window, workspace, state: app.state });
    env.planGate = planControl.exigir;
    env.empresaServidor = planControl.empresa;
    env.contextoServidor = () => workspace.context();
    // Marca do escritório para os relatórios PDF (cache por escritório; renovado ao salvar).
    const { createBrandingService } = await import("./services/branding.js");
    const branding = createBrandingService(), marcas = new Map();
    window.addEventListener("cjs-brand-changed", (e) => marcas.delete(e.detail?.officeId));
    env.marcaEscritorio = async () => {
      const c = workspace.context();
      if (!c) return null;
      if (!marcas.has(c.officeId)) marcas.set(c.officeId, branding.get(c.officeId).catch((error) => { marcas.delete(c.officeId); throw error; }));
      return marcas.get(c.officeId);
    };
    await planControl.refresh();
  }
  if (session.user) {
    const { initNavigation } = await import("./ui/navigation.js");
    initNavigation({ session, document, window, app, workspace, remote });
    // Somente Admin: exportação do preenchimento para análise do suporte.
    const { initExportarSuporte, initImportarPreenchimento } = await import("./ui/exportar-suporte.js");
    initExportarSuporte({ document, window, app, session,
      contexto: () => ({ empresa: document.querySelector("[data-header-empresa-nome]")?.textContent || "" }) });
    initImportarPreenchimento({ document, window, app, session, avisar: (m) => env.alert(m) });
    document.querySelector("[data-footer-storage]").textContent = session.persistenceEnabled
      ? "Salve seus preenchimentos por empresa para mantê-los no servidor."
      : "Preenchimento salvo localmente neste navegador.";
  }
  document.documentElement.dataset.ready = "true";
  document.documentElement.style.visibility = "visible";
}
