const { test } = require("node:test");
const assert = require("node:assert/strict");

test("adaptador Vercel informa modo e diagnostica falhas sem expor segredos", async () => {
  const { handleVercel } = await import("../server/vercel-adapter.js");
  const names = ["APP_ORIGIN", "AUTH_MODE", "AUTH_SESSION_SECRET"];
  const previous = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  const originalError = console.error;
  const logs = [];
  const response = () => ({
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = body; },
  });
  try {
    process.env.APP_ORIGIN = "https://app.example";
    process.env.AUTH_SESSION_SECRET = "test-only-cookie-secret-with-enough-characters";
    console.error = (...args) => logs.push(args);
    for (const mode of ["shared", "n8n"]) {
      process.env.AUTH_MODE = mode;
      const res = response();
      await handleVercel({ method: "GET", url: "/api/auth?config=1", headers: { host: "app.example" } }, res, "/api/auth");
      assert.equal(res.statusCode, 200);
      assert.deepEqual(JSON.parse(res.body), { mode });
    }
    process.env.APP_ORIGIN = "invalid-origin-sensitive-value";
    const res = response();
    await handleVercel({ method: "GET", url: "/api/auth?config=1", headers: {} }, res, "/api/auth");
    assert.equal(res.statusCode, 503);
    assert.equal(res.body, "Serviço indisponível.");
    assert.deepEqual(logs, [["CJS_API_FAILURE", { route: "/api/auth", stage: "request-url" }]]);
    assert.ok(!JSON.stringify(logs).includes(process.env.APP_ORIGIN));
  } finally {
    console.error = originalError;
    for (const name of names) {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    }
  }
});

test("Vercel: uma função só em api/, com rewrite de /api/* e roteamento pelo caminho original", async (t) => {
  const fs = require("node:fs"), path = require("node:path");
  const raiz = path.join(__dirname, "..");
  assert.deepEqual(fs.readdirSync(path.join(raiz, "api")), ["index.js"], "o plano Hobby limita o número de funções");
  const vercel = JSON.parse(fs.readFileSync(path.join(raiz, "vercel.json"), "utf8"));
  assert.deepEqual(vercel.rewrites, [{ source: "/api/:rota*", destination: "/api" }]);
  const { default: handler } = await import("../api/index.js");
  const antes = { APP_ORIGIN: process.env.APP_ORIGIN, AUTH_SESSION_SECRET: process.env.AUTH_SESSION_SECRET };
  process.env.APP_ORIGIN = "https://app.example";
  process.env.AUTH_SESSION_SECRET = "test-only-cookie-secret-with-enough-characters";
  t.after(() => { for (const [k, v] of Object.entries(antes)) if (v === undefined) delete process.env[k]; else process.env[k] = v; });
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end(b) { this.body = b; } };
  await handler({ method: "GET", url: "/api/auth?config=1", headers: { host: "app.example" } }, res);
  assert.equal(res.statusCode, 200);
  assert.ok(JSON.parse(res.body).mode);
  const nada = { headers: {}, setHeader() {}, end(b) { this.body = b; } };
  await handler({ method: "GET", url: "/api/inexistente", headers: { host: "app.example" } }, nada);
  assert.equal(nada.statusCode, 404);
});
