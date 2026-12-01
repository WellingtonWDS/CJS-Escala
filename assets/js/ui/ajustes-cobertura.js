import { descricaoFuncoes } from "../shared/funcoes-horarios.js";
import { renderExplicacaoBusca } from "./explicacao-busca.js";
import { DIAS_SEMANA } from "../config/regras-jornada.js";
import {
  aplicarAjustesCobertura,
  desfazerAjustesCobertura,
  assinaturaAjustes,
} from "../domain/ajustes-cobertura.js";
import { escapeHtml } from "../shared/formatacao.js";
import {
  fmtHoras,
  horarioComDia,
  dateFromKey,
  formatDateBR,
} from "../domain/datas-horas.js";

export function createAjustesCoberturaUI({
  state,
  storage,
  env,
  containerId,
  renderEscalaGerada,
  onEscalaChange,
  permitido = () => true,
}) {
  let worker = null,
    plano = null;
  const id = `${containerId}-ajustes`;
  const elemento = () => env.document.getElementById(id);
  const campo = (nome) => elemento()?.querySelector(`[data-ajuste-${nome}]`);
  function parar() {
    worker?.terminate();
    worker = null;
  }
  function terminarBusca() {
    parar();
    if (campo("buscar")) {
      campo("buscar").disabled = false;
      campo("cancelar").hidden = true;
      campo("progresso").hidden = true;
      elemento().removeAttribute("aria-busy");
    }
  }
  async function informarErro(texto, raiz = elemento()) {
    if (elemento() !== raiz) return;
    await env.alert(texto, { title: "Busca de ajustes de cobertura", confirmText: "Entendi" });
    if (elemento() === raiz) mensagem(texto);
  }
  function renderPainel() {
    parar();
    plano = null;
    // O painel pode ter sido movido para fora da grade (faixa de ações da proposta):
    // remove a versão anterior para não haver dois elementos com o mesmo id.
    elemento()?.remove?.();
    if (!state.coberturaAtiva) return state.modeloEscala !== "fixa" ? "" : `<section id="${id}" class="border border-slate-200 rounded-lg p-4 mb-4 bg-slate-50"><h3 class="font-display font-semibold text-fintria-navy">Readequar escala · ajustes de cobertura</h3><p class="text-sm text-slate-600 my-3">Ative a Cobertura operacional e informe os horários e o mínimo de pessoas por função para buscar sugestões para o padrão fixo.</p><div class="flex flex-wrap gap-2"><button type="button" data-ajuste-buscar disabled class="px-4 py-2 rounded-md border text-sm">Buscar ajustes de cobertura</button><button type="button" data-ajuste-configurar class="px-4 py-2 rounded-md border border-slate-300 text-sm">Configurar cobertura operacional</button></div></section>`;
    const registro = state.escalaGerada?.ajustesCobertura;
    const podeDesfazer =
      registro?.assinaturaDepois === assinaturaAjustes(state);
    return `<section id="${id}" class="border border-slate-200 rounded-lg p-4 mb-4 bg-slate-50"><h3 class="font-display font-semibold text-fintria-navy mb-2">Readequar escala · ajustes de cobertura</h3><p class="ajustes-resumo text-sm text-slate-600 mb-3">Busca trocas de folga, ajustes de entrada e saída, intervalos e funções para reduzir as lacunas. Mantém o padrão de horário de cada colaborador no mês. Nada é aplicado sem a sua confirmação.</p><div class="flex flex-wrap gap-2"><button type="button" data-ajuste-buscar class="px-4 py-2 bg-fintria-navy text-white font-semibold rounded-md text-sm">Buscar ajustes de cobertura</button><button type="button" data-ajuste-cancelar hidden class="px-3 py-2 border border-slate-300 rounded-md text-sm">Cancelar busca</button><button type="button" data-ajuste-desfazer ${podeDesfazer ? "" : "disabled"} class="px-3 py-2 border border-slate-300 rounded-md text-sm disabled:opacity-50">Desfazer último ajuste</button></div><details class="ajustes-como text-sm text-slate-600 mt-3"><summary>Como funciona a busca</summary><p class="mt-2">Busque trocas de folga na mesma semana, ajustes de entrada/saída, redistribuição dos intervalos e realocação para funções habilitadas. Confira horários e intervalos antes de aplicar. A busca preserva os dias de trabalho, pode completar o saldo semanal autorizado por rateio, respeita restrições e descanso e preserva dias editados manualmente. Ao ajustar a proposta 5×2, a escala de origem é preservada. A busca combina sequências de mudanças que podem não melhorar a cobertura isoladamente.</p><p class="mt-2">Padrão de horário: uma mudança de entrada, saída ou intervalo vale para todos os dias em que o colaborador tem o mesmo horário no mês (na escala fixa, para o mesmo dia em todas as semanas). A busca não deixa horários diferentes de um dia para outro da mesma semana; em outro mês, a proposta pode ter outro horário.</p></details><div data-ajuste-progresso data-loading-progresso hidden class="mt-3 rounded-md border border-slate-200 bg-white p-3"><div class="flex items-center gap-2 text-sm"><span class="ajuste-spinner" aria-hidden="true"></span><span data-ajuste-contador>Preparando a busca…</span></div><progress data-ajuste-barra aria-label="Alternativas avaliadas no limite da busca" value="0" max="600" class="w-full mt-2"></progress></div><p data-ajuste-mensagem role="status" aria-live="polite" class="text-sm text-slate-600 mt-3">${registro ? `Último ajuste aplicado: ${fmtHoras((registro.antes.minutosFaltantes - registro.depois.minutosFaltantes) / 60)} horas-pessoa de lacunas reduzidas.${podeDesfazer ? "" : " Houve alterações posteriores; desfazer está indisponível."}` : ""}</p><div data-ajuste-previa>${registro?.diagnosticoBusca ? recolhivel("Registro da última busca aplicada", `<p class="text-sm text-slate-600 mt-3">${podeDesfazer ? "Retrata os dados avaliados naquela busca." : "A escala mudou desde então; estes detalhes são históricos. Faça nova busca para analisar a configuração atual."}</p>${renderExplicacaoBusca(registro)}`) : ""}</div></section>`;
  }
  function checar() {
    if (!permitido())
      throw new Error(
        "A proposta está desatualizada. Gere novamente antes de buscar ou aplicar ajustes.",
      );
  }
  function mensagem(texto) {
    if (campo("mensagem")) campo("mensagem").textContent = texto;
  }
  function salvar() {
    onEscalaChange();
    const salvo = storage.saveState();
    renderEscalaGerada();
    const foco = campo("desfazer")?.disabled
      ? campo("buscar")
      : campo("desfazer");
    foco?.focus({ preventScroll: true });
    if (salvo === false)
      mensagem(
        "Ajuste aplicado nesta aba, mas não foi possível salvar no navegador. Exporte antes de sair.",
      );
  }
  function descricao(c, d) {
    if (!["T", "FE"].includes(d.status))
      return d.status === "F" ? "Folga" : d.status;
    return `${horarioComDia(d.entradaMin)}–${horarioComDia(d.saidaMin)} · ${descricaoFuncoes(c, d)} · ${fmtHoras(d.horas)} de trabalho${d.intervaloMin ? ` · intervalo ${horarioComDia(d.intervaloInicioMin)}–${horarioComDia(d.intervaloFimMin)}` : ""}`;
  }
  const avaliadas = () => plano.tentativas + (plano.otimizacao?.avaliadas || 0);
  const limitesHtml = () => plano.limitesCobertura?.explicacoes?.length
    ? `<section class="diagnostico-detalhes border border-slate-200 rounded-md p-3 mt-3 bg-white" data-limites-cobertura><h4 class="font-semibold text-fintria-navy mb-1">${plano.limitesCobertura.comprovado ? "Por que estes horários não podem ser cobertos" : "Lacunas restantes"}</h4>${plano.limitesCobertura.explicacoes.map((t) => `<p class="text-sm text-slate-600 mt-1">${escapeHtml(t)}</p>`).join("")}</section>`
    : "";
  function resumoBusca() {
    const reducao =
      (plano.antes.minutosFaltantes - plano.depois.minutosFaltantes) / 60;
    const rateio = Math.max(0,(plano.deficitAntesMin || 0)-(plano.deficitDepoisMin || 0));
    if(plano.alteracoes.length) return `Sugestão encontrada: redução de ${fmtHoras(reducao)} horas-pessoa descobertas.${rateio ? ` Rateio: ${fmtHoras(rateio/60)} de saldo contratual distribuídas.` : ""} ${fmtHoras(plano.depois.minutosFaltantes/60)} continuam sem cobertura. Confira as alterações antes de aplicar.`;
    if(!plano.antes.minutosFaltantes && !plano.deficitAntesMin) return "As faixas cadastradas já estão cobertas e a carga das semanas completas está atendida. Nenhum ajuste necessário.";
    if(plano.limitesCobertura?.comprovado && plano.antes.minutosFaltantes) return `A escala já está na menor lacuna possível com as regras e os cadastros atuais (${fmtHoras(plano.depois.minutosFaltantes/60)} horas-pessoa). Veja abaixo por que esses horários não podem ser cobertos e o que fazer.`;
    if(plano.diagnosticoBusca?.encerramento==="sem_alternativas")return `Busca concluída na triagem: nenhuma alternativa compatível chegou à avaliação completa. ${plano.diagnosticoBusca.resumo} Abra “Entenda a busca” para conferir os filtros e exemplos.`;
    return `Nenhuma melhoria encontrada nas ${avaliadas()} alternativas avaliadas. ${plano.diagnosticoBusca?.resumo || "Confira os motivos abaixo."} Abra “Entenda a busca” para ver tentativas, impedimentos e limites desta análise. Este resultado não comprova inviabilidade da escala.`;
  }
  /* Informações do resultado da busca numa seção recolhível; os botões de ação ficam
   * fora dela. A escolha (aberta ou recolhida) é lembrada neste navegador. */
  const CHAVE_RECOLHIVEL = "cjs-ajustes-resultado-aberto";
  function recolhivel(resumo, conteudo) {
    let aberto = true;
    try { aberto = env.window?.localStorage?.getItem(CHAVE_RECOLHIVEL) !== "false"; } catch {}
    return `<details class="ajustes-resultado" data-ajustes-resultado${aberto ? " open" : ""}><summary>${escapeHtml(resumo)}</summary><div class="ajustes-resultado-corpo">${conteudo}</div></details>`;
  }
  function ligarRecolhivel() {
    const d = campo("previa")?.querySelector?.("[data-ajustes-resultado]");
    if (!d?.addEventListener) return;
    d.addEventListener("toggle", () => { try { env.window?.localStorage?.setItem(CHAVE_RECOLHIVEL, String(d.open)); } catch {} });
  }
  function mostrarPrevia(texto) {
    const pessoas = state.escalaGerada.resultado;
    const fixa = state.modeloEscala === "fixa";
    const exibidas = fixa ? [...new Map(plano.alteracoes.map(a => [`${a.colaboradorId}:${a.depois.weekday}`,a])).values()] : plano.alteracoes;
    mensagem(texto);
    campo("previa").innerHTML = recolhivel(
      `${plano.alteracoes.length ? "Resultado da busca e prévia das alterações" : "Resultado da busca"} · lacunas ${fmtHoras(plano.antes.minutosFaltantes / 60)} → ${fmtHoras(plano.depois.minutosFaltantes / 60)} horas-pessoa`,
      `<section class="diagnostico-executivo" data-situacao="${plano.depois.minutosFaltantes || plano.deficitDepoisMin ? "ajustes" : "suficiente"}"><span class="diagnostico-etiqueta">${plano.alteracoes.length ? "Sugestões para revisar — ainda não aplicadas" : "Resultado da busca"}</span><h3>${plano.alteracoes.length ? "Há uma proposta de redistribuição para conferir." : "Resultado da análise de ajustes."}</h3><div class="diagnostico-indicadores"><div><span>Lacunas antes</span><strong>${fmtHoras(plano.antes.minutosFaltantes / 60)}</strong><small>Horas-pessoa</small></div><div><span>Lacunas após a sugestão</span><strong>${fmtHoras(plano.depois.minutosFaltantes / 60)}</strong><small>Horas-pessoa</small></div><div><span>Colaboradores envolvidos</span><strong>${new Set(plano.alteracoes.map(a=>a.colaboradorId)).size}</strong><small>${avaliadas()} alternativas avaliadas</small></div></div>${plano.deficitAntesMin ? `<p><b>Saldo contratual nas semanas completas:</b> ${fmtHoras(plano.deficitAntesMin/60)} antes → ${fmtHoras(plano.deficitDepoisMin/60)} após a sugestão.</p>` : ""}<p>Os dias de trabalho e os limites semanais foram preservados; saldos contratuais podem ser completados por rateio autorizado. Confira a prévia e aplique somente se os novos horários forem adequados à empresa.</p>${plano.acoes.some(a=>a.tipo === "compensacao_semanal") ? '<p>A sugestão inclui <b>compensação semanal</b>: quem passa a trabalhar no dia de funcionamento reduzido (ex.: sábado) folga num dia útil e completa as horas da semana nos demais dias, até o limite diário autorizado (ACT/CCT ou acordo individual), em todas as semanas do mês em que for possível.</p>' : ""}${plano.acoes.some(a=>a.tipo === "horario_intervalo" || ["funcoes_combinadas","funcao_periodo","funcoes_periodo_combinadas"].includes(a.tipo)) ? '<p>A sugestão inclui mudanças combinadas de turno/intervalo ou realocação por período entre funções habilitadas, sem atuação simultânea em duas funções.</p>' : ""}</section>${limitesHtml()}${renderExplicacaoBusca(plano)}${plano.explicacoes.map((t) => `<p class="text-sm text-slate-600 mt-2">${escapeHtml(t)}</p>`).join("")}${
        plano.alteracoes.length
          ? `<div class="overflow-x-auto mt-3 max-h-96"><table class="w-full text-xs border-collapse"><caption class="text-left font-semibold mb-2">Prévia — alterações ainda não aplicadas (${exibidas.length} ${fixa ? "alterações no padrão; repetem-se em todas as semanas" : "dias"})</caption><thead><tr>${["Colaborador", fixa ? "Dia da semana" : "Data", "Antes", "Sugestão"].map((t) => `<th class="text-left p-2 border-b">${t}</th>`).join("")}</tr></thead><tbody>${exibidas
              .map((a) => {
                const c = pessoas.find(
                  (r) => r.colaborador.id === a.colaboradorId,
                ).colaborador;
                return `<tr><td class="p-2 border-b">${escapeHtml(c.nome)}</td><td class="p-2 border-b whitespace-nowrap">${fixa ? DIAS_SEMANA[dateFromKey(a.data).getDay()] : formatDateBR(dateFromKey(a.data))}</td><td class="p-2 border-b">${escapeHtml(descricao(c, a.antes))}</td><td class="p-2 border-b">${escapeHtml(descricao(c, a.depois))}</td></tr>`;
              })
              .join("")}</tbody></table></div>${
              plano.avisosValidacao?.length
                ? `<details class="mt-3 border border-slate-200 rounded-md p-3"><summary class="cursor-pointer text-sm font-semibold">Conferências da escala sugerida (${plano.avisosValidacao.length})</summary><ul class="mt-2 space-y-1 text-xs text-slate-600">${plano.avisosValidacao
                    .slice(0, 50)
                    .map(
                      (a) =>
                        `<li>${escapeHtml(a.nome)}: ${escapeHtml(a.mensagem)}</li>`,
                    )
                    .join(
                      "",
                    )}</ul>${plano.avisosValidacao.length > 50 ? '<p class="text-xs mt-2">Exibindo as primeiras 50 ocorrências; o relatório da escala aplicada mantém a lista completa.</p>' : ""}</details>`
                : ""
            }<p class="text-xs text-slate-500 mt-2">Quando houver alternância de função, a prévia indica os horários de cada atividade. Pendências documentais continuam exigindo conferência; a busca não certifica a validade do regime.</p>`
          : ""
      }`) + (plano.alteracoes.length ? `<button type="button" data-ajuste-aplicar class="mt-3 px-4 py-2 rounded-md bg-fintria-verde text-white font-semibold text-sm">Aplicar ajustes sugeridos</button>` : "");
    ligarRecolhivel();
    campo("aplicar")?.addEventListener("click", () => {
      try {
        checar();
        state.escalaGerada = aplicarAjustesCobertura(state, plano);
        plano = null;
        salvar();
      } catch (error) {
        mensagem(error.message);
      }
    });
  }
  function bindEvents() {
    campo("configurar")?.addEventListener("click", () => env.document.querySelector('[data-etapa-link="sec-cobertura"]')?.click());
    if (!state.coberturaAtiva) return;
    async function iniciarBusca() {
      try {
        checar();
        parar();
        plano = null;
        campo("previa").innerHTML = "";
        const config = structuredClone(
          Object.fromEntries(
            Object.entries(state).filter(([key]) => key !== "conversao"),
          ),
        );
        if (typeof env.window.Worker !== "function")
          throw new Error("Atualize o navegador para usar a busca automática.");
        worker = new env.window.Worker(
          new URL("../workers/ajustes-cobertura.js", import.meta.url),
          { type: "module" },
        );
        const atual = worker,
          raiz = elemento();
        campo("buscar").disabled = true;
        campo("cancelar").hidden = false;
        campo("progresso").hidden = false;
        campo("barra").value = 0;
        campo("contador").textContent = "Preparando a busca…";
        elemento().setAttribute("aria-busy", "true");
        mensagem("Testando ajustes e redistribuições encadeadas…");
        worker.onmessage = async (event) => {
          if (worker !== atual) return;
          if (elemento() !== raiz) {
            parar();
            return;
          }
          if (event.data.progresso) {
            const p = event.data.progresso;
            campo("barra").max = p.limiteTentativas;
            campo("barra").value = p.tentativas;
            campo("contador").textContent =
              `${p.tentativas} alternativas avaliadas · ${p.ajustes} ajustes encontrados${p.profundidadeMaxima ? ` · sequências de até ${p.profundidadeMaxima} operações avaliadas` : ""}`;
            return;
          }
          terminarBusca();
          try {
            checar();
            if (event.data.erro) throw new Error(event.data.erro);
            if (event.data.plano.assinaturaAntes !== assinaturaAjustes(state))
              throw new Error(
                "Os dados mudaram durante a busca. Busque novas sugestões.",
              );
            plano = event.data.plano;
            const texto = resumoBusca(), encontrado = plano;
            await env.alert(texto, {
              title: plano.alteracoes.length ? "Ajustes de cobertura encontrados" : "Resultado da busca de cobertura",
              confirmText: plano.alteracoes.length ? "Ver sugestões" : "Ver resultado e detalhes",
            });
            if (elemento() !== raiz || plano !== encontrado) return;
            checar();
            if (plano.assinaturaAntes !== assinaturaAjustes(state))
              throw new Error("Os dados mudaram. Busque novas sugestões antes de aplicar ajustes.");
            mostrarPrevia(texto);
          } catch (error) {
            await informarErro(error.message, raiz);
          }
        };
        worker.onerror = async () => {
          if (worker !== atual) return;
          if (elemento() !== raiz) {
            parar();
            return;
          }
          terminarBusca();
          await informarErro(
            "Não foi possível concluir a busca. Confira a conexão e tente novamente.", raiz,
          );
        };
        worker.postMessage({ config });
      } catch (error) {
        terminarBusca();
        await informarErro(error.message);
      }
    }
    campo("buscar")?.addEventListener("click", async () => {
      if (env.planGate && !(await env.planGate("ajustes"))) return;
      iniciarBusca();
    });
    campo("cancelar")?.addEventListener("click", () => {
      parar();
      campo("buscar").disabled = false;
      campo("cancelar").hidden = true;
      campo("progresso").hidden = true;
      elemento().removeAttribute("aria-busy");
      mensagem("Busca cancelada. A escala foi preservada.");
      campo("buscar").focus({ preventScroll: true });
    });
    campo("desfazer")?.addEventListener("click", () => {
      try {
        checar();
        state.escalaGerada = desfazerAjustesCobertura(state);
        salvar();
        mensagem("Último ajuste desfeito. A escala anterior foi restaurada.");
      } catch (error) {
        mensagem(error.message);
      }
    });
  }
  return { renderPainel, bindEvents };
}
