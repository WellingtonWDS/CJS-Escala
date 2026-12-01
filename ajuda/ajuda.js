import { MODULOS } from "./conteudo.js";

// Índice lateral + rotas por hash: #/ (início), #/modulo, #/modulo/assunto.
const indice = document.getElementById("ajuda-indice");
const conteudo = document.getElementById("conteudo");
const busca = document.getElementById("ajuda-busca");

const assuntos = MODULOS.flatMap((modulo) =>
  modulo.assuntos.map(([id, titulo, resumo, pronto]) => ({ modulo, id, titulo, resumo, pronto: !!pronto })),
);
const href = (modulo, assunto) => `#/${modulo}${assunto ? `/${assunto}` : ""}`;
const esc = (texto) =>
  String(texto).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const normalizar = (texto) => texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function montarIndice(filtro = "") {
  const termo = normalizar(filtro.trim());
  const { modulo: atualModulo, assunto: atualAssunto } = rota();
  const blocos = MODULOS.map((modulo) => {
    const itens = modulo.assuntos.filter(
      ([, titulo, resumo]) => !termo || normalizar(`${modulo.titulo} ${titulo} ${resumo}`).includes(termo),
    );
    if (!itens.length) return "";
    const aberto = termo || modulo.id === atualModulo;
    return `<details class="ajuda-modulo" data-ajuda-modulo="${modulo.id}"${aberto ? " open" : ""}>
      <summary>${esc(modulo.titulo)}</summary>
      <ul>${itens
        .map(
          ([id, titulo]) =>
            `<li><a href="${href(modulo.id, id)}"${modulo.id === atualModulo && id === atualAssunto ? ' aria-current="page"' : ""}>${esc(titulo)}</a></li>`,
        )
        .join("")}</ul>
    </details>`;
  }).join("");
  indice.innerHTML = blocos || '<p class="ajuda-vazio">Nenhum assunto encontrado.</p>';
}

function rota() {
  const [, modulo = "", assunto = ""] = window.location.hash.replace(/^#/, "").split("/");
  return { modulo, assunto };
}

function inicio() {
  document.title = "Central de Soluções · Reescala";
  return `<h1>Central de Soluções</h1>
    <p class="ajuda-intro">Passo a passo detalhado, com imagens, de cada etapa do Reescala: do cadastro da equipe à proposta 5×2 e aos documentos. Escolha um módulo ou busque um assunto.</p>
    <div class="ajuda-grade">${MODULOS.map(
      (modulo) => `<a class="ajuda-cartao" data-ajuda-cartao href="${href(modulo.id)}">
        <strong>${esc(modulo.titulo)}</strong><span>${esc(modulo.descricao)}</span>
        <small>${modulo.assuntos.length} assuntos</small></a>`,
    ).join("")}</div>`;
}

function paginaModulo(modulo) {
  document.title = `${modulo.titulo} · Central de Soluções`;
  return `<nav class="ajuda-trilha" aria-label="Trilha"><a href="#/">Central de Soluções</a><span aria-hidden="true">›</span><span>${esc(modulo.titulo)}</span></nav>
    <h1>${esc(modulo.titulo)}</h1><p class="ajuda-intro">${esc(modulo.descricao)}</p>
    <ul class="ajuda-lista">${modulo.assuntos
      .map(
        ([id, titulo, resumo]) =>
          `<li><a class="ajuda-cartao" href="${href(modulo.id, id)}"><strong>${esc(titulo)}</strong><span>${esc(resumo)}</span></a></li>`,
      )
      .join("")}</ul>`;
}

function paginaAssunto(item) {
  document.title = `${item.titulo} · Central de Soluções`;
  const posicao = assuntos.indexOf(item);
  const anterior = assuntos[posicao - 1],
    proximo = assuntos[posicao + 1];
  const link = (alvo, rotulo) =>
    alvo ? `<a href="${href(alvo.modulo.id, alvo.id)}">${rotulo}<br><strong>${esc(alvo.titulo)}</strong></a>` : "";
  return `<nav class="ajuda-trilha" aria-label="Trilha"><a href="#/">Central de Soluções</a><span aria-hidden="true">›</span><a href="${href(item.modulo.id)}">${esc(item.modulo.titulo)}</a><span aria-hidden="true">›</span><span>${esc(item.titulo)}</span></nav>
    <article data-ajuda-assunto="${item.modulo.id}/${item.id}">
      <h1>${esc(item.titulo)}</h1>
      <p class="ajuda-intro">${esc(item.resumo)}</p>
      <div class="ajuda-construcao" data-em-construcao>
        <span class="ajuda-selo">🚧 Em construção</span>
        <p>Esta página ainda está sendo escrita e vai trazer o passo a passo com imagens. Enquanto isso, use o tutorial guiado do sistema (botão Tutorial, na etapa de preenchimento) ou fale com o suporte do seu escritório.</p>
      </div>
    </article>
    <nav class="ajuda-vizinhos" aria-label="Navegação entre assuntos">${link(anterior, "← Anterior")}${link(proximo, "Próximo →")}</nav>`;
}

function render() {
  const { modulo: idModulo, assunto: idAssunto } = rota();
  const modulo = MODULOS.find((m) => m.id === idModulo);
  const item = modulo && assuntos.find((a) => a.modulo === modulo && a.id === idAssunto);
  if (idModulo && !modulo) conteudo.innerHTML = `<h1>Página não encontrada</h1><p><a href="#/">Voltar ao início da Central de Soluções</a></p>`;
  else if (item) conteudo.innerHTML = paginaAssunto(item);
  else if (modulo) conteudo.innerHTML = paginaModulo(modulo);
  else conteudo.innerHTML = inicio();
  montarIndice(busca.value);
  if (window.location.hash) {
    conteudo.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

busca.addEventListener("input", () => montarIndice(busca.value));
window.addEventListener("hashchange", render);
render();
