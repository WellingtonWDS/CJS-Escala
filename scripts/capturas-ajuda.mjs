// Gera os prints da Central de Soluções (ajuda/img/...) com dados 100% fictícios.
// Uso: npm run build && node scripts/capturas-ajuda.mjs [modulo ...]
// Sem argumentos gera todos os módulos; com argumentos, só os indicados (ex.: empresas).
// O servidor é simulado no navegador (rotas /api/*): nenhuma conta ou dado real é usado.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createDevServer } from "./serve.js";
import { criarCenariosSegmentos } from "../database/demo/segmentos.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const pedidos = process.argv.slice(2);
const rodar = (modulo) => !pedidos.length || pedidos.includes(modulo);
let saida = "";
async function pasta(modulo) {
  saida = join(raiz, "ajuda/img", modulo);
  await mkdir(saida, { recursive: true });
}

const USUARIO = { id: "10000000-0000-4000-8000-000000000001", name: "Ana Exemplo", role: "manager", email: "ana@escritorio-exemplo.com.br" };
const ESCRITORIO = { id: "20000000-0000-4000-8000-000000000001", name: "Escritório Contábil Exemplo" };
const empresas = criarCenariosSegmentos().map((e) => ({ ...e, name: e.name.replace(" — DEMO FICTÍCIA", " Exemplo Ltda") }));
const atualizado = "2026-11-28T14:30:00-03:00";

// Módulo "Empresas e usuários": plano limitado, uma empresa arquivada, CNPJ travado,
// equipe fictícia e diagnósticos salvos.
const EMPRESAS_EXTRAS = { arquivada: 4, travada: 3, comResultado: 3 };
const PLANO = { name: "Escritório", limited: true, used: 4, capacity: 10, free: 6, renewsAt: "2027-01-01", canManage: true };
const EQUIPE = [
  ["Ana Exemplo", "ana", "manager", [], {}],
  ["Bruno Exemplo", "bruno", "operator", [0, 3], {}],
  ["Carla Exemplo", "carla", "operator", [1], { convite: true }],
  ["Diego Exemplo", "diego", "manager", [], {}],
  ["Elisa Exemplo", "elisa", "operator", [2], { inativo: true }],
].map(([name, login, role, idx, extra], i) => ({
  id: `10000000-0000-4000-8000-00000000000${i + 1}`, name, email: `${login}@escritorio-exemplo.com.br`, role,
  officeId: "20000000-0000-4000-8000-000000000001", active: !extra.inativo, membershipActive: !extra.inativo, accountActive: true,
  canEdit: true, canEditIdentity: true, revision: 1, companyIds: idx.map((n) => n), convite: !!extra.convite,
}));
const DIAGNOSTICOS = [
  { id: "60000000-0000-4000-8000-000000000001", unit: "Loja Centro", status: "concluido", revision: 3, updatedAt: "2026-11-20T10:00:00-03:00", updatedBy: "Ana Exemplo" },
  { id: "60000000-0000-4000-8000-000000000002", unit: "Unidade Bairro Novo", status: "rascunho", revision: 1, updatedAt: "2026-11-27T16:20:00-03:00", updatedBy: "Diego Exemplo" },
];

function rotas(context, { termosAceitos = true, extras = false } = {}) {
  return context.route("**/api/**", async (route) => {
    const req = route.request(), url = new URL(req.url()), body = req.postDataJSON?.() || {};
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(data) });
    switch (url.pathname) {
      case "/api/auth":
        if (url.searchParams.get("config") === "1") return json({ mode: "n8n" });
        if (req.method() === "POST") return json({ ok: true });
        return json({ expiresAt: Date.now() + 12 * 3600e3, serverNow: Date.now(), user: USUARIO, persistenceEnabled: true });
      case "/api/account":
        if (url.searchParams.has("termos")) return json({ version: url.searchParams.get("termos"), accepted: termosAceitos });
        if (req.method() === "POST") return json({ ok: true, version: body.version, acceptedAt: new Date().toISOString() });
        return json({ email: USUARIO.email, pendingEmail: null, emailChangeEnabled: true });
      case "/api/password":
        if (body.action === "check") return json({ valid: true, kind: url.searchParams.get("k") || "invite", officeName: ESCRITORIO.name });
        return json({ ok: true, message: "Se o e-mail estiver cadastrado e com acesso ativo, enviaremos em instantes um link para criar uma nova senha. O link vale por 30 minutos." });
      case "/api/companies": {
        // Empresa do relatório importado (Domínio/SCI): CNPJ ainda não cadastrado.
        if (req.method() === "POST" && body.cnpj && !body.action) return json({ status: "missing", canCreate: true, company: null });
        const offices = [{ ...ESCRITORIO, canCreate: true, ...(extras ? { plan: PLANO } : {}) }];
        const companies = empresas.map((e, i) => ({
          id: e.id, officeId: ESCRITORIO.id, name: e.name, cnpj: e.cnpj, drafts: e.drafts.length,
          ...(extras ? { archived: i === EMPRESAS_EXTRAS.arquivada, cnpjLocked: i !== EMPRESAS_EXTRAS.arquivada } : {}),
          latest: { employees: e.drafts[0].state.colaboradores.length, updatedAt: atualizado, updatedBy: USUARIO.name, hasResult: extras && i === EMPRESAS_EXTRAS.comResultado },
        }));
        return json({ offices, companies });
      }
      case "/api/persistence": {
        const empresa = empresas.find((e) => e.id === body.companyId);
        if (body.action === "listOffices") return json([ESCRITORIO]);
        if (body.action === "listCompanies") return json(empresas.map(({ id, name, cnpj }) => ({ id, name, cnpj })));
        if (body.action === "listDrafts")
          return json((empresa?.drafts || []).map((d, i) => ({ id: d.id, title: d.title, revision: 3 - i, updated_at: atualizado, companyId: empresa.id })));
        if (body.action === "getDraft") {
          const d = empresa?.drafts.find((x) => x.id === body.draftId);
          return json({ id: d.id, title: d.title, revision: 3, state: d.state, schema_version: 1, updated_at: atualizado });
        }
        if (body.action === "saveDraft") return json({ id: body.id || "50000000-0000-4000-8000-000000000099", revision: (body.revision || 0) + 1, title: body.title, updated_at: new Date().toISOString() });
        return json({});
      }
      case "/api/plans":
        return json({ plan: { name: "Escritório", limited: true, used: 4, capacity: 10, free: 6, renewsAt: "2027-01-01", ...(extras ? { canManage: true } : {}) } });
      case "/api/diagnostics": {
        const acao = url.searchParams.get("action") || body.action;
        if (!extras) return json([]);
        if (acao === "list") return json(DIAGNOSTICOS);
        if (acao === "save") {
          const rev = (body.revision || 0) + 1, agora = new Date().toISOString();
          return json({ id: body.id, revision: rev, latestRevision: rev, status: body.status, data: body.data, updatedBy: USUARIO.name, updatedAt: agora,
            history: [{ revision: rev, status: body.status, savedAt: agora, savedBy: USUARIO.name }] });
        }
        return json({});
      }
      case "/api/admin":
        return json({
          offices: [{ ...ESCRITORIO, active: true }],
          companies: empresas.map((e) => ({ id: e.id, officeId: ESCRITORIO.id, name: e.name, cnpj: e.cnpj })),
          users: EQUIPE.map(({ convite, ...u }) => ({ ...u, companyIds: u.companyIds.map((n) => empresas[n].id) })),
          pendingInvites: EQUIPE.filter((u) => u.convite).map((u) => ({ userId: u.id, expired: false })),
          platformAdmin: false, currentUserId: USUARIO.id, invitesEnabled: true,
        });
      case "/api/branding":
        return json({});
      default:
        return json({});
    }
  });
}

// Destaques: contorno laranja e número em cada elemento indicado.
async function marcar(page, itens) {
  await estabilizar(page);
  await page.evaluate((itens) => {
    document.getElementById("__marcas")?.remove();
    const camada = document.createElement("div");
    camada.id = "__marcas";
    // popover: entra na camada superior, acima de janelas modais abertas.
    camada.setAttribute("popover", "manual");
    camada.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;margin:0;padding:0;border:0;background:transparent;overflow:visible;pointer-events:none;z-index:2147483647";
    for (const { sel, n, pad = 5, lado = "esq", nth = 0 } of itens) {
      const el = document.querySelectorAll(sel)[nth];
      if (!el) throw Error("Elemento não encontrado para destaque: " + sel);
      const r = el.getBoundingClientRect();
      const caixa = document.createElement("div");
      caixa.style.cssText = `position:absolute;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border:3px solid #f97316;border-radius:10px;box-shadow:0 0 0 4px rgba(249,115,22,.22)`;
      camada.append(caixa);
      if (n == null) continue;
      const selo = document.createElement("div");
      const x = lado === "dir" ? r.right + pad - 14 : r.left - pad - 14;
      selo.textContent = n;
      selo.style.cssText = `position:absolute;left:${Math.max(2, Math.min(innerWidth - 30, x))}px;top:${Math.max(2, r.top - pad - 14)}px;width:28px;height:28px;border-radius:50%;background:#f97316;color:#fff;font:700 15px/28px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.35)`;
      camada.append(selo);
    }
    document.body.append(camada);
    camada.showPopover();
  }, itens);
}
const limpar = (page) => page.evaluate(() => document.getElementById("__marcas")?.remove());
async function estabilizar(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
  });
  await page.waitForTimeout(250);
}
async function foto(page, nome, opcoes = {}) {
  await estabilizar(page);
  await page.screenshot({ path: join(saida, nome + ".jpg"), type: "jpeg", quality: 82, ...opcoes });
  await limpar(page);
  console.log("print:", nome);
}

const servidor = createDevServer({ root: join(raiz, "dist"), auth: false });
await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${servidor.address().port}`;
const browser = await chromium.launch({ args: ["--lang=pt-BR"], env: { ...process.env, LANG: "pt_BR.UTF-8", LANGUAGE: "pt_BR" }, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
const novoContexto = async (opcoes = {}, rotasOpcoes) => {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, timezoneId: "America/Sao_Paulo", locale: "pt-BR", ...opcoes });
  await ctx.route("https://**/*", (r) => r.abort());
  // Sem enfeites sazonais nos prints (valem o ano todo).
  await ctx.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = "[data-seasonal-ornament]{display:none!important}";
    document.head.append(st);
  }));
  await rotas(ctx, rotasOpcoes);
  return ctx;
};
const pronto = (page) => page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 30000 });
async function abrirEmpresa(page, indice = 3, draft = 0) {
  await page.locator("[data-company-card]").nth(indice).click();
  await page.locator(`[data-open-draft]`).nth(draft).click();
  await page.waitForFunction(() => !document.querySelector("[aria-busy=true]") && location.hash.startsWith("#sec-"), null, { timeout: 30000 });
  await page.waitForTimeout(600);
}

try {
 if (rodar("primeiros-passos")) {
  await pasta("primeiros-passos");
  // ── Acesso ────────────────────────────────────────────────────────────────
  {
    const ctx = await novoContexto();
    const page = await ctx.newPage();
    await page.goto(base + "/login.html");
    await page.locator("#login-email:not([hidden])").waitFor();
    await page.fill("#email", USUARIO.email);
    await page.fill("#password", "senha-exemplo-1");
    await marcar(page, [
      { sel: "#login-email", n: 1 },
      { sel: "#password", n: 2 },
      { sel: "#login-form button[type=submit]", n: 3 },
      { sel: "#login-forgot", n: 4 },
      { sel: "[data-login-sobre]", n: 5 },
      { sel: ".login-card .app-footer", n: 6 },
    ]);
    await foto(page, "login");
    await page.locator("#login-forgot").click();
    await page.fill("#forgot-email", USUARIO.email);
    await page.locator("#forgot-form button[type=submit]").click();
    await page.locator("#forgot-message[data-tipo=ok]").waitFor();
    await marcar(page, [{ sel: "#forgot-email", n: 1 }, { sel: "#forgot-message", n: 2 }, { sel: "#forgot-back", n: 3 }]);
    await foto(page, "esqueci-senha");
    await page.goto(base + "/login.html?expired=1");
    await page.locator("#login-email:not([hidden])").waitFor();
    await marcar(page, [{ sel: "#login-message", n: null, pad: 6 }]);
    await foto(page, "sessao-expirada", {});
    await page.goto(base + "/redefinir-senha.html#token=" + "a".repeat(64));
    await page.locator("#reset-form:not([hidden])").waitFor();
    await page.fill("#nova-senha", "novaSenha1");
    await page.locator("#nova-senha").dispatchEvent("input");
    await marcar(page, [{ sel: "#reset-status", n: 1 }, { sel: "#nova-senha", n: 2 }, { sel: "#senha-regras", n: 3 }, { sel: "#confirmar-senha", n: 4 }, { sel: "#reset-form button[type=submit]", n: 5 }]);
    await foto(page, "convite-criar-senha");
    await ctx.close();
  }

  // ── Termos: aceite no primeiro acesso ─────────────────────────────────────
  {
    const ctx = await novoContexto({}, { termosAceitos: false });
    const page = await ctx.newPage();
    await page.goto(base + "/");
    const modal = page.locator("dialog[data-termos-aceite][open]");
    await modal.waitFor();
    await marcar(page, [
      { sel: "dialog[data-termos-aceite] ul", n: 1 },
      { sel: "[data-termos-completos]", n: 2 },
      { sel: "[data-termos-li]", n: 3, pad: 8 },
      { sel: "[data-termos-aceitar]", n: 4, lado: "dir" },
      { sel: "dialog[data-termos-aceite] [data-termos-sair]", n: 5 },
    ]);
    await foto(page, "aceite-termos");
    await page.goto(base + "/termos");
    await marcar(page, [{ sel: "[data-termos-versao]", n: 1 }, { sel: ".termos-indice", n: 2 }, { sel: ".topo-acoes .botao", n: 3 }]);
    await foto(page, "termos-pagina");
    await ctx.close();
  }

  // ── Sistema: empresas, menu, etapas, salvamento, tutorial ─────────────────
  {
    const ctx = await novoContexto();
    const page = await ctx.newPage();
    await page.goto(base + "/");
    await pronto(page);
    await page.locator("[data-company-card]").first().waitFor();
    await marcar(page, [
      { sel: "#sidebar-toggle", n: 1 },
      { sel: "#sidebar-user", n: 2 },
      { sel: '#app-sidebar nav [data-app-view="home"]', n: 3 },
      { sel: '#app-sidebar nav [data-app-view="schedule"]', n: 4 },
      { sel: '#app-sidebar nav [data-app-view="users"]', n: 5 },
      { sel: "[data-sidebar-ajuda]", n: 6 },
      { sel: "#btn-theme", n: 7 },
      { sel: "#btn-sair", n: 8 },
    ]);
    await foto(page, "menu-lateral", { clip: { x: 0, y: 0, width: 290, height: 900 } });
    await marcar(page, [{ sel: "[data-home-search]", n: 1 }, { sel: "[data-home-new]", n: 2 }, { sel: "[data-company-card]", n: 3, nth: 3 }]);
    await foto(page, "empresas");

    await page.locator("[data-company-card]").nth(3).click();
    await page.locator("[data-open-draft]").first().waitFor();
    await marcar(page, [{ sel: "[data-home-drafts]", n: 1 }, { sel: "[data-open-draft]", n: 2, lado: "dir" }]);
    await foto(page, "empresa-preenchimentos");
    await page.locator("[data-open-draft]").first().click();
    await page.waitForFunction(() => location.hash.startsWith("#sec-") && !document.querySelector("[aria-busy=true]"), null, { timeout: 30000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => scrollTo(0, 0));

    await marcar(page, [
      { sel: "#header-empresa", n: 1 },
      { sel: "#etapas-nav ol, #etapas-nav", n: 2 },
      { sel: "#sec-config", n: 3, pad: 2 },
    ]);
    await foto(page, "visao-geral");
    await marcar(page, [{ sel: "#etapas-nav", n: null }]);
    await foto(page, "etapas", { clip: { x: 224, y: 0, width: 1216, height: 290 } });

    // Botões de voltar/avançar no fim da etapa.
    await page.locator('[data-etapa-link="sec-jornada"]').click();
    await page.waitForTimeout(500);
    await page.locator("#etapa-proxima").scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, 160));
    await marcar(page, [{ sel: "#etapa-anterior", n: 1 }, { sel: "#etapa-proxima", n: 2, lado: "dir" }]);
    await foto(page, "voltar-avancar");

    // Painel de salvamento.
    await page.locator('[data-etapa-link="sec-config"]').click();
    await page.waitForTimeout(400);
    await page.evaluate(() => scrollTo(0, 0));
    await marcar(page, [{ sel: "#btn-workspace-fab", n: 1, lado: "dir" }]);
    await foto(page, "botao-salvar");
    await page.locator("#btn-workspace-fab").click();
    await page.waitForTimeout(500);
    await marcar(page, [
      { sel: "#current-workspace [data-current-company]", n: 1 },
      { sel: "#current-workspace [data-current-open]", n: 2 },
      { sel: "#current-workspace [data-remote-title]", n: 3 },
      { sel: "#current-workspace [data-remote-save]", n: 4 },
      { sel: "#current-workspace [data-remote-new]", n: 5 },
      { sel: "#current-workspace .workspace-minimize", n: 6, lado: "dir" },
    ]);
    await foto(page, "painel-salvar");
    await page.locator("#current-workspace .workspace-minimize").click();
    await page.locator("#btn-remote-workspace").click();
    await page.locator("#remote-workspace[open]").waitFor();
    await page.waitForTimeout(600);
    await marcar(page, [
      { sel: "#remote-workspace [data-company-trigger]", n: 1 },
      { sel: "#remote-workspace [data-remote-draft]", n: 2 },
      { sel: "#remote-workspace .workspace-recovery", n: 3 },
      { sel: "#remote-workspace [data-remote-open]", n: 4, lado: "dir" },
    ]);
    await foto(page, "abrir-preenchimento");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    // Tutorial guiado.
    await marcar(page, [{ sel: "#btn-tutorial", n: null, pad: 6 }]);
    await foto(page, "tutorial-botao", { clip: { x: 224, y: 0, width: 1216, height: 200 } });
    await page.locator("#btn-tutorial").click();
    await page.locator(".tutorial-card").waitFor();
    await page.waitForTimeout(600);
    await marcar(page, [
      { sel: "#tutorial-contador", n: 1 },
      { sel: "[data-tutorial-drag]", n: 2, pad: 2 },
      { sel: "#tutorial-fechar", n: 3, lado: "dir" },
      { sel: "#tutorial-texto", n: 4 },
      { sel: "#tutorial-anterior", n: 5 },
      { sel: "#tutorial-proximo", n: 6, lado: "dir" },
      { sel: ".tutorial-highlight", n: 7, pad: 0 },
    ]);
    await foto(page, "tutorial-cartao");
    for (let i = 0; i < 11; i++) await page.locator("#tutorial-proximo").click();
    await page.waitForTimeout(700);
    await foto(page, "tutorial-ultima-etapa");
    await page.keyboard.press("Escape");

    // Minha conta.
    await page.locator("#sidebar-user .sidebar-conta").click();
    await page.locator("dialog[open]").waitFor();
    await page.waitForTimeout(500);
    await marcar(page, [
      { sel: "dialog[open] [data-nome-form]", n: 1 },
      { sel: "dialog[open] [data-email-form]", n: 2 },
      { sel: "dialog[open] [data-senha-form]", n: 3 },
    ]);
    await foto(page, "minha-conta");
    await page.keyboard.press("Escape");

    // Menu recolhido e tema escuro.
    await page.locator("#sidebar-toggle").click();
    await page.waitForTimeout(400);
    await marcar(page, [{ sel: "#app-sidebar", n: null, pad: 0 }]);
    await foto(page, "menu-recolhido");
    await page.locator("#sidebar-toggle").click();
    await page.locator("#btn-theme").click();
    await page.waitForTimeout(400);
    await foto(page, "tema-escuro");
    await page.locator("#btn-theme").click();
    await ctx.close();
  }

  // ── Celular ───────────────────────────────────────────────────────────────
  {
    const ctx = await novoContexto({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(base + "/");
    await pronto(page);
    await page.locator("[data-company-card]").first().waitFor();
    await foto(page, "celular");
    await ctx.close();
  }
 }

 if (rodar("empresas")) await capturasEmpresas();
 if (rodar("periodo")) await capturasPeriodo();
 if (rodar("colaboradores")) await capturasColaboradores();
 if (rodar("instrumentos")) await capturasInstrumentos();
 if (rodar("jornada")) await capturasJornada();
 if (rodar("folgas")) await capturasFolgas();
 if (rodar("cobertura")) await capturasCobertura();
 if (rodar("legislacao")) await capturasLegislacao();
 if (rodar("proposta")) await capturasProposta();
 if (rodar("resultado")) await capturasResultado();
 if (rodar("documentos")) await capturasDocumentos();
 if (rodar("duvidas")) await capturasDuvidas();
} finally {
  await browser.close();
  servidor.close();
}

// CNPJ fictício com dígitos verificadores válidos.
function cnpjFicticio(base12) {
  const dv = (nums, pesos) => { const r = nums.reduce((s, n, i) => s + n * pesos[i], 0) % 11; return r < 2 ? 0 : 11 - r; };
  const n = [...base12].map(Number);
  const d1 = dv(n, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const d2 = dv([...n, d1], [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]);
  const c = base12 + d1 + d2;
  return `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`;
}

// ── Módulo "Empresas e usuários" ───────────────────────────────────────────
async function capturasEmpresas() {
  await pasta("empresas");
  const ctx = await novoContexto({}, { extras: true });
  const page = await ctx.newPage();
  const fechar = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(400); };
  const cancelarDialogo = async () => {
    await page.locator("dialog[open] [data-dialog-cancel]").last().click();
    await page.waitForTimeout(400);
  };
  const paraEmpresas = async () => {
    await page.locator('#app-sidebar nav [data-app-view="home"]').click();
    await page.locator("[data-company-card]").first().waitFor();
    await page.waitForTimeout(400);
  };
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();

  // Lista de empresas.
  await marcar(page, [
    { sel: "[data-home-plans]", n: 1 },
    { sel: "[data-home-brand]", n: 2 },
    { sel: "[data-home-new]", n: 3, lado: "dir" },
    { sel: "[data-home-search]", n: 4 },
    { sel: ".home-visao", n: 5, lado: "dir" },
    { sel: "[data-company-card]", n: 6, nth: 3 },
    { sel: "[data-company-card]", n: 7, nth: 4 },
  ]);
  await foto(page, "lista");

  // Nova empresa.
  await page.locator("[data-home-new]").click();
  await page.fill("#company-create [name=name]", "Mercearia Exemplo Ltda");
  await page.fill("#company-create [name=cnpj]", cnpjFicticio("123456780001"));
  await marcar(page, [
    { sel: "#company-create [name=officeId]", n: 1 },
    { sel: "#company-create [name=name]", n: 2 },
    { sel: "#company-create [name=cnpj]", n: 3 },
    { sel: "[data-home-create-plan]", n: 4 },
    { sel: "#company-create button[type=submit]", n: 5 },
  ]);
  await foto(page, "nova-empresa", { clip: { x: 224, y: 0, width: 1216, height: 560 } });
  await page.locator("[data-home-create-cancel]").click();

  // Visualização em lista.
  await page.locator('[data-home-view="lista"]').click();
  await page.waitForTimeout(300);
  await marcar(page, [{ sel: '[data-home-view="lista"]', n: null }]);
  await foto(page, "visao-lista");
  await page.locator('[data-home-view="cartoes"]').click();

  // Detalhe da empresa.
  await page.locator("[data-company-card]").nth(3).click();
  await page.locator("[data-open-draft]").first().waitFor();
  await page.locator("[data-home-diagnostics] [data-open-diagnostic]").first().waitFor();
  await marcar(page, [
    { sel: "[data-home-back]", n: 1 },
    { sel: ".home-detalhe-topo", n: 2 },
    { sel: "[data-home-drafts]", n: 3 },
    { sel: "[data-home-new-draft]", n: 4, lado: "dir" },
    { sel: "[data-company-view]", n: 5 },
    { sel: "[data-company-edit-open]", n: 6, lado: "dir" },
    { sel: "[data-detail-manage]", n: 7 },
    { sel: "[data-detail-diagnostics]", n: 8 },
  ]);
  await foto(page, "empresa-detalhe");

  // Editar dados.
  await page.locator("[data-company-edit-open]").click();
  await marcar(page, [
    { sel: "#company-edit [name=name]", n: 1 },
    { sel: "#company-edit [name=cnpj]", n: 2 },
    { sel: "[data-cnpj-note]", n: 3 },
    { sel: "#company-edit button[type=submit]", n: 4 },
  ]);
  await foto(page, "editar-empresa", { clip: { x: 224, y: 0, width: 1216, height: 640 } });
  await page.locator("[data-company-edit-cancel]").click();

  // Arquivar: confirmação.
  await page.locator("[data-home-archive]").click();
  await page.locator("dialog[open]").waitFor();
  await page.waitForTimeout(400);
  await foto(page, "arquivar");
  await cancelarDialogo();

  // Empresa arquivada.
  await page.locator("[data-home-back]").click();
  await page.locator("[data-company-card]").nth(4).click();
  await page.locator("[data-open-draft]").first().waitFor();
  await marcar(page, [
    { sel: "[data-detail-badges]", n: 1, lado: "dir" },
    { sel: "[data-open-draft]", n: 2, lado: "dir" },
    { sel: "[data-detail-manage]", n: 3 },
  ]);
  await foto(page, "empresa-arquivada");
  await page.locator("[data-home-back]").click();

  // Marca do escritório.
  await page.locator("[data-home-brand]").click();
  await page.locator("dialog.marca-dialog[open]").waitFor();
  await page.waitForTimeout(500);
  await foto(page, "marca-escritorio");
  await page.locator(".marca-fechar").click();
  await page.waitForTimeout(400);

  // Abrir um preenchimento e o painel de salvamento.
  await page.locator("[data-company-card]").nth(3).click();
  await page.locator("[data-open-draft]").first().click();
  await page.waitForFunction(() => location.hash.startsWith("#sec-") && !document.querySelector("[aria-busy=true]"), null, { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator("#btn-workspace-fab").click();
  await page.waitForTimeout(500);
  await marcar(page, [
    { sel: "#current-workspace [data-current-company]", n: 1 },
    { sel: "#current-workspace [data-current-open]", n: 2 },
    { sel: "#current-workspace [data-remote-title]", n: 3 },
    { sel: "#current-workspace [data-remote-save]", n: 4 },
    { sel: "#current-workspace [data-remote-new]", n: 5 },
  ]);
  await foto(page, "painel-salvar");
  await page.locator("#current-workspace [data-remote-new]").click();
  await page.locator("dialog[open] input").waitFor();
  await page.waitForTimeout(400);
  await foto(page, "salvar-copia");
  await cancelarDialogo();
  await page.locator("#current-workspace .workspace-minimize").click();

  // Trocar de empresa pelo cabeçalho.
  await page.locator("#btn-remote-workspace").click();
  await page.locator("#remote-workspace[open]").waitFor();
  await page.waitForTimeout(600);
  await page.locator("#remote-workspace [data-company-trigger]").click();
  await page.waitForTimeout(400);
  await marcar(page, [
    { sel: "#remote-workspace [data-remote-company-search]", n: 1 },
    { sel: "#workspace-company-options", n: 2 },
  ]);
  await foto(page, "trocar-empresa");
  await fechar();
  // Excluir preenchimento: confirmação.
  if (!(await page.locator("#remote-workspace[open]").count())) {
    await page.locator("#btn-remote-workspace").click();
    await page.locator("#remote-workspace[open]").waitFor();
    await page.waitForTimeout(600);
  }
  await marcar(page, [
    { sel: "#remote-workspace [data-remote-draft]", n: 1 },
    { sel: "#remote-workspace [data-remote-delete]", n: 2 },
  ]);
  await foto(page, "escolher-preenchimento");
  await page.locator("#remote-workspace [data-remote-delete]").click();
  await page.waitForTimeout(500);
  await foto(page, "excluir-preenchimento");
  await cancelarDialogo();
  await fechar();

  // Lista de preenchimentos com o aberto agora.
  await paraEmpresas();
  await page.locator("[data-company-card]").nth(3).click();
  await page.locator("[data-open-draft]").first().waitFor();
  await marcar(page, [
    { sel: "[data-home-drafts] li", n: 1 },
    { sel: "[data-open-draft]", n: 2, lado: "dir" },
    { sel: "[data-home-drafts] li", n: 3, nth: 1 },
    { sel: "[data-home-new-draft]", n: 4, lado: "dir" },
  ]);
  await foto(page, "preenchimentos", { clip: { x: 224, y: 0, width: 1216, height: 560 } });

  // Diagnóstico.
  await marcar(page, [
    { sel: "[data-home-diagnostics] li", n: 1 },
    { sel: "[data-open-diagnostic]", n: 2, lado: "dir" },
    { sel: "[data-diag-new-open]", n: 3, lado: "dir" },
  ]);
  await page.locator("[data-detail-diagnostics]").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 120));
  await marcar(page, [
    { sel: "[data-home-diagnostics] li", n: 1 },
    { sel: "[data-open-diagnostic]", n: 2, lado: "dir" },
    { sel: "[data-diag-new-open]", n: 3, lado: "dir" },
  ]);
  await foto(page, "diagnostico-cartao");
  await page.locator("[data-diag-new-open]").click();
  await page.locator("[data-diag-editor]:not([hidden])").waitFor();
  await page.waitForTimeout(500);
  await page.locator('[data-question="q01"] label', { hasText: "Adequar a jornada" }).click();
  await page.locator('[data-question="q01"] label', { hasText: "Organizar folgas" }).click();
  await page.fill("#diag-q02", "Loja Centro");
  await page.locator("#diag-q02").dispatchEvent("input");
  await page.locator('[data-question="q03"] [data-tipo="pendente"]').click();
  await page.locator('[data-question="q03"] summary').click();
  await page.fill("#diag-q03-note", "Confirmar a data com o sócio-gerente.");
  await page.locator("#diag-q03-note").dispatchEvent("input");
  await page.evaluate(() => scrollTo(0, 0));
  await marcar(page, [
    { sel: "[data-diag-backto]", n: 1 },
    { sel: ".diag-topo-acoes", n: 2, lado: "dir" },
    { sel: ".diag-etapas", n: 3 },
    { sel: ".diag-progresso", n: 4 },
    { sel: '[data-question="q01"] .diag-essencial', n: 5, lado: "dir" },
    { sel: '[data-question="q01"] [data-answer-state]', n: 6, lado: "dir" },
    { sel: '[data-question="q01"] .diag-certeza', n: 7 },
    { sel: '[data-question="q01"] .diag-obs summary', n: 8, lado: "dir" },
  ]);
  await foto(page, "diagnostico-editor");
  await page.locator(".diag-salvar").scrollIntoViewIfNeeded();
  await marcar(page, [
    { sel: '[data-question="q03"] .diag-certeza', n: 1 },
    { sel: '[data-question="q03"] .diag-obs', n: 2 },
    { sel: ".diag-salvar", n: 3 },
  ]);
  await foto(page, "diagnostico-pendente");
  await page.locator("[data-diag-summary]").click();
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, 0));
  await marcar(page, [
    { sel: "[data-diag-summary]", n: 1 },
    { sel: ".diag-alerta", n: 2 },
  ]);
  await foto(page, "diagnostico-conferencia");
  await page.locator("[data-diag-save]").click();
  await page.waitForFunction(() => /revisão 1/.test(document.querySelector("[data-diag-status]")?.textContent || ""));
  await page.evaluate(() => scrollTo(0, 0));
  await marcar(page, [
    { sel: "[data-diag-meta]", n: 1 },
    { sel: ".diag-versoes", n: 2, lado: "dir" },
    { sel: "[data-diag-status]", n: 3 },
  ]);
  await foto(page, "diagnostico-salvo", { clip: { x: 224, y: 0, width: 1216, height: 420 } });
  await page.locator("[data-diag-backto]").click();
  await page.waitForTimeout(600);

  // Usuários.
  await page.locator('#app-sidebar nav [data-app-view="users"]').click();
  await page.locator(".user-row").first().waitFor();
  await page.waitForTimeout(400);
  await marcar(page, [
    { sel: "[data-user-new]", n: 1, lado: "dir" },
    { sel: "[data-users-search]", n: 2 },
    { sel: "[data-users-refresh]", n: 3, lado: "dir" },
    { sel: ".user-row .user-invite-badge", n: 4 },
    { sel: ".user-row .user-toggle", n: 5, nth: 1 },
    { sel: "[data-user-edit]", n: 6, nth: 1, lado: "dir" },
    { sel: ".user-row", n: 7, nth: 4 },
  ]);
  await foto(page, "usuarios");
  await page.setViewportSize({ width: 1440, height: 1320 });
  await page.locator("[data-user-new]").click();
  await page.locator("#manage-create:not([hidden])").waitFor();
  await page.fill("#manage-create [name=name]", "Fernanda Exemplo");
  await page.fill("#manage-create [name=email]", "fernanda@escritorio-exemplo.com.br");
  const empresasNovo = page.locator("[data-create-companies] input");
  await empresasNovo.nth(1).check();
  await empresasNovo.nth(3).check();
  await page.waitForTimeout(300);
  await marcar(page, [
    { sel: "#manage-create [name=name]", n: 1 },
    { sel: "#manage-create [name=email]", n: 2 },
    { sel: "[data-invite-help]", n: 3 },
    { sel: "#manage-create [name=role]", n: 4 },
    { sel: "[data-create-role-help]", n: 5 },
    { sel: "[data-create-companies-box]", n: 6 },
    { sel: "#manage-create button[type=submit]", n: 7 },
  ]);
  await foto(page, "usuario-novo");
  await page.locator("#manage-create [data-user-cancel]").click();
  await page.waitForTimeout(300);
  await page.locator("[data-user-edit]").nth(1).click();
  await page.locator("#manage-edit:not([hidden])").waitFor();
  await page.waitForTimeout(400);
  await marcar(page, [
    { sel: "#manage-edit [name=name]", n: 1 },
    { sel: "#manage-edit [name=email]", n: 2 },
    { sel: "#manage-edit [name=role]", n: 3 },
    { sel: "#manage-edit [name=active]", n: 4, pad: 8 },
    { sel: "#manage-edit fieldset", n: 5 },
    { sel: "#manage-edit button[type=submit]", n: 6 },
  ]);
  await foto(page, "usuario-editar");
  await page.evaluate(() => document.querySelector("[data-access-box]").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  await marcar(page, [{ sel: "[data-access-box]", n: null }]);
  await foto(page, "usuario-acesso");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#manage-edit [data-user-cancel]").last().click();
  await page.waitForTimeout(300);
  await page.locator(".user-row .user-toggle input").nth(1).click();
  await page.locator("dialog[open]", { hasText: "Inativar" }).waitFor();
  await page.waitForTimeout(400);
  await foto(page, "usuario-inativar");
  await cancelarDialogo();
  await ctx.close();
}

// ── Módulo "Período e modelo de escala" ────────────────────────────────────
async function capturasPeriodo() {
  await pasta("periodo");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  await page.evaluate(() => scrollTo(0, 0));
  const secao = async (id) => {
    await page.locator(`[data-etapa-link="${id}"]`).click();
    await page.waitForTimeout(500);
  };
  const recorte = async (sel, extra = 24) => {
    const r = await page.locator(sel).boundingBox();
    return { x: 224, y: Math.max(0, r.y - extra), width: 1216, height: Math.min(900 - Math.max(0, r.y - extra), r.height + extra * 2) };
  };

  // Escala mensal dinâmica.
  await marcar(page, [
    { sel: "#cfg-modelo", n: 1 },
    { sel: "#cfg-modelo-descricao", n: 2 },
    { sel: "#cfg-mes", n: 3 },
    { sel: "#cfg-ano", n: 4 },
    { sel: "#cfg-diaInicio", n: 5, lado: "dir" },
  ]);
  await foto(page, "configuracao-dinamica", { clip: { x: 224, y: 160, width: 1216, height: 560 } });

  // Dia de início e prévia da escala atual.
  await page.selectOption("#cfg-diaInicio", "16");
  await page.waitForTimeout(300);
  await secao("sec-gerar");
  await page.locator("#escala-atual-previa > summary").click();
  await page.locator("#btn-gerar").click();
  await page.locator("#resultado-gerar table, #resultado-gerar [data-semana], #resultado-gerar .semana").first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  await page.locator("#resultado-gerar").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 200));
  // Marca as datas da primeira semana pelo número do dia.
  await page.evaluate(() => {
    const linha = document.querySelector("#resultado-gerar tbody tr");
    for (const div of linha.querySelectorAll("td > div")) {
      const n = div.firstChild?.textContent?.trim();
      if (/^\d{2}$/.test(n || "")) div.dataset.ajudaDia = String(Number(n));
    }
  });
  await marcar(page, [
    { sel: '[data-ajuda-dia="12"]', n: 1, pad: 3 },
    { sel: '[data-ajuda-dia="13"]', n: null, pad: 3 },
    { sel: '[data-ajuda-dia="14"]', n: null, pad: 3 },
    { sel: '[data-ajuda-dia="15"]', n: null, pad: 3 },
    { sel: '[data-ajuda-dia="16"]', n: 2, pad: 3 },
  ]);
  await foto(page, "dia-inicio");
  await secao("sec-config");
  await page.selectOption("#cfg-diaInicio", "1");

  // Mês da proposta 5×2.
  await secao("sec-gerar");
  await page.locator("#conversao-periodo").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, -120));
  await marcar(page, [
    { sel: "#conversao-periodo", n: 1 },
    { sel: "#conversao-fase", n: 2 },
    { sel: "#conversao-regra42", n: 3 },
  ]);
  await foto(page, "proposta-mes");

  // Padrão fixo.
  await secao("sec-config");
  await page.evaluate(() => scrollTo(0, 0));
  await page.selectOption("#cfg-modelo", "fixa");
  await page.fill("#cfg-referencia-fixa", "2026-12-16");
  await page.locator("#cfg-referencia-fixa").dispatchEvent("change");
  await page.locator("#cfg-referencia-fixa").blur();
  await page.waitForTimeout(500);
  await marcar(page, [
    { sel: "#etapas-nav", n: 1 },
    { sel: "#cfg-modelo", n: 2 },
    { sel: "#cfg-modelo-descricao", n: 3 },
    { sel: "#cfg-referencia-fixa", n: 4 },
    { sel: "#config-referencia-fixa p", n: 5 },
  ]);
  await foto(page, "configuracao-fixa");
  await secao("sec-tipo");
  await page.locator("#regime-alerta").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 150));
  await marcar(page, [{ sel: "#regime-alerta", n: null }]);
  await foto(page, "referencia-alerta");
  await secao("sec-gerar");
  await page.locator("#conversao-fase").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, -160));
  await marcar(page, [
    { sel: "#sec-gerar > p", n: 1 },
    { sel: "#conversao-fase", n: 2 },
  ]);
  await foto(page, "proposta-fixa");
  await ctx.close();
}

// ── Módulo "Colaboradores" ─────────────────────────────────────────────────
async function capturasColaboradores() {
  await pasta("colaboradores");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const cartao = (i) => `#colab-list > div:nth-child(${i})`;

  // Formas de cadastro.
  await topo("#config-colaboradores");
  await marcar(page, [
    { sel: "#importacao-colaboradores > summary", n: 1 },
    { sel: "#cadastro-manual-colaboradores > summary", n: 2 },
    { sel: "#importacao-dominio > summary", n: 3 },
    { sel: "#importacao-sci > summary", n: 4 },
    { sel: "#colaboradores-cadastrados-titulo", n: 5 },
  ]);
  await foto(page, "formas-cadastro");

  // Cadastro manual.
  await page.locator("#cadastro-manual-colaboradores > summary").click();
  await page.fill("#colab-nome", "Paula Exemplo");
  await page.selectOption("#colab-sexo", "feminino");
  await page.fill("#colab-cargo", "Atendente");
  await page.fill("#colab-horas", "36");
  await topo("#cadastro-manual-colaboradores");
  await marcar(page, [
    { sel: "#colab-nome", n: 1 },
    { sel: "#colab-sexo", n: 2, lado: "dir" },
    { sel: "#colab-cargo", n: 3 },
    { sel: "#colab-horas", n: 4, lado: "dir" },
    { sel: "#btn-add-colab", n: 5 },
  ]);
  await foto(page, "cadastro-manual");
  await page.locator("#btn-add-colab").click();
  await page.waitForTimeout(600);
  await page.locator("#cadastro-manual-colaboradores > summary").click();

  // Lista de colaboradores e o cartão de uma pessoa.
  const total = await page.locator("#colab-list > div").count();
  const ultimo = cartao(total);
  await topo("#colaboradores-cadastrados");
  await marcar(page, [
    { sel: "#btn-sugerir-sexos", n: 1 },
    { sel: cartao(1), n: 2 },
  ]);
  await foto(page, "lista");
  await topo(ultimo, 120);
  await marcar(page, [
    { sel: `${ultimo} [data-field=nome]`, n: 1 },
    { sel: `${ultimo} [data-field=sexo]`, n: 2 },
    { sel: `${ultimo} [data-field=cargo]`, n: 3 },
    { sel: `${ultimo} [data-field=horasSemana]`, n: 4 },
    { sel: `${ultimo} [data-remove]`, n: 5, lado: "dir" },
    { sel: `${ultimo} [data-horario-individual]`, n: 6 },
    { sel: `${ultimo} [data-habilitacoes] > summary`, n: 7 },
    { sel: `${ultimo} [data-restricoes] > summary`, n: 8 },
  ]);
  await foto(page, "cartao");

  // Horário individual.
  await page.locator(`${ultimo} [data-horario-individual]`).click();
  await page.waitForTimeout(500);
  // 36h em seis dias de 6h: 08:00–15:00 com uma hora de intervalo.
  for (let d = 1; d <= 6; d++)
    for (const [campo, valor] of [["entrada", "08:00"], ["intInicio", "11:00"], ["intFim", "12:00"], ["saida", "15:00"]]) {
      const alvo = page.locator(`${ultimo} [data-dominio=horario][data-dia="${d}"][data-horario="${campo}"]`);
      await alvo.fill(valor);
      await alvo.dispatchEvent("change");
    }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(400);
  await topo(`${ultimo} [data-perfil-dominio]`, 80);
  await marcar(page, [
    { sel: `${ultimo} [data-dominio=ativo]`, n: 1, pad: 6 },
    { sel: `${ultimo} [data-dominio=cargaConfirmada]`, n: 2, pad: 6 },
    { sel: `${ultimo} [data-dominio=tipo]`, n: 3 },
    { sel: `${ultimo} [data-dominio=admissaoIso]`, n: 4 },
    { sel: `${ultimo} [data-copiar-horarios]`, n: 5 },
    { sel: `${ultimo} [data-perfil-dominio] table`, n: 6 },
  ]);
  await foto(page, "horario-individual");

  // Funções habilitadas.
  await page.locator(`${ultimo} [data-habilitacoes] > summary`).click();
  await page.locator(`${ultimo} [data-habilitacao]`).first().check();
  await page.waitForTimeout(400);
  await topo(`${ultimo} [data-habilitacoes]`, 160);
  await page.locator(`${ultimo} [data-habilitacoes]`).evaluate((d) => (d.open = true));
  await marcar(page, [
    { sel: `${ultimo} [data-habilitacoes] > summary`, n: 1 },
    { sel: `${ultimo} [data-habilitacoes] .restricao-dias`, n: 2 },
  ]);
  await foto(page, "funcoes-habilitadas");

  // Restrições individuais.
  await page.locator(`${ultimo} [data-restricoes] > summary`).click();
  const rest = `${ultimo} [data-restricoes]`;
  await page.selectOption(`${rest} [data-restricao-form=periodo] [name=tipo]`, "ferias");
  await page.fill(`${rest} [data-restricao-form=periodo] [name=inicio]`, "2026-10-19");
  await page.fill(`${rest} [data-restricao-form=periodo] [name=fim]`, "2026-10-28");
  await page.locator(`${rest} [data-restricao-form=periodo] button[type=submit]`).click();
  await page.waitForTimeout(400);
  await page.locator(`${rest} [data-restricao-dias=folgasObrigatorias][value="3"]`).check();
  await page.waitForTimeout(400);
  await page.selectOption(`${rest} [data-restricao-form=horario] [name=dia]`, "6");
  await page.fill(`${rest} [data-restricao-form=horario] [name=entrada]`, "08:00");
  await page.fill(`${rest} [data-restricao-form=horario] [name=saida]`, "14:00");
  await page.locator(`${rest} [data-restricao-form=horario] button[type=submit]`).click();
  await page.waitForTimeout(500);
  await page.locator(rest).evaluate((d) => (d.open = true));
  await page.setViewportSize({ width: 1440, height: 1250 });
  await topo(rest, 60);
  await marcar(page, [
    { sel: `${rest} > summary`, n: 1 },
    { sel: `${rest} [data-restricao-form=periodo]`, n: 2 },
    { sel: `${rest} [data-restricoes-periodos]`, n: 3 },
    { sel: `${rest} [data-restricao-dias=diasIndisponiveis]`, n: 4, pad: 4 },
    { sel: `${rest} [data-restricao-dias=folgasObrigatorias][value="3"]`, n: 5, pad: 4 },
    { sel: `${rest} [data-restricoes-horarios]`, n: 6 },
    { sel: `${rest} [data-restricoes-replicar]`, n: 7 },
  ]);
  await foto(page, "restricoes");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(`${rest} [data-restricoes-replicar]`).click();
  await page.locator("dialog[data-replicar-restricoes]").waitFor();
  await page.locator("dialog[data-replicar-restricoes] [data-replicar-pessoa]").nth(1).check();
  await page.waitForTimeout(400);
  await foto(page, "replicar-restricoes");
  await page.locator("[data-replicar-cancelar]").click();
  await page.waitForTimeout(400);

  // Planilha CSV.
  await page.locator("#importacao-colaboradores > summary").click();
  const csv = "Nome;Sexo;Cargo / função;Horas semanais\nMarcos Exemplo;M;Padeiro;44\nRita Exemplo;F;Atendente;42,5\nSandra Exemplo;Feminino;Confeiteira;40\nTiago Exemplo;Masculino;Caixa;36\nVera Exemplo;F;Atendente;30\n";
  await page.setInputFiles("#importacao-arquivo", { name: "colaboradores.csv", mimeType: "text/csv", buffer: Buffer.from("\uFEFF" + csv) });
  await page.locator("#importacao-previa:not([hidden])").waitFor();
  await topo("#importacao-colaboradores", 70);
  await marcar(page, [
    { sel: "#btn-modelo-colaboradores", n: 1 },
    { sel: "#importacao-arquivo", n: 2 },
    { sel: "#importacao-modo", n: 3 },
    { sel: "#importacao-mensagem", n: 4 },
    { sel: "#importacao-resumo", n: 5 },
    { sel: "#importacao-previa table", n: 6 },
    { sel: "#importacao-confirmar", n: 7 },
  ]);
  await foto(page, "csv-previa");
  const ruim = "Nome;Sexo;Cargo / função;Horas semanais\nMarcos Exemplo;X;Padeiro;44\nRita Exemplo;F;;42,5\nSandra Exemplo;F;Confeiteira;48\n";
  await page.setInputFiles("#importacao-arquivo", { name: "colaboradores.csv", mimeType: "text/csv", buffer: Buffer.from(ruim) });
  await page.waitForFunction(() => document.querySelectorAll("#importacao-erros li").length > 0);
  await topo("#importacao-colaboradores", 70);
  await marcar(page, [{ sel: "#importacao-mensagem", n: 1 }, { sel: "#importacao-erros", n: 2 }]);
  await foto(page, "csv-erros");
  await page.locator("#importacao-cancelar").click();
  await page.locator("#importacao-colaboradores > summary").click();

  // Domínio.
  await page.locator("#importacao-dominio > summary").click();
  await topo("#importacao-dominio", 60);
  await marcar(page, [{ sel: "#importacao-dominio > summary", n: 1 }, { sel: "#dominio-arquivo", n: 2 }, { sel: "#dominio-modo", n: 3 }]);
  await foto(page, "dominio-secao");
  await page.setInputFiles("#dominio-arquivo", join(raiz, "tests/fixtures/dominio/comercio.xls"));
  await page.locator("#dominio-previa:not([hidden])").waitFor({ timeout: 60000 });
  await page.setViewportSize({ width: 1440, height: 1250 });
  await topo("#importacao-dominio", 60);
  await marcar(page, [
    { sel: "#dominio-arquivo", n: 1 },
    { sel: "#dominio-modo", n: 2 },
    { sel: "#dominio-mensagem", n: 3 },
    { sel: "#dominio-empresa", n: 4 },
    { sel: "#dominio-resumo", n: 5 },
    { sel: "#dominio-previa table", n: 6 },
  ]);
  await foto(page, "dominio-previa");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#dominio-cancelar").click();
  await page.locator("#importacao-dominio > summary").click();

  // SCI.
  const pdfSci = require(join(raiz, "tests/helpers/pdf-sci-ficticio.cjs"));
  await page.locator("#importacao-sci > summary").click();
  await topo("#importacao-sci", 60);
  await marcar(page, [{ sel: "#importacao-sci > summary", n: 1 }, { sel: "#sci-arquivo", n: 2 }, { sel: "#sci-cnpj", n: 3 }, { sel: "#sci-modo", n: 4 }]);
  await foto(page, "sci-secao");
  await page.setInputFiles("#sci-arquivo", { name: "horario-de-trabalho.pdf", mimeType: "application/pdf", buffer: Buffer.from(await pdfSci()) });
  await page.locator("#sci-previa:not([hidden])").waitFor({ timeout: 60000 });
  await page.setViewportSize({ width: 1440, height: 1250 });
  await topo("#importacao-sci", 60);
  await marcar(page, [
    { sel: "#sci-arquivo", n: 1 },
    { sel: "#sci-cnpj", n: 2 },
    { sel: "#sci-modo", n: 3 },
    { sel: "#sci-empresa", n: 4 },
    { sel: "#sci-previa table", n: 5 },
    { sel: "#sci-confirmar", n: 6 },
  ]);
  await foto(page, "sci-previa");
  await ctx.close();
}

// ── Módulo "Tipo de escala, ACT/CCT e feriados" ────────────────────────────
async function capturasInstrumentos() {
  await pasta("instrumentos");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const preencher = async (sel, valor) => { await page.fill(sel, valor); await page.locator(sel).dispatchEvent("change"); };
  await page.locator('[data-etapa-link="sec-tipo"]').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => scrollTo(0, 0));

  // Tipos de escala e base de compensação.
  await marcar(page, [
    { sel: "#tabs-tipo", n: 1 },
    { sel: "#tipo-desc", n: 2 },
    { sel: "#regime-jornada", n: 3 },
    { sel: "#instrumento-compensacao", n: 4 },
    { sel: "#instrumento-detalhes > summary", n: 5 },
    { sel: "#regime-alerta", n: 6 },
  ]);
  await foto(page, "tipo-de-escala");

  // Guia: quando preencher o ACT/CCT.
  await page.locator("#instrumento-detalhes > summary").click();
  await page.waitForTimeout(300);
  await topo("#instrumento-detalhes", 70);
  await marcar(page, [
    { sel: "[data-act-guia] > div:nth-child(1)", n: 1 },
    { sel: "[data-act-guia] > div:nth-child(2)", n: 2 },
  ]);
  await foto(page, "act-quando-preencher");

  // Condições do ACT/CCT.
  await page.selectOption("#instrumento-compensacao", "act_cct");
  await preencher("#act-identificacao", "CCT Comércio Exemplo 2026/2027");
  await preencher("#act-inicio", "2026-05-01");
  await preencher("#act-fim", "2027-04-30");
  await page.locator("#act-compativel").check();
  await page.locator("#act-diaria").check();
  await preencher("#act-limite", "9");
  await page.locator("#act-domingo-igual").check();
  await preencher("#act-domingo-semanas", "4");
  await page.locator("#act-intervalo-reduzido").check();
  await preencher("#act-intervalo-min", "30");
  await page.evaluate(() => document.activeElement?.blur());
  await page.setViewportSize({ width: 1440, height: 1250 });
  await topo("#act-identificacao", 140);
  await marcar(page, [
    { sel: "#act-identificacao", n: 1 },
    { sel: "#act-inicio", n: 2 },
    { sel: "#act-fim", n: 3 },
    { sel: "#act-compativel", n: 4, pad: 6 },
    { sel: "#act-diaria", n: 5, pad: 6 },
    { sel: "#act-limite", n: 6 },
  ]);
  await foto(page, "act-compensacao-diaria");
  await topo("#act-domingo-igual", 260);
  await marcar(page, [
    { sel: "#act-domingo-igual", n: 1, pad: 6 },
    { sel: "#act-domingo-semanas", n: 2 },
    { sel: "#act-intervalo-reduzido", n: 3, pad: 6 },
    { sel: "#act-intervalo-min", n: 4 },
  ]);
  await foto(page, "act-domingo-intervalo");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Acordo individual.
  await page.selectOption("#instrumento-compensacao", "acordo_individual");
  await page.locator("#acordo-compensacao").check();
  await preencher("#acordo-limite", "9.5");
  await page.evaluate(() => document.activeElement?.blur());
  await topo("#instrumento-compensacao", 160);
  await marcar(page, [
    { sel: "#instrumento-compensacao", n: 1 },
    { sel: "#acordo-individual > p", n: 2 },
    { sel: "#acordo-compensacao", n: 3, pad: 6 },
    { sel: "#acordo-limite", n: 4 },
  ]);
  await foto(page, "acordo-individual");
  await page.selectOption("#instrumento-compensacao", "nenhuma");

  // Feriados.
  await page.locator('[data-etapa-link="sec-feriados"]').click();
  await page.waitForTimeout(500);
  await page.fill("#fer-dia", "20");
  await page.fill("#fer-nome", "Aniversário da cidade (exemplo)");
  await page.locator("#btn-add-feriado").click();
  await page.waitForTimeout(400);
  await page.evaluate(() => scrollTo(0, 0));
  const linhaLocal = "#feriados-list > div:last-child";
  await marcar(page, [
    { sel: "#politica-feriados", n: 1 },
    { sel: "#feriados-list > div", n: 2, nth: 1 },
    { sel: `${linhaLocal} [data-feriado-trabalhado]`, n: 3, pad: 6 },
    { sel: `${linhaLocal} [data-remove-feriado]`, n: 4, lado: "dir" },
    { sel: "#feriado-contexto", n: 5 },
    { sel: "#fer-dia", n: 6 },
    { sel: "#btn-add-feriado", n: 7, lado: "dir" },
  ]);
  await foto(page, "feriados");

  // Abono de feriado no resumo semanal da escala atual.
  await page.locator('[data-etapa-link="sec-gerar"]').click();
  await page.waitForTimeout(500);
  await page.locator("#escala-atual-previa > summary").click();
  await page.locator("#btn-gerar").click();
  await page.locator("#resultado-gerar table").first().waitFor({ timeout: 60000 });
  await page.waitForTimeout(800);
  const abono = await page.evaluate(() => {
    const el = [...document.querySelectorAll("#resultado-gerar div")].find((d) => d.children.length === 0 && /^Abono de feriado/.test(d.textContent.trim()));
    if (!el) return false;
    el.dataset.ajudaAbono = "";
    el.scrollIntoView({ block: "center" });
    return true;
  });
  if (abono) {
    await page.waitForTimeout(400);
    await marcar(page, [{ sel: "[data-ajuda-abono]", n: null, pad: 4 }]);
    await foto(page, "abono-feriado");
  } else console.log("aviso: abono de feriado não encontrado");
  await ctx.close();
}

// ── Módulo "Jornada e funcionamento" ───────────────────────────────────────
async function capturasJornada() {
  await pasta("jornada");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  // Linha do interruptor (o checkbox em si é visualmente oculto).
  await page.evaluate(() => {
    for (const [id, nome] of [["tg-24h", "24h"], ["tg-horario-dia", "por-dia"], ["tg-turnos", "turnos"]])
      document.getElementById(id).closest("label").parentElement.dataset.ajudaLinha = nome;
  });
  const alternar = (id) => page.evaluate((i) => document.getElementById(i).click(), id);
  await page.locator('[data-etapa-link="sec-jornada"]').click();
  await page.waitForTimeout(500);
  await page.evaluate(() => scrollTo(0, 0));

  // Visão geral da etapa.
  await page.setViewportSize({ width: 1440, height: 1250 });
  await marcar(page, [
    { sel: '[data-ajuda-linha="24h"]', n: 1 },
    { sel: "#jornada-padrao-grid", n: 2 },
    { sel: '[data-ajuda-linha="por-dia"]', n: 3 },
    { sel: '[data-ajuda-linha="turnos"]', n: 4 },
    { sel: "#weekday-picker", n: 5 },
    { sel: "#carga-semanal-msg", n: 6 },
  ]);
  await foto(page, "funcionamento");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Horário diferente por dia da semana.
  await alternar("tg-horario-dia");
  await page.waitForTimeout(500);
  const sabado = '#jornada-por-dia-wrap input[data-day="6"]';
  if (await page.locator(sabado).count()) {
    for (const [campo, valor] of [["intInicio", ""], ["intFim", ""], ["saida", "13:00"]]) {
      const alvo = page.locator(`${sabado}[data-field="${campo}"]`);
      await alvo.fill(valor);
      await alvo.dispatchEvent("change");
    }
  }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(400);
  await topo('[data-ajuda-linha="24h"]', 70);
  await marcar(page, [
    { sel: "#jornada-por-dia-wrap", n: 1 },
    { sel: '#jornada-por-dia-wrap > div:last-child', n: 2 },
    { sel: '[data-ajuda-linha="por-dia"]', n: 3 },
  ]);
  await foto(page, "horario-por-dia");
  await alternar("tg-horario-dia");
  await page.waitForTimeout(400);

  // Dois turnos.
  await alternar("tg-turnos");
  await page.waitForTimeout(500);
  await topo('[data-ajuda-linha="turnos"]', 90);
  await marcar(page, [
    { sel: '[data-ajuda-linha="turnos"]', n: 1 },
    { sel: "#entrada-turno-b", n: 2 },
    { sel: "#turnos-config > p", n: 3 },
    { sel: "#turnos-resumo", n: 4 },
  ]);
  await foto(page, "dois-turnos");
  await alternar("tg-turnos");
  await page.waitForTimeout(400);

  // Funcionamento 24 horas.
  await alternar("tg-24h");
  await page.waitForTimeout(500);
  await topo('[data-ajuda-linha="24h"]', 70);
  await marcar(page, [
    { sel: '[data-ajuda-linha="24h"]', n: 1 },
    { sel: "#aviso-24h", n: 2 },
    { sel: "#jornada-padrao-grid", n: 3 },
  ]);
  await foto(page, "funcionamento-24h");
  await alternar("tg-24h");
  await page.waitForTimeout(400);

  // Atividades fora do horário.
  await page.locator("#tg-atividades-fora").check();
  await page.waitForTimeout(400);
  const margem = (i, campo, v) => page.locator(`#atividades-fora-lista [data-margem-campo="${campo}"]`).nth(i).fill(v).then(() => page.locator(`#atividades-fora-lista [data-margem-campo="${campo}"]`).nth(i).dispatchEvent("change"));
  await margem(0, "margemAntes", "30");
  await margem(1, "margemDepois", "45");
  await page.evaluate(() => document.activeElement?.blur());
  await topo("#margem-funcionamento", 70);
  await marcar(page, [
    { sel: "#tg-atividades-fora", n: 1, pad: 6 },
    { sel: "#atividades-fora-lista [data-margem-linha]", n: 2 },
    { sel: '#atividades-fora-lista [data-margem-campo="margemAntes"]', n: 3 },
    { sel: '#atividades-fora-lista [data-margem-campo="margemDepois"]', n: 4, nth: 1 },
  ]);
  await foto(page, "atividades-fora");

  // Almoço: duração e janelas.
  await page.selectOption("#duracao-almoco", "60");
  await page.waitForTimeout(300);
  if (!(await page.locator("#janelas-almoco-lista [data-janela-almoco]").count())) await page.locator("#janelas-almoco-adicionar").click();
  await page.locator("#janelas-almoco-adicionar").click();
  await page.waitForTimeout(300);
  const ultima = "#janelas-almoco-lista [data-janela-almoco]:last-child";
  for (const [campo, valor] of [["inicio", "00:00"], ["fim", "03:00"]]) {
    await page.locator(`${ultima} [data-janela-campo="${campo}"]`).fill(valor);
    await page.locator(`${ultima} [data-janela-campo="${campo}"]`).dispatchEvent("change");
  }
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(400);
  await topo("#janelas-almoco", 60);
  await marcar(page, [
    { sel: "#duracao-almoco", n: 1 },
    { sel: "#duracao-almoco-ajuda", n: 2 },
    { sel: "#janelas-almoco-lista [data-janela-almoco]", n: 3 },
    { sel: ultima, n: 4 },
    { sel: "#janelas-almoco-adicionar", n: 5 },
  ]);
  await foto(page, "almoco");
  await ctx.close();
}

// ── Módulo "Folgas e domingos" ─────────────────────────────────────────────
async function capturasFolgas() {
  await pasta("folgas");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const etapa = async (id) => { await page.locator(`[data-etapa-link="${id}"]`).click(); await page.waitForTimeout(500); await page.evaluate(() => scrollTo(0, 0)); };
  await etapa("sec-folgas");
  await page.selectOption("#folga-tipo", "rotativa");
  await page.waitForTimeout(300);

  // Visão geral da etapa.
  await page.setViewportSize({ width: 1440, height: 1250 });
  await marcar(page, [
    { sel: "#folga-tipo", n: 1 },
    { sel: "#folga-tipo-bloqueios", n: 2 },
    { sel: "#folga-dias-permitidos", n: 3 },
    { sel: "#folga-cobertura", n: 4 },
    { sel: "#folga-modelo-explicacao", n: 5 },
    { sel: "#domingos-config", n: 6 },
  ]);
  await foto(page, "folgas");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Dias permitidos para a rotação (sem a segunda-feira).
  await page.locator('#folga-dias-permitidos [data-day="1"][aria-pressed="true"]').click().catch(() => {});
  await page.waitForTimeout(300);
  await topo("#folga-dias-wrap", 120);
  await marcar(page, [
    { sel: "#folga-dias-label", n: 1 },
    { sel: "#folga-dias-permitidos", n: 2 },
    { sel: '#folga-dias-wrap [data-sel-acao="todos"]', n: 3 },
    { sel: '#folga-dias-wrap [data-sel-acao="nenhum"]', n: 4, lado: "dir" },
    { sel: "#folga-modelo-explicacao", n: 5 },
  ]);
  await foto(page, "dias-permitidos");

  // Folgas fixas.
  await page.selectOption("#folga-tipo", "fixa");
  await page.waitForTimeout(400);
  await topo("#folga-tipo", 120);
  await marcar(page, [
    { sel: "#folga-tipo", n: 1 },
    { sel: "#folga-dias-label", n: 2 },
    { sel: "#folga-modelo-explicacao", n: 3 },
  ]);
  await foto(page, "folgas-fixas");
  await page.selectOption("#folga-tipo", "rotativa");
  await page.waitForTimeout(300);

  // Domingos: comércio e autorização.
  await page.locator("#tg-comercio").check();
  await page.waitForTimeout(300);
  await topo("#domingos-config", 120);
  await marcar(page, [
    { sel: "#domingos-config > p", n: 1 },
    { sel: "#tg-comercio", n: 2, pad: 6 },
    { sel: "#tg-domingos-autorizados", n: 3, pad: 6 },
  ]);
  await foto(page, "domingos");
  await page.locator("#tg-comercio").uncheck();

  // Folgas da proposta: revezamento quinzenal do sábado.
  await etapa("sec-gerar");
  await page.selectOption("#conversao-folgas", "quinzenal");
  await page.waitForTimeout(400);
  await topo("#conversao-periodo", 160);
  await marcar(page, [
    { sel: "#conversao-folgas", n: 1 },
    { sel: "#conversao-folgas-ajuda", n: 2 },
    { sel: "#conversao-consecutiva", n: 3 },
  ]);
  await foto(page, "proposta-quinzenal");

  // Seleção em massa nos dias operacionais (Jornada).
  await etapa("sec-jornada");
  await topo("#dias-trabalho-wrap", 120);
  await marcar(page, [
    { sel: "#weekday-picker", n: 1 },
    { sel: '#dias-trabalho-wrap [data-sel-acao="todos"]', n: 2 },
    { sel: '#dias-trabalho-wrap [data-sel-acao="nenhum"]', n: 3, lado: "dir" },
  ]);
  await foto(page, "selecao-massa");
  await ctx.close();
}

// ── Módulo "Cobertura operacional" ─────────────────────────────────────────
async function capturasCobertura() {
  await pasta("cobertura");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const etapa = async (id) => { await page.locator(`[data-etapa-link="${id}"]`).click(); await page.waitForTimeout(500); await page.evaluate(() => scrollTo(0, 0)); };
  await etapa("sec-cobertura");
  if (!(await page.locator("#tg-cobertura").isChecked())) await page.evaluate(() => document.getElementById("tg-cobertura").click());
  await page.waitForTimeout(400);
  await page.evaluate(() => document.getElementById("tg-cobertura").closest("label").dataset.ajudaToggle = "");
  await page.locator("#cobertura-conteudo details").evaluate((d) => (d.open = true));

  // Visão geral: faixas e formulário.
  await page.setViewportSize({ width: 1440, height: 1400 });
  await marcar(page, [
    { sel: "[data-ajuda-toggle]", n: 1, lado: "dir" },
    { sel: "#cobertura-lista", n: 2 },
    { sel: "#cobertura-funcao", n: 3 },
    { sel: "#cobertura-inicio", n: 4 },
    { sel: "#cobertura-fim", n: 5 },
    { sel: "#cobertura-minimo", n: 6 },
    { sel: "#cobertura-dias", n: 7 },
    { sel: "#cobertura-feriados", n: 8, pad: 6 },
    { sel: "#cobertura-salvar", n: 9 },
  ]);
  await foto(page, "cobertura");

  // Editar uma faixa.
  await page.locator("[data-cobertura-editar]").first().click();
  await page.waitForTimeout(400);
  await topo("#cobertura-form", 260);
  await marcar(page, [
    { sel: "[data-cobertura-editar]", n: 1, lado: "dir" },
    { sel: "#cobertura-form", n: 2 },
    { sel: "#cobertura-salvar", n: 3 },
    { sel: "#cobertura-cancelar", n: 4, lado: "dir" },
  ]);
  await foto(page, "editar-faixa");
  await page.locator("#cobertura-cancelar").click();
  await page.setViewportSize({ width: 1440, height: 900 });

  // Relatório e resumo com lacunas: preenchimento "equipe enxuta".
  await page.goto(base + "/");
  await pronto(page);
  await page.locator('#app-sidebar nav [data-app-view="home"]').click();
  await page.locator("[data-company-card]").first().waitFor();
  await page.locator("[data-company-card]").nth(3).click();
  await page.locator("[data-open-draft]").nth(2).click();
  const confirmar = page.locator("dialog[open] [data-dialog-accept]");
  if (await confirmar.count()) await confirmar.click();
  await page.waitForFunction(() => location.hash.startsWith("#sec-") && !document.querySelector("[aria-busy=true]"), null, { timeout: 30000 });
  await page.waitForTimeout(800);

  // Relatório da escala atual.
  await etapa("sec-gerar");
  await page.locator("#escala-atual-previa > summary").click();
  await page.locator("#btn-gerar").click();
  await page.locator("#relatorio-cobertura").waitFor({ timeout: 90000 });
  await page.waitForTimeout(800);
  await topo("#relatorio-cobertura", 120);
  const temTabela = await page.locator("#relatorio-cobertura table").count();
  await marcar(page, [
    { sel: "#relatorio-cobertura > h3", n: 1 },
    { sel: "#relatorio-cobertura p", n: 2 },
    ...(temTabela ? [{ sel: "#relatorio-cobertura table", n: 3 }] : []),
  ]);
  console.log("relatório da escala atual com lacunas:", !!temTabela);
  await foto(page, "relatorio-escala-atual");
  await page.locator("#escala-atual-previa > summary").click();

  // Proposta 5×2: resumo da decisão.
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator("#btn-converter").click();
  await page.locator(".diagnostico-executivo").waitFor({ timeout: 180000 });
  await page.waitForTimeout(1200);
  await topo(".diagnostico-executivo", 100);
  await marcar(page, [
    { sel: ".diagnostico-executivo h3", n: 1 },
    { sel: ".diagnostico-indicadores", n: 2 },
    { sel: ".diagnostico-proximo", n: 3 },
  ]);
  await foto(page, "resumo-proposta");
  await page.locator("#conv-aba-analise").click();
  await page.waitForTimeout(800);
  await topo("#conv-aba-analise", 100);
  await marcar(page, [{ sel: "#conv-aba-analise", n: 1 }, { sel: "#conv-painel-analise", n: 2, pad: 2 }]);
  await foto(page, "analise-equipe");
  await ctx.close();
}

// ── Módulo "Legislação e pendências" ───────────────────────────────────────
async function capturasLegislacao() {
  await pasta("legislacao");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const etapa = async (id) => { await page.locator(`[data-etapa-link="${id}"]`).click(); await page.waitForTimeout(500); await page.evaluate(() => scrollTo(0, 0)); };

  // Etapa Emenda Constitucional.
  await etapa("sec-pec");
  await page.setViewportSize({ width: 1440, height: 1300 });
  await marcar(page, [
    { sel: "#sec-pec > div > div:first-child", n: 1 },
    { sel: "#sec-pec details > summary", n: 2 },
    { sel: "#tg-enquadramento", n: 3, pad: 6 },
    { sel: "[data-phase-transition]", n: 4 },
  ]);
  await foto(page, "ec141");
  await page.locator("#sec-pec details > summary").click();
  await page.waitForTimeout(400);
  await topo("#sec-pec details", 80);
  await marcar(page, [{ sel: "#sec-pec details ul li:nth-child(2)", n: 1 }, { sel: "#sec-pec details ul li:nth-child(3)", n: 2 }]);
  await foto(page, "ec141-condicoes");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Proposta de 42h sem ACT/CCT (liminar).
  await etapa("sec-gerar");
  await topo("#conversao-periodo", 160);
  await marcar(page, [
    { sel: "#conversao-periodo", n: 1 },
    { sel: "#conversao-fase", n: 2 },
    { sel: "#conversao-regra42", n: 3 },
  ]);
  await foto(page, "transicao-42h");

  // Pendências de preenchimento: entrada da jornada em branco.
  await etapa("sec-jornada");
  await page.locator('#dias-trabalho-wrap [data-sel-acao="nenhum"]').click();
  await page.waitForTimeout(300);
  await etapa("sec-folgas");
  await etapa("sec-jornada");
  await page.waitForTimeout(400);
  await marcar(page, [
    { sel: '[data-etapa-link="sec-jornada"]', n: 1 },
    { sel: "#sec-jornada-pendencias", n: 2 },
  ]);
  await foto(page, "pendencias-etapa");
  await etapa("sec-gerar");
  await page.locator("#btn-converter").click();
  await page.locator("#preenchimento-bloqueio:not([hidden])").waitFor();
  await page.waitForTimeout(500);
  await marcar(page, [{ sel: "#preenchimento-bloqueio", n: 1 }, { sel: "#preenchimento-bloqueio [data-pendencia-etapa]", n: 2, lado: "dir" }]);
  await foto(page, "pendencias-bloqueio");
  await page.locator("#preenchimento-bloqueio [data-pendencia-etapa]").first().click();
  await page.waitForTimeout(500);
  await page.locator('#dias-trabalho-wrap [data-sel-acao="todos"]').click();
  await page.locator('#weekday-picker [data-day="0"]').click();
  await page.waitForTimeout(300);

  // Pontos de atenção da escala atual.
  await etapa("sec-gerar");
  await page.locator("#escala-atual-previa > summary").click();
  await page.locator("#btn-gerar").click();
  await page.locator("#resultado-gerar [data-analises-escala]").waitFor({ timeout: 90000 });
  await page.locator("#resultado-gerar [data-analises-escala]").evaluate((d) => (d.open = true));
  await page.waitForTimeout(500);
  await topo("#resultado-gerar [data-analises-escala]", 90);
  await marcar(page, [
    { sel: "#resultado-gerar [data-analises-escala] > summary", n: 1 },
    { sel: "#resultado-gerar .aviso-escala-cabecalho", n: 2 },
    { sel: "#resultado-gerar .aviso-escala-resumo", n: 3 },
    { sel: "#resultado-gerar .aviso-escala-acao", n: 4 },
  ]);
  await foto(page, "pontos-atencao");
  await ctx.close();
}

// ── Módulo "Proposta 5×2" ──────────────────────────────────────────────────
async function capturasProposta() {
  await pasta("proposta");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const etapa = async (id) => { await page.locator(`[data-etapa-link="${id}"]`).click(); await page.waitForTimeout(500); await page.evaluate(() => scrollTo(0, 0)); };
  const gerar = async () => {
    await page.locator("#btn-converter").click();
    await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
    await page.waitForTimeout(1200);
  };
  await etapa("sec-gerar");

  // Opções da proposta.
  await page.setViewportSize({ width: 1440, height: 1100 });
  await topo("#sec-gerar > h2", 30);
  await marcar(page, [
    { sel: "#conversao-periodo", n: 1 },
    { sel: "#conversao-fase", n: 2 },
    { sel: "#conversao-folgas", n: 3 },
    { sel: "#conversao-consecutiva", n: 4 },
    { sel: "#conversao-ajuste-carga", n: 5 },
    { sel: "#conversao-prioridade", n: 6 },
    { sel: "#btn-converter", n: 7 },
  ]);
  await foto(page, "opcoes");
  await page.setViewportSize({ width: 1440, height: 900 });

  // Completar a carga diária e prioridade: textos de ajuda.
  await page.selectOption("#conversao-ajuste-carga", "manter");
  await page.selectOption("#conversao-prioridade", "cobertura");
  await page.waitForTimeout(300);
  await topo("#conversao-ajuste-carga", 120);
  await marcar(page, [
    { sel: "#conversao-ajuste-carga", n: 1 },
    { sel: "#conversao-ajuste-carga-ajuda", n: 2 },
    { sel: "#conversao-prioridade", n: 3 },
    { sel: "#conversao-prioridade-ajuda", n: 4 },
  ]);
  await foto(page, "carga-prioridade");
  await page.selectOption("#conversao-ajuste-carga", "jornada");
  await page.selectOption("#conversao-prioridade", "carga");

  // Gerar e ler o resultado.
  await gerar();
  await topo("#conversao-resultados", 70);
  await marcar(page, [
    { sel: ".diagnostico-executivo", n: 1 },
    { sel: "#conversao-resultados [data-conv-aba]", n: 2 },
  ]);
  await foto(page, "resultado");
  await page.locator("#conv-aba-escala").click();
  await page.waitForTimeout(400);
  await topo("#conv-painel-escala", 60);
  await foto(page, "escala-proposta");

  // Proposta desatualizada após mudar uma opção.
  await page.selectOption("#conversao-prioridade", "cobertura");
  await page.waitForTimeout(500);
  await topo(".diagnostico-executivo", 100);
  await marcar(page, [{ sel: ".diagnostico-etiqueta", n: 1 }, { sel: ".diagnostico-executivo h3", n: 2 }, { sel: ".diagnostico-proximo", n: 3 }]);
  await foto(page, "desatualizada");
  await page.selectOption("#conversao-prioridade", "carga");

  // Folga consecutiva a cada 2 meses.
  await page.selectOption("#conversao-consecutiva", "2");
  await page.waitForTimeout(300);
  await topo("#conversao-consecutiva", 160);
  await marcar(page, [{ sel: "#conversao-consecutiva", n: 1 }, { sel: "#conversao-consecutiva-ajuda", n: 2 }]);
  await foto(page, "consecutiva-opcao");
  await gerar();
  await page.locator("#conv-aba-analise").click();
  await page.waitForTimeout(500);
  const secao = '[data-conv-secao="consecutiva"]';
  if (await page.locator(secao).count()) {
    await page.locator(secao).evaluate((d) => (d.open = true));
    await page.waitForTimeout(400);
    await topo(secao, 80);
    await marcar(page, [
      { sel: `${secao} > summary`, n: 1 },
      { sel: `${secao} [data-folga-consecutiva] > p`, n: 2 },
      { sel: `${secao} [data-ciclo-consecutiva]`, n: 3 },
      { sel: `${secao} [data-conv-gerar-mes]`, n: 4, lado: "dir" },
    ]);
    await foto(page, "consecutiva-ciclo");
  } else console.log("aviso: seção da folga consecutiva não encontrada");
  await ctx.close();

  // Remanejamento de habilitados: atendentes habilitados como padeiro, com dois padeiros exigidos.
  const ctx2 = await novoContexto();
  const p2 = await ctx2.newPage();
  await p2.goto(base + "/");
  await pronto(p2);
  await p2.locator("[data-company-card]").first().waitFor();
  await p2.locator("[data-company-card]").nth(3).click();
  await p2.locator("[data-open-draft]").nth(0).click();
  await p2.waitForFunction(() => location.hash.startsWith("#sec-") && !document.querySelector("[aria-busy=true]"), null, { timeout: 30000 });
  await p2.waitForTimeout(800);
  await p2.locator('[data-etapa-link="sec-cobertura"]').click();
  await p2.waitForTimeout(500);
  const faixas = p2.locator("#cobertura-lista > div");
  for (let i = 0; i < (await faixas.count()); i++) {
    if (!/Padeiro/.test(await faixas.nth(i).innerText())) continue;
    await faixas.nth(i).locator("[data-cobertura-editar]").click();
    await p2.fill("#cobertura-minimo", "2");
    await p2.locator("#cobertura-salvar").click();
    await p2.waitForTimeout(400);
    break;
  }
  await p2.locator('[data-etapa-link="sec-config"]').click();
  await p2.waitForTimeout(500);
  const cartoes = await p2.locator("#colab-list > div").count();
  for (let i = 1; i <= cartoes; i++) {
    const cargo = await p2.locator(`#colab-list > div:nth-child(${i}) [data-field=cargo]`).inputValue();
    if (!/atendente/i.test(cargo)) continue;
    await p2.locator(`#colab-list > div:nth-child(${i}) [data-habilitacoes] > summary`).click();
    const marca = p2.locator(`#colab-list > div:nth-child(${i}) [data-habilitacao]`).first();
    if (await marca.count()) await marca.check();
    await p2.waitForTimeout(200);
  }
  await p2.locator('[data-etapa-link="sec-gerar"]').click();
  await p2.waitForTimeout(500);
  await p2.locator("#btn-converter").click();
  await p2.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
  await p2.waitForTimeout(1200);
  const achou = await p2.evaluate(() => {
    const el = [...document.querySelectorAll("#conv-painel-escala .escala-colaborador-detalhe")].find((d) => /^Função:/.test(d.textContent.trim()));
    if (!el) return false;
    el.closest("button").dataset.ajudaHabilitado = "";
    el.dataset.ajudaFuncao = "";
    el.closest("button").scrollIntoView({ block: "center" });
    return true;
  });
  if (achou) {
    await p2.waitForTimeout(400);
    await marcar(p2, [{ sel: "[data-ajuda-habilitado]", n: 1, pad: 4 }, { sel: "[data-ajuda-funcao]", n: 2, lado: "dir" }]);
    await foto(p2, "habilitado-grade");
  } else console.log("aviso: nenhum remanejamento de habilitado na grade");
  await ctx2.close();
}

// ── Módulo "Resultado e ajustes" ───────────────────────────────────────────
async function capturasResultado() {
  await pasta("resultado");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 2);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const tentar = async (nome, fn) => { try { await fn(); } catch (e) { console.log(`aviso: ${nome} — ${e.message.split("\n")[0]}`); await page.keyboard.press("Escape").catch(() => {}); } };
  await page.locator('[data-etapa-link="sec-gerar"]').click();
  await page.waitForTimeout(500);
  const gerar = async () => {
    await page.locator("#btn-converter").click();
    await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
    await page.waitForTimeout(1200);
  };
  await gerar();

  // Abas do resultado.
  await topo("#conversao-resultados [data-conv-aba]", 420);
  await marcar(page, [
    { sel: "#conv-aba-escala", n: 1 },
    { sel: "#conv-aba-atencao", n: 2 },
    { sel: "#conv-aba-analise", n: 3 },
    { sel: "#conv-aba-diagnostico", n: 4 },
  ]);
  await foto(page, "abas");

  // Marcas dos cards e legenda.
  await tentar("marcas", async () => {
    const tem = await page.evaluate(() => {
      const m = document.querySelector("#conv-painel-escala .escala-colaborador-marcas");
      if (!m) return false;
      m.closest("button").dataset.ajudaMarca = "";
      m.closest("button").scrollIntoView({ block: "center" });
      return true;
    });
    if (!tem) throw Error("nenhuma marca na grade");
    await page.waitForTimeout(400);
    await marcar(page, [{ sel: "[data-ajuda-marca] .escala-colaborador-marcas", n: 1, lado: "dir" }, { sel: "[data-ajuda-marca]", n: null, pad: 3 }]);
    await foto(page, "marcas");
    await topo("#conv-painel-escala [data-legenda-marcas]", 300);
    await marcar(page, [{ sel: "#conv-painel-escala [data-legenda-marcas]", n: 1 }]);
    await foto(page, "legenda-marcas");
  });

  // Análise da equipe, com o diagnóstico aberto.
  await tentar("analise", async () => {
    await page.locator("#conv-aba-analise").click();
    await page.waitForTimeout(500);
    await page.locator('[data-conv-secao="equipe"]').evaluate((d) => (d.open = true));
    await page.waitForTimeout(400);
    await topo('[data-conv-secao="equipe"]', 100);
    await marcar(page, [{ sel: '[data-conv-secao="equipe"] > summary', n: 1 }, { sel: '[data-conv-secao="equipe"] .conv-secao-corpo', n: 2, pad: 2 }]);
    await foto(page, "analise");
    if (process.env.AJUDA_DEPURAR) {
      await page.evaluate(() => document.querySelectorAll("#conv-painel-analise details").forEach((d) => (d.open = true)));
      const iso = await page.evaluate(() => (document.getElementById("conv-painel-analise").innerText.match(/.{0,40}\b\d{4}-\d{2}-\d{2}\b.{0,20}/g) || []).slice(0, 8));
      console.log("datas aaaa-mm-dd na Análise:", iso.length ? iso.join(" | ") : "nenhuma");
    }
  });

  // Simular contratação.
  await tentar("contratação", async () => {
    await topo(".diagnostico-executivo", 100);
    const det = page.locator(".diagnostico-executivo details").first();
    await det.evaluate((d) => (d.open = true));
    await page.waitForTimeout(400);
    await det.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, -80));
    await marcar(page, [
      { sel: "[data-conv-contratar]", n: 1 },
      { sel: ".diagnostico-executivo details table", n: 2 },
      { sel: "[data-conv-simular-sugestao]", n: 3, lado: "dir" },
      { sel: "[data-conv-simular-contratacao]", n: 4 },
    ]);
    await foto(page, "contratacao");
    // Simulação manual: um atendente de 40h.
    await page.selectOption("[data-conv-simular-funcao]", { label: "Atendente" }).catch(() => {});
    await page.fill("[data-conv-simular-horas]", "40");
    await page.fill("[data-conv-simular-quantidade]", "1");
    await page.locator("[data-conv-simular-incluir]").click();
    await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector("[data-a-contratar]"), null, { timeout: 180000 });
    await page.waitForTimeout(1200);
    const numeros = await page.locator(".diagnostico-indicadores").innerText();
    console.log("indicadores com contratação:", numeros.replace(/\s+/g, " "));
    if (process.env.AJUDA_DEPURAR) console.log("incompatibilidades:", (await page.locator("#conv-painel-atencao .aviso-escala-resumo").allInnerTexts()).slice(0, 4).join(" | "));
    await topo(".diagnostico-executivo", 100);
    await page.locator("#conv-aba-escala").click();
    await page.evaluate(() => {
      const card = [...document.querySelectorAll("#conv-painel-escala button[data-a-contratar]")].find((b) => b.offsetParent && /trabalhadas/.test(b.textContent));
      if (card) { card.dataset.ajudaContratar = ""; card.scrollIntoView({ block: "center" }); }
    });
    await page.waitForTimeout(400);
    await marcar(page, [{ sel: "[data-ajuda-contratar]", n: 1, pad: 4 }]);
    await foto(page, "a-contratar");
  });
  await ctx.close();

  // Segundo contexto: edição manual, replicação e busca de ajustes.
  {
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 2);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const tentar = async (nome, fn) => { try { await fn(); } catch (e) { console.log(`aviso: ${nome} — ${e.message.split("\n")[0]}`); await page.keyboard.press("Escape").catch(() => {}); } };
  await page.locator('[data-etapa-link="sec-gerar"]').click();
  await page.waitForTimeout(500);
  await page.locator("#btn-converter").click();
  await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
  await page.waitForTimeout(1200);
  // Editar um dia na grade.
  await tentar("editar dia", async () => {
    const card = page.locator("#conv-painel-escala button.escala-colaborador").filter({ hasText: "trabalhadas" }).nth(2);
    await card.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, 120));
    await card.click();
    await page.locator("dialog[open]").waitFor();
    await page.waitForTimeout(400);
    await foto(page, "editar-status");
    await page.locator("dialog[open] [data-dialog-accept]").click();
    await page.waitForTimeout(600);
    await page.locator("dialog[open]").waitFor();
    await foto(page, "editar-horario");
    const saida = page.locator("dialog[open] input[type=time]").nth(1);
    await page.locator("dialog[open] [data-dialog-cancel]").click();
    await page.waitForTimeout(800);
    if (await page.locator("dialog[open]").count()) {
      await foto(page, "replicar");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
    }
  });

  // Busca de ajustes de cobertura.
  await tentar("busca", async () => {
    const buscar = page.locator("#conversao-resultados [data-ajuste-buscar]:visible, [data-ajuste-buscar]:visible").first();
    await buscar.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, 200));
    await buscar.click();
    await page.waitForTimeout(1500);
    if (await page.locator("[data-ajuste-progresso]:not([hidden])").count()) await foto(page, "busca-progresso");
    await page.waitForFunction(() => !document.querySelector("[data-ajuste-progresso]:not([hidden])"), null, { timeout: 300000 });
    await page.waitForTimeout(1000);
    const dlg = await page.locator("dialog[open]").count();
    if (dlg) {
      await foto(page, "busca-resultado");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
    } else {
      await page.locator("[data-ajustes-resultado]:visible").first().scrollIntoViewIfNeeded();
      await foto(page, "busca-resultado");
    }
  });

  await ctx.close();
  }
}

// ── Módulo "Documentos e exportação" ───────────────────────────────────────
// As páginas dos PDFs são convertidas em imagem com o pdftoppm (poppler-utils);
// sem ele, só os prints da tela são gerados.
async function capturasDocumentos() {
  await pasta("documentos");
  const { execFileSync } = await import("node:child_process");
  const { mkdtemp } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const temp = await mkdtemp(join(tmpdir(), "ajuda-pdf-"));
  const paginaPdf = (arquivo, nome, pagina = 1) => {
    try {
      execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=82", "-r", "110", "-f", String(pagina), "-l", String(pagina), "-singlefile", arquivo, join(saida, nome)]);
      console.log("print:", nome);
    } catch (e) { console.log(`aviso: ${nome} — pdftoppm indisponível (${e.message.split("\n")[0]})`); }
  };
  const ctx = await novoContexto({ acceptDownloads: true });
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 0);
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const baixar = async (acao, nome) => {
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 120000 }), acao()]);
    const destino = join(temp, nome);
    await download.saveAs(destino);
    return destino;
  };
  await page.locator('[data-etapa-link="sec-gerar"]').click();
  await page.waitForTimeout(500);
  await page.locator("#btn-converter").click();
  await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
  await page.waitForTimeout(1200);

  // Documentos da proposta.
  const docs = "[data-termo-aditivo]";
  await page.locator(`${docs} details`).last().evaluate((d) => (d.open = true));
  await topo(docs, 80);
  await marcar(page, [
    { sel: `${docs} [data-export-pdf="empregador"]`, n: 1 },
    { sel: `${docs} [data-export-pdf="quadro"]`, n: 2, lado: "dir" },
    { sel: `${docs} [data-export-pdf="colaboradores"]`, n: 3 },
    { sel: `${docs} [data-termo-abrir]`, n: 4, lado: "dir" },
    { sel: `${docs} [data-termo-previa] > summary`, n: 5 },
    { sel: `${docs} details:last-of-type`, n: 6 },
  ]);
  await foto(page, "documentos-proposta");

  // PDF do empregador.
  const empregador = await baixar(() => page.locator(`${docs} [data-export-pdf="empregador"]`).click(), "empregador.pdf");
  paginaPdf(empregador, "pdf-empregador", 1);
  paginaPdf(empregador, "pdf-empregador-p2", 2);

  // Quadro: ordem dos colaboradores.
  await page.locator(`${docs} [data-export-pdf="quadro"]`).click();
  await page.locator('dialog[data-app-dialog="ordem-quadro"][open]').waitFor();
  await page.waitForTimeout(400);
  await foto(page, "ordem-quadro");
  const quadro = await baixar(() => page.locator('dialog[data-app-dialog="ordem-quadro"][open] button', { hasText: "Gerar quadro" }).click(), "quadro.pdf");
  paginaPdf(quadro, "pdf-quadro", 1);

  // PDFs individuais (ZIP): só confere o download.
  await baixar(() => page.locator(`${docs} [data-export-pdf="colaboradores"]`).click(), "colaboradores.zip");

  // Termo aditivo.
  await page.setViewportSize({ width: 1440, height: 1300 });
  await page.locator(`${docs} [data-termo-abrir]`).click();
  await page.locator("dialog[open]").waitFor();
  await page.waitForTimeout(500);
  await foto(page, "termo-clausulas");
  const termo = await baixar(() => page.evaluate(() => [...document.querySelectorAll("dialog[open] button")].find((b) => /Baixar PDF/.test(b.textContent)).click()), "termos.zip");
  try {
    execFileSync("unzip", ["-o", "-q", termo, "-d", join(temp, "termos")]);
    const { readdirSync } = await import("node:fs");
    const primeiro = readdirSync(join(temp, "termos")).find((f) => f.endsWith(".pdf"));
    if (primeiro) paginaPdf(join(temp, "termos", primeiro), "pdf-termo", 1);
  } catch (e) { console.log("aviso: termo —", e.message.split("\n")[0]); }
  await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close()));
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(`${docs} [data-termo-previa]`).evaluate((d) => (d.open = true));
  await page.waitForTimeout(600);
  await topo(`${docs} [data-termo-previa]`, 80);
  await foto(page, "termo-previa");

  // Documentos da escala atual.
  await page.locator("#escala-atual-previa > summary").click();
  await page.waitForTimeout(300);
  await topo('#escala-atual-previa [data-export-pdf="empregador"]', 160);
  await marcar(page, [{ sel: '#escala-atual-previa [data-export-pdf="empregador"]', n: 1 }, { sel: '#escala-atual-previa [data-export-pdf="quadro"]', n: 2 }, { sel: '#escala-atual-previa [data-export-pdf="colaboradores"]', n: 3, lado: "dir" }]);
  await foto(page, "documentos-atual");
  await ctx.close();
}

// ── Módulo "Dúvidas frequentes" ────────────────────────────────────────────
async function capturasDuvidas() {
  await pasta("duvidas");
  const ctx = await novoContexto();
  const page = await ctx.newPage();
  const topo = async (sel, folga = 90) => {
    await page.locator(sel).first().scrollIntoViewIfNeeded();
    await page.evaluate(([s, f]) => { const r = document.querySelector(s).getBoundingClientRect(); scrollBy(0, r.top - f); }, [sel, folga]);
    await page.waitForTimeout(300);
  };
  const tentar = async (nome, fn) => { try { await fn(); } catch (e) { console.log(`aviso: ${nome} — ${e.message.split("\n")[0]}`); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach((d) => d.close())).catch(() => {}); } };
  await page.goto(base + "/");
  await pronto(page);
  await page.locator("[data-company-card]").first().waitFor();
  await abrirEmpresa(page, 3, 2);
  await page.locator('[data-etapa-link="sec-gerar"]').click();
  await page.waitForTimeout(500);
  await page.locator("#btn-converter").click();
  await page.waitForFunction(() => !/Gerando/.test(document.getElementById("btn-converter").textContent) && document.querySelector(".diagnostico-executivo"), null, { timeout: 180000 });
  await page.waitForTimeout(1200);

  // Equipe insuficiente: resumo e simulação de contratação.
  await topo(".diagnostico-executivo", 100);
  await marcar(page, [
    { sel: ".diagnostico-executivo h3", n: 1 },
    { sel: ".diagnostico-indicadores", n: 2 },
    { sel: ".diagnostico-proximo", n: 3 },
    { sel: "[data-conv-contratar]", n: 4 },
  ]);
  await foto(page, "equipe-insuficiente");
  await tentar("diagnóstico da equipe", async () => {
    await page.locator("#conv-aba-analise").click();
    await page.waitForTimeout(500);
    await page.locator('[data-conv-secao="equipe"]').evaluate((d) => (d.open = true));
    await page.waitForTimeout(400);
    await topo('[data-conv-secao="equipe"]', 100);
    await foto(page, "diagnostico-equipe");
    await page.locator("#conv-aba-escala").click();
  });

  // Busca de ajustes: resultado e "Entenda a busca".
  await tentar("busca", async () => {
    const buscar = page.locator("[data-ajuste-buscar]:visible").first();
    await buscar.scrollIntoViewIfNeeded();
    await buscar.click();
    await page.waitForFunction(() => !document.querySelector("[data-ajuste-progresso]:not([hidden])"), null, { timeout: 300000 });
    await page.waitForTimeout(1000);
    const ver = page.locator("dialog[open] button", { hasText: /Ver resultado/ });
    if (await ver.count()) await ver.click();
    await page.waitForTimeout(800);
    const det = page.locator("details", { has: page.locator("summary", { hasText: "Entenda a busca" }) }).first();
    await det.evaluate((d) => (d.open = true));
    await page.waitForTimeout(400);
    await det.scrollIntoViewIfNeeded();
    await page.evaluate(() => scrollBy(0, -120));
    await page.evaluate(() => { const s = [...document.querySelectorAll("summary")].find((x) => /Entenda a busca/.test(x.textContent)); if (s) s.dataset.ajudaEntenda = ""; });
    await marcar(page, [{ sel: "[data-ajuda-entenda]", n: 1 }]);
    await foto(page, "entenda-a-busca");
  });
  await ctx.close();

  // Domingo fora dos dias permitidos e dados salvos.
  const ctx2 = await novoContexto();
  const p2 = await ctx2.newPage();
  await p2.goto(base + "/");
  await pronto(p2);
  await p2.locator("[data-company-card]").first().waitFor();
  await p2.locator("[data-company-card]").nth(3).click();
  await p2.locator("[data-open-draft]").first().click();
  await p2.waitForFunction(() => location.hash.startsWith("#sec-") && !document.querySelector("[aria-busy=true]"), null, { timeout: 30000 });
  await p2.waitForTimeout(800);
  await p2.locator('[data-etapa-link="sec-folgas"]').click();
  await p2.waitForTimeout(500);
  await p2.selectOption("#folga-tipo", "rotativa");
  const dom = p2.locator('#folga-dias-permitidos [data-day="0"][aria-pressed="true"]');
  if (await dom.count()) await dom.click();
  await p2.waitForTimeout(300);
  await p2.locator("#folga-dias-wrap").scrollIntoViewIfNeeded();
  await p2.evaluate(() => scrollBy(0, -120));
  await marcar(p2, [
    { sel: '#folga-dias-permitidos [data-day="0"]', n: 1 },
    { sel: "#folga-modelo-explicacao", n: 2 },
    { sel: "#domingos-config > p", n: 3 },
  ]);
  await foto(p2, "domingo-fora");

  // Dados: painel de salvamento e recuperação.
  await p2.evaluate(() => scrollTo(0, 0));
  await p2.locator("#btn-workspace-fab").click();
  await p2.waitForTimeout(500);
  await marcar(p2, [
    { sel: "#current-workspace [data-current-company]", n: 1 },
    { sel: "#current-workspace [data-current-status]", n: 2 },
    { sel: "#current-workspace [data-remote-save]", n: 3 },
  ]);
  await foto(p2, "dados-painel");
  await p2.locator("#current-workspace .workspace-minimize").click();
  await p2.locator("#btn-remote-workspace").click();
  await p2.locator("#remote-workspace[open]").waitFor();
  await p2.locator("#remote-workspace .workspace-recovery").evaluate((d) => (d.open = true));
  await p2.waitForTimeout(600);
  await marcar(p2, [
    { sel: "#remote-workspace [data-company-trigger]", n: 1 },
    { sel: "#remote-workspace [data-remote-draft]", n: 2 },
    { sel: "#remote-workspace [data-remote-restore]", n: 3 },
    { sel: "#remote-workspace [data-remote-import]", n: 4 },
  ]);
  await foto(p2, "dados-recuperacao");
  await ctx2.close();
}
