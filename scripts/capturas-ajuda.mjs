// Gera os prints da Central de Soluções (ajuda/img/...) com dados 100% fictícios.
// Uso: npm run build && node scripts/capturas-ajuda.mjs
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
const saida = join(raiz, "ajuda/img/primeiros-passos");
await mkdir(saida, { recursive: true });

const USUARIO = { id: "10000000-0000-4000-8000-000000000001", name: "Ana Exemplo", role: "manager", email: "ana@escritorio-exemplo.com.br" };
const ESCRITORIO = { id: "20000000-0000-4000-8000-000000000001", name: "Escritório Contábil Exemplo" };
const empresas = criarCenariosSegmentos().map((e) => ({ ...e, name: e.name.replace(" — DEMO FICTÍCIA", " Exemplo Ltda") }));
const atualizado = "2026-11-28T14:30:00-03:00";

function rotas(context, { termosAceitos = true } = {}) {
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
        const offices = [{ ...ESCRITORIO, canCreate: true }];
        const companies = empresas.map((e) => ({
          id: e.id, officeId: ESCRITORIO.id, name: e.name, cnpj: e.cnpj, drafts: e.drafts.length,
          latest: { employees: e.drafts[0].state.colaboradores.length, updatedAt: atualizado, updatedBy: USUARIO.name, hasResult: false },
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
        return json({ plan: { name: "Escritório", limited: true, used: 4, capacity: 10, free: 6, renewsAt: "2027-01-01" } });
      case "/api/diagnostics":
        return json([]);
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
const browser = await chromium.launch({ args: ["--lang=pt-BR"], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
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
} finally {
  await browser.close();
  servidor.close();
}
