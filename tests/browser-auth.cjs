const assert = require("node:assert/strict");
const { pbkdf2Sync } = require("node:crypto");
const path = require("node:path");
const { chromium } = require("playwright");
(async () => {
  const { createDevServer } = await import("../scripts/serve.js");
  const { SESSION_MS } = await import("../server/auth.js");
  let now = Date.now();
  const env = {
    AUTH_SESSION_SECRET: "browser-test-secret-32-characters-long",
    AUTH_PASSWORD_HASH: pbkdf2Sync(
      "test-password",
      "cjs-escala-login-v1",
      210000,
      32,
      "sha256",
    ).toString("hex"),
  };
  const server = createDevServer({
    root: path.resolve(__dirname, "../dist"),
    env,
    now: () => now,
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
      : {}),
  });
  try {
    const context = await browser.newContext();
    await context.route("https://**/*", (route) =>
      route.request().url().includes("tailwind")
        ? route.fulfill({
            contentType: "text/javascript",
            body: "window.tailwind={};",
          })
        : route.abort(),
    );
    const page = await context.newPage();
    // Relógio controlado: a verificação ao voltar para a janela só consulta o servidor
    // se a última tiver mais de 1 minuto.
    await page.clock.install();
    await page.goto(base);
    await page.waitForURL("**/login.html?**");
    assert.equal(await page.locator("#password").count(), 1);
    // Chamada em destaque para a página pública do sistema.
    const conheca = page.locator("[data-login-sobre]");
    assert(await conheca.isVisible());
    assert.equal(await conheca.getAttribute("href"), "/sobre");
    assert.match(await conheca.innerText(), /Ainda não conhece o Reescala\?/);
    if (process.env.SHOT_LOGIN) await page.screenshot({ path: process.env.SHOT_LOGIN });
    assert.equal(await page.locator(".brand img").evaluate(async (el) => { await el.decode(); return el.naturalWidth > 0; }), true);
    for (const file of ["Reescala_original_transparente.png", "Reescala_branco_transparente.png", "Reescala_preto_fundo_branco.png"]) {
      const response = await context.request.get(base + "/logos/" + file, { maxRedirects: 0 });
      assert.equal(response.status(), 200);
      assert.match(response.headers()["content-type"], /image\/png/);
    }
    assert.equal(
      (
        await context.request.get(base + "/assets/js/app.js", {
          maxRedirects: 0,
        })
      ).status(),
      303,
    );
    assert.equal(
      (
        await context.request.get(
          base + "/assets/js/workers/ajustes-cobertura.js",
          { maxRedirects: 0 },
        )
      ).status(),
      303,
    );
    await page.locator("#password").fill("incorrect");
    await page.locator("#login-form button[type=submit]").click();
    await page.waitForFunction(() =>
      document
        .querySelector("#login-message")
        .textContent.includes("incorreta"),
    );
    await page.locator("#password").fill("test-password");
    await page.locator("#login-form button[type=submit]").click();
    await page.waitForURL(base + "/");
    await page.locator("#btn-sair").waitFor({ state: "visible" });
    await page.evaluate(() =>
      localStorage.setItem("auth-preserve-test", "preserved"),
    );
    const respostaWorker = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const worker = new Worker("/assets/js/workers/ajustes-cobertura.js", {
            type: "module",
          });
          worker.onmessage = (event) => {
            worker.terminate();
            resolve(event.data);
          };
          worker.onerror = () => {
            worker.terminate();
            reject(new Error("Worker autenticado não carregou"));
          };
          worker.postMessage({ config: {} });
        }),
    );
    assert.match(respostaWorker.erro, /Gere uma escala/);
    const cookies = await context.cookies();
    const session = cookies.find((c) => c.name === "cjs_session");
    assert.ok(session.httpOnly);
    await page.reload();
    await page.waitForFunction(
      () => document.documentElement.dataset.ready === "true",
    );
    await page.locator("#btn-sair").waitFor({ state: "visible" });
    assert.equal(
      (await context.request.get(base + "/assets/js/app.js")).status(),
      200,
    );
    assert(Math.abs(session.expires * 1000 - now - SESSION_MS) < 2000);
    // Indisponibilidade não é expiração; mantém o cookie e bloqueia a interface.
    const temporary = route => route.fulfill({status:503,contentType:"application/json",body:'{"error":"Indisponível"}'});
    await page.route("**/api/auth", temporary);
    await page.clock.fastForward(61_000);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    const interruption = page.getByRole("dialog", {name:"Verificação de acesso temporariamente indisponível"});
    await interruption.waitFor();
    assert.equal(new URL(page.url()).pathname, "/");
    assert.equal((await context.cookies()).find(c=>c.name==="cjs_session").value, session.value);
    await page.unroute("**/api/auth", temporary);
    await interruption.getByRole("button", {name:"Tentar novamente"}).click();
    await interruption.waitFor({state:"detached"});
    // Falha de rede na inicialização também permite recuperar sem novo login.
    const network = route => route.abort();
    await page.route("**/api/auth", network);
    await page.reload();
    await interruption.waitFor();
    await page.unroute("**/api/auth", network);
    await interruption.getByRole("button", {name:"Tentar novamente"}).click();
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
    assert.equal(new URL(page.url()).pathname, "/");
    now += SESSION_MS - 1000;
    assert.equal((await context.request.get(base + "/api/auth")).status(), 200);
    now += 1000;
    await page.clock.fastForward(61_000);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.waitForURL("**/login.html?expired=1**");
    assert.equal(
      (
        await context.request.get(base + "/assets/js/app.js", {
          maxRedirects: 0,
        })
      ).status(),
      303,
    );
    assert.equal(
      await page.evaluate(() => localStorage.getItem("auth-preserve-test")),
      "preserved",
    );
    await page.locator("#password").fill("test-password");
    await page.locator("#login-form button[type=submit]").click();
    await page.waitForURL(base + "/");
    await page.locator("#btn-sair").waitFor({ state: "visible" });
    // Verificação de sessão econômica: aba visível consulta no máximo a cada 5 min,
    // aba escondida não consulta, e o retorno à janela só consulta após 1 min.
    const verificacoes = [];
    const contar = (r) => { if (r.method() === "GET" && new URL(r.url()).pathname === "/api/auth") verificacoes.push(r.url()); };
    page.on("request", contar);
    await page.clock.fastForward(4 * 60_000);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    assert.equal(verificacoes.length, 0, "sem consulta antes de 5 min, nem no foco logo após uma consulta");
    await page.clock.fastForward(61_000);
    await page.waitForTimeout(100);
    assert.equal(verificacoes.length, 1, "uma consulta depois de 5 min");
    await page.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, get: () => true }));
    await page.clock.fastForward(20 * 60_000);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForTimeout(100);
    assert.equal(verificacoes.length, 1, "aba escondida não consulta");
    await page.evaluate(() => delete document.hidden);
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.waitForTimeout(100);
    assert.equal(verificacoes.length, 2, "ao voltar para a aba, consulta uma vez");
    page.off("request", contar);
    // Sair em uma aba encerra as outras abertas, sem esperar a próxima verificação.
    const outra = await context.newPage();
    await outra.goto(base);
    await outra.waitForFunction(() => document.documentElement.dataset.ready === "true");
    await page.locator("#btn-sair").click();
    await page.waitForURL("**/login.html?**");
    await outra.waitForURL("**/login.html?**");
    assert.ok(!new URL(outra.url()).searchParams.has("expired"), "saída, não expiração");
    await outra.close();
    assert.ok(!(await context.cookies()).some((c) => c.name === "cjs_session"));
    // Timer blocks an open tab without requiring another request or interaction.
    await page.locator("#password").fill("test-password");
    await page.locator("#login-form button[type=submit]").click();
    await page.waitForURL(base + "/");
    await page.locator("#btn-sair").waitFor({ state: "visible" });
    await page.clock.fastForward(SESSION_MS + 1);
    await page.waitForURL("**/login.html?expired=1**");
    console.log(
      "Login: senha, proteção de recursos, persistência, expiração no servidor e na aba aberta e saída — OK",
    );
    await context.close();
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
