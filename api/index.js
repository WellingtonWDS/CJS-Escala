import { handleVercel } from "../server/vercel-adapter.js";
// Função única da Vercel: o rewrite do vercel.json manda todo /api/* para cá, e
// createRoutes escolhe a rota pelo caminho original (req.url). Uma função só mantém o
// projeto dentro do limite de funções do plano Hobby.
export default (req, res) =>
  handleVercel(req, res, new URL(req.url || "/api", "http://local").pathname);
