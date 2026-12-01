const assert = require("node:assert/strict");
module.exports = async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  try {
    const page = await ctx.newPage(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    // Página pública de consulta.
    await page.goto(new URL("/termos", baseURL).href);
    assert.match(await page.locator("h1").innerText(), /Termos de Uso e Privacidade/);
    for (const trecho of [/Ferramenta de apoio/, /Responsabilidade do usuário/, /modelos de referência/, /12 \(doze\) meses/, /Aceite registrado|aceite dos termos fica registrado/i, /LGPD/, /operadora/, /Direitos dos titulares/])
      assert.match(await page.locator("main").innerText(), trecho);
    assert.equal(await page.locator("[data-termos-versao]").getAttribute("data-termos-versao"), "2026-12-01");
    // Link no login.
    await page.goto(new URL("/login.html", baseURL).href);
    assert.equal(await page.locator("[data-link-termos]").getAttribute("href"), "/termos");
    // Aceite no primeiro acesso (servidor simulado).
    await page.goto(baseURL);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    assert.equal(await page.locator("[data-link-termos]").getAttribute("href"), "/termos");
    const resultado = page.evaluate(async () => {
      const { exigirAceiteTermos, TERMOS_VERSAO } = await import("/assets/js/ui/aceite-termos.js");
      window.__chamadas = [];
      const fetchImpl = async (url, o = {}) => {
        window.__chamadas.push({ url, body: o.body ? JSON.parse(o.body) : null });
        if (o.method === "POST") return Response.json({ ok: true, version: TERMOS_VERSAO, acceptedAt: "2026-12-01T12:00:00Z" });
        return Response.json({ version: TERMOS_VERSAO, accepted: false });
      };
      return exigirAceiteTermos({ document, window, fetchImpl });
    });
    const modal = page.locator('dialog[data-termos-aceite][open]');
    await modal.waitFor();
    assert.match(await modal.innerText(), /Ferramenta de apoio[\s\S]*Limitação de responsabilidade[\s\S]*Aceite registrado/);
    assert.equal(await modal.locator("[data-termos-completos]").getAttribute("href"), "/termos");
    assert.equal(await modal.locator("[data-termos-aceitar]").isDisabled(), true);
    await page.keyboard.press("Escape");
    assert.equal(await modal.isVisible(), true, "não fecha sem aceitar");
    await modal.locator("[data-termos-li]").check();
    await modal.locator("[data-termos-aceitar]").click();
    assert.deepEqual(await resultado, { exigido: true, aceito: true, acceptedAt: "2026-12-01T12:00:00Z" });
    const chamadas = await page.evaluate(() => window.__chamadas);
    assert.match(chamadas[0].url, /\/api\/account\?termos=2026-12-01/);
    assert.deepEqual(chamadas[1].body, { action: "acceptTerms", version: "2026-12-01" });
    // Já aceito ou banco sem a migração: não mostra o modal.
    for (const resposta of [{ accepted: true }, null]) {
      const r = await page.evaluate(async (resp) => {
        const { exigirAceiteTermos } = await import("/assets/js/ui/aceite-termos.js");
        return exigirAceiteTermos({ document, window, fetchImpl: async () => (resp ? Response.json(resp) : new Response("{}", { status: 501 })) });
      }, resposta);
      assert.equal(r.exigido, false);
    }
    assert.equal(await page.locator("dialog[data-termos-aceite]").count(), 0);
    assert.deepEqual(errors, []);
    console.log("OK: Termos de Uso e Privacidade públicos, links no login e no sistema, aceite obrigatório no primeiro acesso e registro da versão");
  } finally {
    await ctx.close();
  }
};
