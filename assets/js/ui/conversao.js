import { diagnosticoSimulacao42 } from "../domain/simulacao42.js";
import { executarCalculoEscala } from "./calculo-escala.js";
import { renderResumoConversao, renderDetalhesConversao } from "./comparacao-painel.js";
import { converterEscala, compararConversao } from "../domain/conversao.js";
import { createCalendarioUI } from "./calendario.js";
import { createDomain } from "../domain/index.js";
import { PRIMEIRA_FASE, VERSAO_REGRAS } from "../domain/ec141.js";
import { escalaFixa } from "../domain/modelo-escala.js";
import { initConversaoLayout } from "./conversao-layout.js";
import { motivoSemQuinzenal } from "../domain/revezamento-quinzenal.js";
import { motivoSemConsecutiva } from "../domain/folga-consecutiva.js";

export function createConversaoUI({
  state,
  storage,
  env,
  renderEscalaGerada,
  validarPreenchimento = () => true,
}) {
  const { document } = env;
  const el = (id) => document.getElementById(id);
  const secoesAbertas = new Set();
  // A cópia no navegador é só uma reserva. Com empresa do servidor aberta, o que vale é
  // "Salvar preenchimento", e a falta de espaço local não precisa de aviso aqui.
  function salvar() {
    if (storage.saveState() === false && !env.empresaServidor?.())
      el("conversao-mensagem").textContent =
        "A proposta foi calculada, mas não coube no espaço deste navegador. Exporte os PDFs antes de sair.";
  }
  function renderComparacao() {
    const c = state.conversao;
    const analise = el("conversao-comparacao");
    analise.innerHTML = c ? renderDetalhesConversao(c) : "";
    // Seções da análise: lembra quais estavam abertas entre uma geração e outra.
    for (const d of analise.querySelectorAll?.("[data-conv-secao]") || [])
      if (secoesAbertas.has(d.dataset.convSecao)) d.open = true;
    const resumo = el("conversao-visao-geral");
    if (resumo) resumo.innerHTML = c ? renderResumoConversao(c) : "";
  }
  function renderConversao() {
    const c = state.conversao;
    el("conversao-resultados").hidden = !c;
    if (!c) return;
    if (c.versaoRegras !== VERSAO_REGRAS) c.desatualizada = true;
    renderComparacao();
    const config = c.proposta.config;
    const calendario = createCalendarioUI({
      state: config,
      domain: createDomain(config),
      env,
      containerId: "resultado-proposta",
      ajustesPermitidos: () => !c.desatualizada,
      renderRelatorioCobertura: () => "",
      storage: {
        saveState() {
          c.comparacao = compararConversao(c);
          c.editada = true;
          renderComparacao();
          salvar();
        },
      },
    });
    calendario.renderEscalaGerada();
  }
  // Explica a opção de folgas escolhida e bloqueia o revezamento quinzenal quando não se aplica.
  function atualizarFolgas() {
    const select = el("conversao-folgas"), ajuda = el("conversao-folgas-ajuda");
    const opcao = select?.querySelector?.('[value="quinzenal"]');
    if (!select || !opcao) return;
    const motivo = motivoSemQuinzenal(state);
    opcao.disabled = !!motivo;
    opcao.title = motivo;
    if (motivo && select.value === "quinzenal") {
      select.value = "distribuir";
      if (state.destinoConversao) state.destinoConversao.folgas = "distribuir";
    }
    if (ajuda) ajuda.textContent = {
      distribuir: "Cada colaborador recebe o segundo repouso no dia que melhor ajuda a cobertura, repetido todas as semanas.",
      quinzenal: "Semanas alternadas: em uma, de segunda a sexta; na outra, trabalha no sábado e folga em um dia útil. A equipe é dividida para cobrir todos os sábados. A semana com sábado reduzido fica abaixo do alvo sem reduzir salário.",
      fim_semana: "Todos folgam aos sábados e domingos.",
    }[select.value] + (motivo ? ` Revezamento quinzenal indisponível: ${motivo}` : "");
    // Folga consecutiva periódica: não se aplica a sábado e domingo fixos (já consecutivos).
    const consecutiva = el("conversao-consecutiva"), ajudaC = el("conversao-consecutiva-ajuda");
    if (consecutiva) {
      const motivoC = select.value === "fim_semana" ? "Com sábado e domingo fixos, as folgas já são consecutivas." : motivoSemConsecutiva(state);
      consecutiva.disabled = !!motivoC;
      if (motivoC) consecutiva.value = "0";
      if (ajudaC) ajudaC.textContent = motivoC || (consecutiva.value === "0"
        ? "A segunda folga fica no dia que melhor ajuda a cobertura, colada ou não ao domingo."
        : `Domingo como folga fixa: a cada ${consecutiva.value} meses, cada colaborador tem a segunda folga no sábado ou na segunda. Neste mês, ${consecutiva.value === "2" ? "metade" : "um terço"} de cada função; no mês seguinte, outro grupo.`);
    }
  }
  function atualizarAjudas() {
    const carga = el("conversao-ajuste-carga"), ajudaCarga = el("conversao-ajuste-carga-ajuda");
    if (carga && ajudaCarga) ajudaCarga.textContent = carga.value === "manter"
      ? "Mantém a entrada e a saída de hoje e só ajusta as folgas (dois repousos). A carga semanal pode ficar abaixo do contrato, sem redução salarial — útil quando a equipe já trabalha menos que a carga contratada (ex.: lanchonete das 18h às 00h)."
      : carga.value === "intervalo"
      ? "Para chegar à carga diária (ex.: 8h24), mantém entrada e saída do horário atual e reduz o almoço até o mínimo de 1h; só estende a saída se nem assim couber."
      : "Para chegar à carga diária (ex.: 8h24), mantém o almoço e estende a saída (ou antecipa a entrada), dentro do funcionamento.";
    const prioridade = el("conversao-prioridade"), ajudaP = el("conversao-prioridade-ajuda");
    if (prioridade && ajudaP) ajudaP.textContent = prioridade.value === "cobertura"
      ? "Distribui folgas e habilitados para cobrir os horários de funcionamento, mesmo que alguém fique abaixo da carga semanal em dias curtos (sem redução salarial)."
      : "Garante primeiro a carga semanal de cada pessoa; entre as opções que fazem isso, escolhe a de melhor cobertura.";
  }
  function atualizarOpcao42() {
    atualizarFolgas();
    atualizarAjudas();
    const select=el("conversao-fase");
    const option=select.querySelector?.('[value="transicao42"]');
    if(!option)return;
    const regra = diagnosticoSimulacao42(state,el("conversao-periodo").value);
    option.disabled=!regra.permitida;
    const orientacao = el("conversao-regra42");
    if (orientacao) {
      if (orientacao.textContent !== regra.mensagem) orientacao.textContent = regra.mensagem;
      orientacao.dataset.motivo = regra.motivo;
    }
    // Antes da liminar: option.textContent=option.disabled?"42h — exige ACT/CCT vigente com compensação diária":"Simular fase de 42h";
    option.textContent=regra.rotulo;
    if(option.disabled && select.value==="transicao42") {
      select.value="definitivo40";
      if(state.destinoConversao)state.destinoConversao.fase="definitivo40";
      if(state.conversao)state.conversao.desatualizada=true;
    }
  }
  function initConversao() {
    const atual = `${state.ano}-${String(state.mes + 1).padStart(2, "0")}`;
    el("conversao-periodo").value =
      state.destinoConversao?.periodo ||
      (atual < PRIMEIRA_FASE.slice(0, 7) ? PRIMEIRA_FASE.slice(0, 7) : atual);
    el("conversao-fase").value = escalaFixa(state) && state.destinoConversao?.modeloEscala !== "fixa"
      ? "definitivo40" : state.destinoConversao?.fase || "automatico";
    el("conversao-folgas").value =
      state.destinoConversao?.folgas || "distribuir";
    if (el("conversao-consecutiva")) el("conversao-consecutiva").value = String(state.destinoConversao?.consecutiva || 0);
    if (el("conversao-ajuste-carga")) el("conversao-ajuste-carga").value = ["intervalo", "manter"].includes(state.destinoConversao?.ajusteCarga) ? state.destinoConversao.ajusteCarga : "jornada";
    if (el("conversao-prioridade")) el("conversao-prioridade").value = state.destinoConversao?.prioridade === "cobertura" ? "cobertura" : "carga";
    atualizarOpcao42();
    const c = state.conversao;
    if (c && !c.desatualizada && c.versaoRegras === VERSAO_REGRAS) c.comparacao = compararConversao(c);
    renderConversao();
  }
  function marcarDesatualizada() {
    atualizarOpcao42();
    if (!state.conversao) return;
    state.conversao.desatualizada = true;
    renderComparacao();
  }
  return {
    initConversao,
    renderConversao,
    marcarDesatualizada,
    bindEvents() {
      initConversaoLayout(document);
      const analise = document.getElementById("conversao-comparacao");
      analise?.addEventListener?.("toggle", (e) => {
        const id = e.target?.dataset?.convSecao;
        if (!id) return;
        if (e.target.open) secoesAbertas.add(id); else secoesAbertas.delete(id);
      }, true);
      analise?.addEventListener?.("click", (e) => {
        const b = e.target.closest?.("[data-conv-secoes]");
        if (!b) return;
        for (const d of analise.querySelectorAll("[data-conv-secao]")) d.open = b.dataset.convSecoes === "abrir";
      });
      // Ciclo da folga consecutiva: gera a proposta do mês escolhido.
      document.getElementById("conversao-comparacao")?.addEventListener?.("click", (e) => {
        const mes = e.target.closest?.("[data-conv-gerar-mes]");
        if (!mes) return;
        el("conversao-periodo").value = mes.dataset.convGerarMes;
        state.destinoConversao = { ...(state.destinoConversao || {}), periodo: mes.dataset.convGerarMes };
        el("btn-converter").click();
      });
      // Incluir/remover pessoas a contratar e gerar a proposta de novo.
      document.getElementById("conversao-visao-geral")?.addEventListener?.("click", (e) => {
        const sugestao = e.target.closest?.("[data-conv-simular-sugestao]");
        if (sugestao) {
          const d = (state.conversao?.comparacao?.descobertoPorFuncao || []).filter((x) => x.horasDescobertas > 0)[Number(sugestao.dataset.convSimularSugestao)];
          if (!d?.sugestao?.length) return;
          state.destinoConversao = { ...(state.destinoConversao || {}), contratacoes: [...(state.destinoConversao?.contratacoes || []),
            ...d.sugestao.flatMap((x) => Array.from({ length: x.quantidade }, () => ({ funcao: x.funcao, horasSemana: x.horasSemana, horarios: x.horarios || [] })))] };
          el("btn-converter").click();
          return;
        }
        const manual = e.target.closest?.("[data-conv-simular-incluir]");
        if (manual) {
          const caixa = manual.closest("[data-conv-simular-contratacao]");
          const funcao = caixa.querySelector("[data-conv-simular-funcao]").value;
          const horas = Math.round(Math.min(44, Math.max(1, Number(caixa.querySelector("[data-conv-simular-horas]").value) || 40)) * 4) / 4;
          const quantidade = Math.round(Math.min(10, Math.max(1, Number(caixa.querySelector("[data-conv-simular-quantidade]").value) || 1)));
          state.destinoConversao = { ...(state.destinoConversao || {}), contratacoes: [...(state.destinoConversao?.contratacoes || []),
            ...Array.from({ length: quantidade }, () => ({ funcao, horasSemana: horas }))] };
          el("btn-converter").click();
          return;
        }
        const folguista = e.target.closest?.("[data-conv-folguista-incluir]");
        if (folguista) {
          const caixa = folguista.closest("[data-conv-folguista]");
          const funcoes = [...caixa.querySelectorAll("[data-conv-folguista-funcao]:checked")].map((x) => x.value);
          if (!funcoes.length) { caixa.querySelector("[data-conv-folguista-erro]").textContent = "Marque ao menos uma função que o folguista pode cobrir."; return; }
          const quantidade = Math.round(Math.min(5, Math.max(1, Number(caixa.querySelector("[data-conv-folguista-quantidade]").value) || 1)));
          state.destinoConversao = { ...(state.destinoConversao || {}), contratacoes: [...(state.destinoConversao?.contratacoes || []),
            ...Array.from({ length: quantidade }, () => ({ funcao: "Folguista", folguista: true, funcoes }))] };
          el("btn-converter").click();
          return;
        }
        // Remove só uma pessoa: a ordem da lista é a das contratações válidas (com função).
        const removerUma = e.target.closest?.("[data-conv-remover-contratado]");
        if (removerUma) {
          const i = Number(removerUma.dataset.convRemoverContratado);
          const validas = (state.destinoConversao?.contratacoes || []).filter((x) => String(x?.funcao || "").trim());
          state.destinoConversao = { ...(state.destinoConversao || {}), contratacoes: validas.filter((_, j) => j !== i) };
          el("btn-converter").click();
          return;
        }
        const incluir = e.target.closest?.("[data-conv-contratar]"), remover = e.target.closest?.("[data-conv-sem-contratacao]");
        if (!incluir && !remover) return;
        const atuais = state.destinoConversao?.contratacoes || [];
        const novas = remover ? [] : [...atuais, ...(state.conversao?.comparacao?.contratacaoSugerida || [])
          .flatMap((x) => Array.from({ length: x.quantidade }, () => ({ funcao: x.funcao, horasSemana: x.horasSemana, horarios: x.horarios || [] })))];
        state.destinoConversao = { ...(state.destinoConversao || {}), contratacoes: novas };
        el("btn-converter").click();
      });
      for (const campo of ["periodo", "fase", "folgas", "consecutiva", "ajuste-carga", "prioridade"])
        if (el(`conversao-${campo}`)) el(`conversao-${campo}`).onchange = () => {
          atualizarOpcao42();
          state.destinoConversao = {
            modeloEscala: state.modeloEscala || "dinamica",
            periodo: el("conversao-periodo").value,
            fase: el("conversao-fase").value,
            folgas: el("conversao-folgas").value,
            consecutiva: Number(el("conversao-consecutiva")?.value || 0),
            ajusteCarga: el("conversao-ajuste-carga")?.value || "jornada",
            prioridade: el("conversao-prioridade")?.value || "carga",
            contratacoes: state.destinoConversao?.contratacoes || [],
          };
          marcarDesatualizada();
          salvar();
        };
      el("btn-converter").onclick = async () => {
        el("conversao-mensagem").textContent = "";
        atualizarOpcao42();
        if (!validarPreenchimento()) return;
        if (env.planGate && !(await env.planGate("proposta"))) return;
        try {
          const opcoes = {
            modeloEscala: state.modeloEscala || "dinamica",
            periodo: el("conversao-periodo").value,
            fase: el("conversao-fase").value,
            folgas: el("conversao-folgas").value,
            consecutiva: Number(el("conversao-consecutiva")?.value || 0),
            ajusteCarga: el("conversao-ajuste-carga")?.value || "jornada",
            prioridade: el("conversao-prioridade")?.value || "carga",
            contratacoes: state.destinoConversao?.contratacoes || [],
          };
          await executarCalculoEscala({ state, env, botao: el("btn-converter"), operacao: "converter", opcoes,
            fallback: () => converterEscala(state, opcoes),
            aplicar: (resultado) => {
              state.conversao = resultado;
              state.destinoConversao = opcoes;
              state.escalaGerada = structuredClone(state.conversao.origem.escala);
              renderEscalaGerada();
              renderConversao();
              salvar();
              el("conversao-resultados").scrollIntoView({
                behavior: "instant",
                block: "start",
              });
            },
          });
        } catch (error) {
          el("conversao-mensagem").textContent = error.message;
        }
      };

    },
  };
}
