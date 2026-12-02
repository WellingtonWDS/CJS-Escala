/* Exportação do preenchimento para análise do suporte (somente Admin).
 * Gera um JSON com o estado completo do preenchimento — o mesmo formato salvo pelo
 * sistema — para reproduzir exatamente o cenário (gerar a proposta, buscar ajustes,
 * testar alterações). Por padrão é anonimizado: nomes, empresa, CNPJ, endereço e
 * documentos são trocados ou removidos, sem mudar nada que afete o cálculo. */
import { closeDialog } from "./motion.js";
import { VERSAO_REGRAS } from "../domain/ec141.js";

export const FORMATO_SUPORTE = "reescala-preenchimento";
const CHAVES_PESSOAIS = new Set(["ctps", "serie", "cpf", "pis", "rg", "matricula", "linhasOriginais", "email", "telefone"]);

/** Cópia do estado com dados pessoais trocados por fictícios. Mantém funções, cargas,
 * sexo, horários, datas (admissão, férias) e regras — tudo que o cálculo usa. */
export function anonimizarEstado(estado) {
  const copia = structuredClone(estado);
  const trocas = new Map();
  (copia.colaboradores || []).forEach((c, i) => {
    const nome = String(c.nome || "").trim();
    if (nome && !trocas.has(nome)) trocas.set(nome, `Colaborador ${String(i + 1).padStart(2, "0")}`);
  });
  const empresa = copia.empresaDominio || {};
  if (String(empresa.nome || "").trim()) trocas.set(String(empresa.nome).trim(), "Empresa Exemplo");
  const cnpjs = [empresa.cnpj, copia.empresaCnpj].filter(Boolean).map(String);
  // Substitui primeiro os textos mais longos (um nome pode conter outro).
  const ordem = [...trocas.keys()].sort((a, b) => b.length - a.length);
  const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Só a palavra inteira: um nome curto não altera outra palavra que o contenha.
  const padroes = ordem.map((original) => [new RegExp(`(?<![\\p{L}\\p{N}])${escapar(original)}(?![\\p{L}\\p{N}])`, "gu"), trocas.get(original)]);
  const limpar = (texto) => {
    let t = texto;
    for (const [padrao, novo] of padroes) t = t.replace(padrao, novo);
    for (const cnpj of cnpjs) {
      const digitos = cnpj.replace(/\D/g, "");
      if (digitos.length >= 8) t = t.split(cnpj).join("00.000.000/0000-00").split(digitos).join("00000000000000");
    }
    return t;
  };
  const percorrer = (valor, chave = "") => {
    if (typeof valor === "string") return limpar(valor);
    if (Array.isArray(valor)) return valor.map((v) => percorrer(v));
    if (valor && typeof valor === "object") {
      const saida = {};
      for (const [k, v] of Object.entries(valor)) {
        if (CHAVES_PESSOAIS.has(k)) continue;
        if (k === "codigo" && chave === "quadroDominio") continue;
        if (k === "endereco" && chave === "empresaDominio") { saida[k] = ""; continue; }
        if (k === "cnpj" && chave === "empresaDominio") { saida[k] = "00000000000000"; continue; }
        saida[k] = percorrer(v, k);
      }
      return saida;
    }
    return valor;
  };
  return percorrer(copia);
}

/** Pacote exportado: cabeçalho de contexto + estado. */
export function montarExportacao(estado, { anonimizar = true, incluirResultados = true, contexto = {}, agora = new Date() } = {}) {
  let base = structuredClone(estado);
  if (!incluirResultados) { base.escalaGerada = null; base.conversao = null; }
  if (anonimizar) base = anonimizarEstado(base);
  return {
    formato: FORMATO_SUPORTE,
    versaoFormato: 1,
    exportadoEm: agora.toISOString(),
    versaoRegras: VERSAO_REGRAS,
    anonimizado: !!anonimizar,
    incluiResultados: !!incluirResultados,
    contexto: {
      modelo: base.modeloEscala || "dinamica",
      periodoAtual: `${base.ano}-${String((base.mes ?? 0) + 1).padStart(2, "0")}`,
      destinoProposta: base.destinoConversao || null,
      colaboradores: (base.colaboradores || []).length,
      funcoes: [...new Set((base.colaboradores || []).map((c) => c.cargo).filter(Boolean))],
      ...(anonimizar ? {} : contexto),
    },
    estado: base,
  };
}

export function nomeArquivoSuporte(pacote) {
  const data = pacote.exportadoEm.slice(0, 10);
  return `reescala-suporte-${pacote.anonimizado ? "anonimizado" : "completo"}-${data}.json`;
}

function perguntarOpcoes(document) {
  return new Promise((resolve) => {
    const anterior = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "app-dialog replicar-dialog no-print";
    dialog.dataset.exportarSuporte = "";
    dialog.setAttribute("aria-labelledby", "exportar-suporte-titulo");
    dialog.innerHTML = `<form method="dialog"><header><span class="app-dialog-symbol" aria-hidden="true">⇩</span><h2 id="exportar-suporte-titulo">Exportar para o suporte</h2></header>
      <p>Gera um arquivo JSON com todo o preenchimento aberto (colaboradores, jornada, folgas, cobertura, regras e, se quiser, a escala gerada e a proposta) para análise de um cenário específico.</p>
      <fieldset class="replicar-escopo"><legend>Opções</legend>
        <label><input type="checkbox" data-exp-anonimizar checked> Anonimizar (recomendado): troca nomes, empresa e CNPJ por fictícios e remove CTPS, série, código e endereço. Não altera horários, funções, cargas, datas nem regras.</label>
        <label><input type="checkbox" data-exp-resultados checked> Incluir a escala gerada e a proposta atual</label>
      </fieldset>
      <p class="replicar-nota" data-exp-aviso></p>
      <div class="app-dialog-actions"><button type="button" data-exp-cancelar>Cancelar</button><button type="submit" data-dialog-accept data-exp-baixar>Baixar arquivo</button></div></form>`;
    const aviso = dialog.querySelector("[data-exp-aviso]"), anon = dialog.querySelector("[data-exp-anonimizar]");
    const atualizar = () => { aviso.textContent = anon.checked ? "" : "Sem anonimizar, o arquivo contém dados pessoais reais dos colaboradores. Compartilhe só se for necessário e com segurança (LGPD)."; aviso.className = `replicar-nota${anon.checked ? "" : " text-fintria-vermelho"}`; };
    anon.addEventListener("change", atualizar);
    atualizar();
    let terminou = false;
    const fim = async (valor) => {
      if (terminou) return;
      terminou = true;
      await closeDialog(dialog, { remove: true });
      if (anterior?.isConnected) anterior.focus({ preventScroll: true });
      resolve(valor);
    };
    dialog.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      fim({ anonimizar: anon.checked, incluirResultados: dialog.querySelector("[data-exp-resultados]").checked });
    });
    dialog.querySelector("[data-exp-cancelar]").addEventListener("click", () => fim(null));
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); fim(null); });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector("[data-exp-baixar]").focus({ preventScroll: true });
  });
}

/** Botão no cabeçalho, só para o Admin. */
export function initExportarSuporte({ document, window, app, session, contexto = () => ({}) }) {
  const botao = document.getElementById("btn-exportar-suporte");
  if (!botao) return;
  const admin = session?.user?.role === "admin";
  botao.hidden = !admin;
  if (!admin) return;
  botao.onclick = async () => {
    const opcoes = await perguntarOpcoes(document);
    if (!opcoes) return;
    const pacote = montarExportacao(app.state, { ...opcoes, contexto: contexto() });
    const url = window.URL.createObjectURL(new window.Blob([JSON.stringify(pacote, null, 1)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nomeArquivoSuporte(pacote);
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(url), 10000);
  };
}
