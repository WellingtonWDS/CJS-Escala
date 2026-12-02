const ETAPAS = [
  [
    "config-periodo",
    "Escolha o período e o modelo",
    "Informe o mês e o ano da escala atual (6×1). Na escala mensal dinâmica, folgas e horários variam por data; no padrão fixo, repetem-se por dia da semana. Preencha as próximas etapas como a empresa funciona hoje; o mês da proposta 5×2 é escolhido ao final.",
  ],
  [
    "config-colaboradores",
    "Cadastre os colaboradores",
    "Cadastre manualmente, pelo modelo CSV ou importe da Domínio (Quadro de Horário) ou do SCI. Confira a prévia, a carga contratual, o sexo (usado nas regras do domingo) e a admissão. Na lista, marque as Funções habilitadas para cobertura e abra Restrições individuais para férias, afastamentos, folgas obrigatórias e horários permitidos.",
  ],
  [
    "sec-tipo",
    "Tipo de escala e compensação",
    "Mantenha 6×1 para converter. Em Base para compensação, informe ACT/CCT (compensação diária, domingo igual para homens e mulheres, intervalo reduzido) ou o acordo individual de compensação, hipótese ainda em debate. Sem instrumento, vale até 8h24 por dia na fase de 42h.",
  ],
  [
    "sec-feriados",
    "Confira os feriados",
    "Revise os feriados do período, acrescente os locais e marque quais serão trabalhados. Os não trabalhados entram na distribuição das folgas conforme a política escolhida; o abono aparece no resumo semanal.",
  ],
  [
    "sec-jornada",
    "Funcionamento e horários",
    "Informe o horário de funcionamento da empresa: ele é o limite da proposta. Use horários por dia para diferenças como o sábado, ou dois turnos (A/B). Horários que passam da meia-noite exigem atenção ao trabalho noturno.",
  ],
  [
    "margem-funcionamento",
    "Atividades fora do horário",
    "Se alguém abre ou fecha a loja fora do horário (preparação, caixa, limpeza), ative a opção e informe, por colaborador, os minutos antes da abertura e depois do fechamento. Só essas pessoas poderão usar esse tempo na proposta.",
  ],
  [
    "janelas-almoco",
    "Janelas de início do almoço",
    "Informe entre que horários o almoço pode começar (ex.: 11:00 às 14:00). Adicione outra janela para turno noturno ou operação 24h. A proposta e a busca de ajustes só posicionam o almoço dentro delas.",
  ],
  [
    "sec-folgas",
    "Organize as folgas",
    "Escolha o modelo de folgas e marque os dias permitidos para a rotação: eles são respeitados à risca na proposta e na busca de ajustes. A única exceção é o domingo de repouso previsto em lei (comércio a cada 3 semanas, empregadas a cada 2, demais a cada 4), distribuído de forma equilibrada em cada função.",
  ],
  [
    "sec-cobertura",
    "Cobertura operacional",
    "Ative e informe o mínimo de pessoas por função, horário e dia. É o que permite à proposta distribuir folgas e horários para cobrir a operação e concluir se a equipe é suficiente. Sem ela, a comparação usa a presença atual como referência.",
  ],
  [
    "sec-pec",
    "Regras da EC 141",
    "Consulte as fases (42h a partir de 16/12/2026; 40h a partir de 16/12/2027), a liminar do STF, a Portaria MTE 2.041/2026 e os prazos. Confira as pendências antes de usar a escala.",
  ],
  [
    "sec-gerar",
    "Opções da proposta 5×2",
    "Escolha o mês e a fase, como distribuir as folgas (rodízio, revezamento quinzenal do sábado ou sábado e domingo fixos), a folga consecutiva periódica, como completar a carga diária (estender a jornada, reduzir o almoço ou manter o horário de hoje) e a prioridade (carga semanal ou cobertura).",
  ],
  [
    "btn-converter",
    "Gere, ajuste e exporte",
    "Clique em Gerar proposta 5×2 e comparar. Confira o resumo, as abas (escala, pontos de atenção, análise e diagnóstico) e use Buscar ajustes de cobertura. Edite dias na grade (com opção de replicar o horário), simule contratações e baixe os PDFs, o quadro e os termos aditivos. Mais detalhes na Central de Soluções (ícone ? no menu).",
  ],
];

export function createTutorialUI({ document, window, etapas, state }) {
  const etapasAtivas = () => ETAPAS.filter(([id]) => state?.modeloEscala !== "fixa" || id !== "sec-feriados").map((etapa) => {
    if (state?.modeloEscala !== "fixa") return etapa;
    if (etapa[0] === "config-periodo") return [etapa[0], "Escolha o modelo de escala", "No padrão fixo, horários e folgas se repetem por dia da semana. Informe a data de referência para conferir a legislação e a vigência do ACT/CCT. Feriados e eventos por data pertencem ao modo dinâmico."];
    if (etapa[0] === "btn-converter") return [etapa[0], "Gere, ajuste e exporte", "Gere o padrão fixo 5×2 e compare. Clique nos cards para editar status e horários; a alteração vale para o mesmo dia da semana em todo o padrão. Use Buscar ajustes de cobertura, confira os alertas e baixe os documentos. Mais detalhes na Central de Soluções (ícone ? no menu)."];
    if (etapa[0] === "config-colaboradores") return [etapa[0], "Cadastre os colaboradores", "Use planilha, Domínio ou cadastro manual. Confira as jornadas individuais e a carga contratual. Restrições semanais de dias e horários são respeitadas; férias e afastamentos que alcançam a semana de referência deixam a pessoa ausente nesses dias do padrão; períodos fora dela e a admissão por data não alteram o padrão (há aviso). Ciclos como 12×36 precisam do modo dinâmico."];
    if (etapa[0] === "sec-jornada") return [etapa[0], "Preencha os horários recorrentes", "Informe entrada, intervalo e saída para os dias da semana. Use horários por dia para diferenças como o sábado. Em dois turnos, os grupos A/B serão fixos, sem alternância semanal. Jornadas noturnas mantêm a indicação de saída no dia seguinte e a verificação dos descansos."];
    if (etapa[0] === "sec-gerar") return [etapa[0], "Opções do padrão 5×2", "Escolha a fase legal: a automática usa a data de referência; fases futuras escolhidas manualmente são simulações. Defina como distribuir as folgas, como completar a carga diária e a prioridade da proposta."];
    return etapa;
  });
  let root,
    dialog,
    highlight,
    index = 0,
    previousFocus,
    previousOverflow;
  let inertElements = [];
  let etapaAnterior,
    manualPosition = null,
    drag = null;

  function moveCard(x, y) {
    const card = dialog.getBoundingClientRect();
    manualPosition = {
      x: Math.max(
        8,
        Math.min(x, document.documentElement.clientWidth - card.width - 8),
      ),
      y: Math.max(8, Math.min(y, window.innerHeight - card.height - 8)),
    };
    dialog.style.left = `${manualPosition.x}px`;
    dialog.style.top = `${manualPosition.y}px`;
  }

  function position() {
    if (!root) return;
    const target = document.getElementById(etapasAtivas()[index][0]);
    const rect = target.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const left = Math.max(8, rect.left - 6);
    const top = Math.max(8, rect.top - 6);
    const right = Math.min(width - 8, rect.right + 6);
    const bottom = Math.min(height - 8, rect.bottom + 6);
    Object.assign(highlight.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${Math.max(0, right - left)}px`,
      height: `${Math.max(0, bottom - top)}px`,
    });
    const card = dialog.getBoundingClientRect();
    if (manualPosition) {
      moveCard(manualPosition.x, manualPosition.y);
      return;
    }
    const below = bottom + 16;
    const y =
      below + card.height <= height - 16
        ? below
        : top - card.height - 16 >= 16
          ? top - card.height - 16
          : height - card.height - 16;
    dialog.style.left = `${Math.max(16, Math.min(left, width - card.width - 16))}px`;
    dialog.style.top = `${Math.max(16, y)}px`;
  }

  function showStep() {
    const [target, title, text] = etapasAtivas()[index];
    etapas?.mostrarAlvo(target, {
      historico: false,
      registrarVisita: false,
      foco: false,
      rolar: false,
    });
    root.dataset.target = target;
    root.querySelector("#tutorial-contador").textContent =
      `Etapa ${index + 1} de ${etapasAtivas().length}`;
    root.querySelector("#tutorial-titulo").textContent = title;
    root.querySelector("#tutorial-texto").textContent = text;
    root.querySelector("#tutorial-anterior").disabled = index === 0;
    root.querySelector("#tutorial-proximo").textContent =
      index === etapasAtivas().length - 1 ? "Concluir tutorial" : "Próxima";
    document
      .getElementById(target)
      .scrollIntoView({ behavior: "instant", block: "start" });
    window.scrollBy({ top: -16, behavior: "instant" });
    position();
    dialog.focus({ preventScroll: true });
  }

  function close() {
    if (!root) return;
    window.removeEventListener("resize", position);
    window.removeEventListener("scroll", position, true);
    document.removeEventListener("keydown", onKeydown, true);
    drag = null;
    manualPosition = null;
    root.remove();
    root = null;
    for (const [element, inert] of inertElements) element.inert = inert;
    inertElements = [];
    document.body.style.overflow = previousOverflow;
    if (etapaAnterior)
      etapas.mostrarAlvo(etapaAnterior, {
        historico: false,
        registrarVisita: false,
        foco: false,
      });
    if (previousFocus?.isConnected) previousFocus.focus();
  }

  function onKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (
      event.target.matches?.("[data-tutorial-drag]") &&
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)
    ) {
      event.preventDefault();
      const card = dialog.getBoundingClientRect();
      moveCard(
        card.left +
          (event.key === "ArrowRight"
            ? 16
            : event.key === "ArrowLeft"
              ? -16
              : 0),
        card.top +
          (event.key === "ArrowDown" ? 16 : event.key === "ArrowUp" ? -16 : 0),
      );
    }
    if (event.key !== "Tab") return;
    const buttons = [
      ...dialog.querySelectorAll("[data-tutorial-drag], button:not(:disabled)"),
    ];
    const first = buttons[0],
      last = buttons.at(-1);
    if (
      event.shiftKey &&
      (document.activeElement === first || document.activeElement === dialog)
    ) {
      event.preventDefault();
      last.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === last || document.activeElement === dialog)
    ) {
      event.preventDefault();
      first.focus();
    }
  }

  function start() {
    if (root) return;
    etapaAnterior = etapas?.etapaAtual();
    previousFocus = document.activeElement;
    previousOverflow = document.body.style.overflow;
    root = document.createElement("div");
    root.id = "tutorial-guiado";
    root.className = "tutorial-overlay no-print";
    root.innerHTML = `<div class="tutorial-highlight" aria-hidden="true"></div>
      <div class="tutorial-card" role="dialog" aria-modal="true" aria-labelledby="tutorial-titulo" aria-describedby="tutorial-contador tutorial-texto" tabindex="-1">
        <div class="tutorial-top" data-tutorial-drag tabindex="0" role="group" aria-label="Mover janela do tutorial. Arraste ou use as setas do teclado."><span id="tutorial-contador"></span><button type="button" id="tutorial-fechar" aria-label="Encerrar tutorial">Fechar ×</button></div>
        <div aria-live="polite" aria-atomic="true"><h2 id="tutorial-titulo"></h2><p id="tutorial-texto"></p></div>
        <p class="tutorial-dica">Arraste pelo cabeçalho para mover esta janela. Com o cabeçalho em foco, use as setas. Esc encerra o tutorial.</p>
        <div class="tutorial-acoes"><button type="button" id="tutorial-anterior">Anterior</button><button type="button" id="tutorial-proximo">Próxima</button></div>
      </div>`;
    inertElements = [...document.body.children]
      .filter((el) => !["SCRIPT", "STYLE"].includes(el.tagName))
      .map((el) => [el, el.inert]);
    for (const [element] of inertElements) element.inert = true;
    document.body.append(root);
    document.body.style.overflow = "hidden";
    dialog = root.querySelector(".tutorial-card");
    highlight = root.querySelector(".tutorial-highlight");
    const handle = root.querySelector("[data-tutorial-drag]");
    handle.addEventListener("pointerdown", (event) => {
      if (
        !event.isPrimary ||
        event.button !== 0 ||
        event.target.closest("button")
      )
        return;
      const card = dialog.getBoundingClientRect();
      drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        left: card.left,
        top: card.top,
      };
      handle.setPointerCapture(event.pointerId);
      handle.classList.add("is-dragging");
      event.preventDefault();
      handle.focus({ preventScroll: true });
    });
    handle.addEventListener("pointermove", (event) => {
      if (!drag || drag.id !== event.pointerId) return;
      moveCard(
        drag.left + event.clientX - drag.x,
        drag.top + event.clientY - drag.y,
      );
    });
    const stopDrag = () => {
      drag = null;
      handle.classList.remove("is-dragging");
    };
    handle.addEventListener("pointerup", stopDrag);
    handle.addEventListener("pointercancel", stopDrag);
    handle.addEventListener("lostpointercapture", stopDrag);
    root.querySelector("#tutorial-fechar").onclick = close;
    root.querySelector("#tutorial-anterior").onclick = () => {
      if (index > 0) {
        index--;
        showStep();
      }
    };
    root.querySelector("#tutorial-proximo").onclick = () => {
      if (index === etapasAtivas().length - 1) close();
      else {
        index++;
        showStep();
      }
    };
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    document.addEventListener("keydown", onKeydown, true);
    index = 0;
    showStep();
  }

  return {
    close,
    bindEvents() {
      document.getElementById("btn-tutorial").onclick = start;
    },
  };
}
