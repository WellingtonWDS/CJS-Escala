import { createRoutes } from "../server/routes.js";
import { randomBytes } from "node:crypto";
import { guard, SESSION_MS } from "../server/auth.js";
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".webp": "image/webp",
};
const developmentEnv = {
  ...process.env,
  AUTH_SESSION_SECRET:
    process.env.AUTH_SESSION_SECRET || randomBytes(32).toString("hex"),
};
export function createDevServer({
  root = projectRoot,
  auth = true,
  env = developmentEnv,
  now = Date.now,
  fetchImpl = fetch,
} = {}) {
  const routes = createRoutes({ env, now, fetchImpl });
  return createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
      const incoming = new URL(req.url, "http://local");
      const requestUrl = new URL(
        env.APP_ORIGIN || `http://${req.headers.host}`,
      );
      requestUrl.pathname = incoming.pathname;
      requestUrl.search = incoming.search;
      const webRequest = new Request(requestUrl, {
        method: req.method,
        headers: req.headers,
        ...(req.method === "POST"
          ? {
              body: await new Promise((resolve, reject) => {
                const chunks = [];
                let size = 0,
                  rejected = false;
                req.on("data", (chunk) => {
                  if (rejected) return;
                  size += chunk.length;
                  if (
                    size > (pathname === "/api/persistence" ? 1100000 : pathname === "/api/diagnostics" ? 200000 : 4096)
                  ) {
                    rejected = true;
                    chunks.length = 0;
                    reject(
                      Object.assign(new Error("Body too large"), {
                        status: 413,
                      }),
                    );
                  } else chunks.push(chunk);
                });
                req.on("end", () => resolve(Buffer.concat(chunks)));
                req.on("error", reject);
              }),
            }
          : {}),
      });
      let response;
      if (pathname === "/api/auth") {
        response = auth
          ? await routes(webRequest)
          : new Response(
              JSON.stringify({
                expiresAt: now() + SESSION_MS,
                serverNow: now(),
              }),
              { headers: { "Content-Type": "application/json" } },
            );
      } else if (
        ["/api/persistence", "/api/admin", "/api/companies", "/api/diagnostics"].includes(pathname)
      )
        response = await routes(webRequest);
      else if (auth) response = await guard(webRequest, env, now());
      if (response) {
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
        return;
      }
      if (
        !["/", "/index.html", "/login.html", "/redefinir-senha.html", "/confirmar-email.html", "/admin.html"].includes(
          pathname,
        ) &&
        !pathname.startsWith("/assets/") &&
        !pathname.startsWith("/logos/") &&
        pathname !== "/sobre" &&
        !pathname.startsWith("/sobre/") &&
        pathname !== "/termos" &&
        !pathname.startsWith("/termos/") &&
        pathname !== "/ajuda" &&
        !pathname.startsWith("/ajuda/") &&
        pathname !== "/admin" &&
        !pathname.startsWith("/admin/")
      ) {
        res.writeHead(404).end("Not found");
        return;
      }
      let file = resolve(
        root,
        "." + (pathname === "/" ? "/index.html" : pathname),
      );
      if (
        !file.startsWith(resolve(root) + sep) ||
        pathname.split("/").some((part) => part.startsWith("."))
      ) {
        res.writeHead(403).end("Forbidden");
        return;
      }
      if (
        resolve(root) === resolve(projectRoot) &&
        pathname === "/assets/vendor/xlsx.mjs"
      )
        file = resolve(projectRoot, "node_modules/@e965/xlsx/xlsx.mjs");
      // Leitor de PDF (importação SCI), servido do pacote como no build.
      if (resolve(root) === resolve(projectRoot) &&
          ["/assets/vendor/pdf.min.mjs", "/assets/vendor/pdf.worker.min.mjs"].includes(pathname))
        file = resolve(projectRoot, "node_modules/pdfjs-dist/build", pathname.split("/").pop());
      // Pasta pública (ex.: /sobre) abre o index.html correspondente.
      if ((await stat(file).catch(() => null))?.isDirectory()) file = resolve(file, "index.html");
      if (!(await stat(file)).isFile()) {
        res.writeHead(404).end("Not found");
        return;
      }
      res.writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
        "Cache-Control": "no-store",
      });
      res.end(await readFile(file));
    } catch (error) {
      if (!res.headersSent)
        res
          .writeHead(error.status === 413 ? 413 : 404)
          .end(error.status === 413 ? "Requisição muito grande." : "Not found");
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3000);
  createDevServer().listen(port, "127.0.0.1", () =>
    console.log(`Servidor de desenvolvimento na porta ${port}`),
  );
}
