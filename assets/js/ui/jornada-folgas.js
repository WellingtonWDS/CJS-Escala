import { escapeHtml } from "../shared/formatacao.js";
import { camposDiasPausa, marcarDiaPausa, camposQuemFaz, marcarQuemFaz, textoQuemFaz, avisoPausasProprias } from "./pausas-campos.js";
import { atualizarPerfilDominio } from "../import/dominio.js";
import { timeToMin, addDays, formatDateBR } from "../domain/datas-horas.js";
import { DIAS_SEMANA } from "../config/regras-jornada.js";

export function createJornadaFolgasUI({
  state,
  domain,
  onTurnosChange,
  storage,
  env,
  invalidarEscala,
  atualizarCargaSemanalMsg,
}) {
  const { saveState } = storage;
  const { document } = env;

  function renderPicker(containerId, arr, onChange) {
    const el = document.getElementById(containerId);
    el.innerHTML = DIAS_SEMANA.map((d, i) => {
      const on = arr.includes(i);
      return `<button type="button" data-day="${i}" aria-pressed="${on}" class="w-11 py-2 text-center border-[1.5px] rounded-md font-semibold text-xs ${on ? "bg-fintria-verde border-fintria-verde text-white" : "border-slate-200 bg-white text-slate-500"}">${d}</button>`;
    }).join("");
    el.querySelectorAll("button").forEach((btn) => {
      btn.onclick = () => {
        const day = Number(btn.dataset.day);
        const i = arr.indexOf(day);
        if (i >= 0) arr.splice(i, 1);
        else arr.push(day);
        arr.sort((a, b) => a - b);
        invalidarEscala();
        onChange();
      };
    });
  }

  function refreshDiasTrabalho() {
    renderPicker("weekday-picker", state.diasTrabalho, () => {
      if (state.tipoEscala === "5x2" && state.diasTrabalho.length !== 5) {
        /* não bloqueia: permite configuração personalizada, mas sinaliza abaixo */
      }
      refreshDiasTrabalho();
    });
    if (state.horarioPorDia) renderJornadaPorDia();
    atualizarCargaSemanalMsg();
  }

  function refreshFolgaPermitidos() {
    renderPicker("folga-dias-permitidos", state.folgaDiasPermitidos, () => {
      refreshFolgaPermitidos();
    });
    saveState();
  }

  function renderResumoTurnos() {
    const ativo = state.turnosRevezamento && state.tipoEscala !== "12x36";
    document.getElementById("turnos-config").hidden = !ativo;
    const resumo = document.getElementById("turnos-resumo");
    const lista = document.getElementById("turnos-colaboradores");
    if (!ativo) {
      resumo.innerHTML = "";
      if (lista) lista.innerHTML = "";
      return;
    }
    const inicio = new Date(state.ano, state.mes, state.diaInicio);
    resumo.innerHTML = (state.modeloEscala === "fixa" ? [inicio] : [inicio, addDays(inicio, 7)])
      .map((data) => {
        const grupos = ["A", "B"]
          .map((turno) => {
            const pessoas = state.colaboradores.filter(
              (c, i) => domain.obterTurno(data, i, c) === turno,
            );
            return `<div class="rounded-lg border border-slate-200 bg-white px-3 py-2"><b>Turno ${turno} · entrada ${turno === "B" ? state.entradaTurnoB : state.horarioPorDia ? "por dia" : state.jornada.entrada}</b><div class="text-xs text-slate-500 mt-1">${pessoas.map((p) => escapeHtml(p.nome || "(sem nome)")).join(", ") || "Sem colaboradores neste grupo"}</div></div>`;
          })
          .join("");
        return `<div><div class="text-xs font-semibold text-fintria-navySoft mb-2">${state.modeloEscala === "fixa" ? "Grupos fixos em todas as semanas" : `Semana que contém ${formatDateBR(data)}`}</div><div class="grid grid-cols-1 md:grid-cols-2 gap-2">${grupos}</div></div>`;
      })
      .join("");
    if (!lista) return;
    // Turno de cada colaborador: alterna toda semana (padrão) ou fica sempre no A ou no B.
    const porFuncao = new Map();
    state.colaboradores.forEach((c) => {
      const f = String(c.cargo || "").trim() || "(sem função)";
      if (!porFuncao.has(f)) porFuncao.set(f, []);
      porFuncao.get(f).push(c);
    });
    const opcao = (c, valor, rotulo) => `<option value="${valor}"${(c.turnoFixo || "") === valor ? " selected" : ""}>${rotulo}</option>`;
    lista.innerHTML = [...porFuncao.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], "pt-BR"))
      .map(([funcao, pessoas]) => `<div class="turnos-funcao"><div class="text-xs font-semibold text-fintria-navySoft mt-2 mb-1">${escapeHtml(funcao)}</div>${pessoas
        .map((c) => `<div class="turno-colaborador flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 mb-1 text-sm"><span class="min-w-0 break-words">${escapeHtml(c.nome || "(sem nome)")}</span><span class="flex flex-wrap items-center gap-3"><label class="inline-flex items-center gap-1.5 text-xs text-slate-600" title="Na proposta 5×2, o almoço fica no mínimo legal e o dia termina assim que a carga é cumprida (no Turno B, entra mais tarde)."><input type="checkbox" data-saida-antecipada="${escapeHtml(String(c.id))}"${c.saidaAntecipada ? " checked" : ""}> Sai mais cedo</label><select data-turno-colaborador="${escapeHtml(String(c.id))}" aria-label="Turno de ${escapeHtml(c.nome || "(sem nome)")}" class="px-2 py-1 border border-slate-300 rounded-md text-sm bg-white">${opcao(c, "", "Alterna toda semana")}${opcao(c, "A", "Sempre Turno A")}${opcao(c, "B", "Sempre Turno B")}</select></span></div>`)
        .join("")}</div>`)
      .join("");
    lista.querySelectorAll("[data-saida-antecipada]").forEach((box) => {
      box.onchange = () => {
        const c = state.colaboradores.find((x) => String(x.id) === box.dataset.saidaAntecipada);
        if (!c) return;
        if (box.checked) c.saidaAntecipada = true;
        else delete c.saidaAntecipada;
        aplicarTurnos();
      };
    });
    lista.querySelectorAll("[data-turno-colaborador]").forEach((sel) => {
      sel.onchange = () => {
        const c = state.colaboradores.find((x) => String(x.id) === sel.dataset.turnoColaborador);
        if (!c) return;
        if (sel.value === "A" || sel.value === "B") c.turnoFixo = sel.value;
        else delete c.turnoFixo;
        aplicarTurnos();
      };
    });
  }
  function aplicarTurnos() {
    renderResumoTurnos();
    if (state.escalaGerada) onTurnosChange();
    else invalidarEscala();
    saveState();
  }

  /* Atividades antes da abertura / depois do fechamento, por colaborador. A margem
   * geral de preenchimentos antigos vira a margem de cada colaborador. */
  let observandoMargens = false;
  function renderMargemFuncionamento() {
    // A lista acompanha o cadastro: atualiza sempre que a seção volta a aparecer.
    const caixa = document.getElementById("margem-funcionamento");
    const Observer = document.defaultView?.IntersectionObserver;
    if (caixa && Observer && !observandoMargens) {
      observandoMargens = true;
      new Observer((itens) => { if (itens.some((i) => i.isIntersecting)) renderMargemFuncionamento(); }).observe(caixa);
    }
    const toggle = document.getElementById("tg-atividades-fora");
    const lista = document.getElementById("atividades-fora-lista");
    if (!toggle || !lista) return;
    const geralAntes = Number(state.margemAntesAbertura) || 0, geralDepois = Number(state.margemDepoisFechamento) || 0;
    if (state.atividadesForaHorario == null && (geralAntes || geralDepois)) {
      state.atividadesForaHorario = true;
      for (const c of state.colaboradores || []) {
        c.margemAntes ??= geralAntes;
        c.margemDepois ??= geralDepois;
      }
      state.margemAntesAbertura = 0;
      state.margemDepoisFechamento = 0;
    }
    const ligado = state.atividadesForaHorario === true;
    toggle.checked = ligado;
    lista.hidden = !ligado;
    toggle.onchange = () => {
      state.atividadesForaHorario = toggle.checked;
      invalidarEscala();
      saveState();
      renderMargemFuncionamento();
    };
    if (!ligado) { lista.innerHTML = ""; return; }
    const pessoas = (state.colaboradores || []).filter((c) => !c.aContratar);
    const campo = (c, k, rotulo) => `<label class="atividades-fora-campo"><span>${rotulo}</span><input type="number" min="0" max="240" step="5" inputmode="numeric" data-margem-colab="${c.id}" data-margem-campo="${k}" value="${Number(c[k]) || 0}" aria-label="${escapeHtml(`${c.nome || "Colaborador"}: ${rotulo}`)}"></label>`;
    lista.innerHTML = pessoas.length
      ? `<p class="text-xs text-slate-500 mb-2">Minutos (0 a 240) que cada pessoa pode trabalhar antes da abertura e depois do fechamento. Deixe 0 para quem segue o horário da empresa.</p><div class="atividades-fora-tabela">${pessoas.map((c) => `<div class="atividades-fora-linha" data-margem-linha="${c.id}"><div class="atividades-fora-nome"><b>${escapeHtml(c.nome || "(sem nome)")}</b><small>${escapeHtml(c.cargo || "")}</small></div>${campo(c, "margemAntes", "Antes da abertura (min)")}${campo(c, "margemDepois", "Depois do fechamento (min)")}</div>`).join("")}</div>`
      : '<p class="text-xs text-slate-500">Cadastre os colaboradores para informar quem faz atividades fora do horário.</p>';
    for (const input of lista.querySelectorAll("[data-margem-colab]"))
      input.onchange = () => {
        const v = Math.round(Math.min(240, Math.max(0, Number(input.value) || 0)) / 5) * 5;
        input.value = String(v);
        const c = state.colaboradores.find((x) => String(x.id) === input.dataset.margemColab);
        if (c) c[input.dataset.margemCampo] = v;
        invalidarEscala();
        saveState();
      };
  }
  function renderDuracaoAlmoco() {
    const campo = document.getElementById("duracao-almoco");
    if (!campo) return;
    const v = Number(state.duracaoAlmoco) > 0 ? String(state.duracaoAlmoco) : "";
    const opcoes = campo.options ? [...campo.options] : null;
    if (opcoes && v && !opcoes.some((o) => o.value === v)) {
      const extra = document.createElement("option");
      extra.value = v;
      extra.textContent = `${v} min`;
      campo.append(extra);
    }
    campo.value = v;
    const aviso = document.getElementById("duracao-almoco-aviso");
    if (!aviso) return;
    const reduzido = !!state.instrumentoColetivo?.intervaloReduzido;
    aviso.textContent = v && Number(v) < 60 && !reduzido
      ? "Sem intervalo reduzido informado no ACT/CCT (aba Tipo de escala), a proposta usa 1h."
      : "";
    aviso.className = `text-xs mt-1 ${aviso.textContent ? "text-amber-700 font-semibold" : ""}`;
    campo.onchange = () => {
      state.duracaoAlmoco = campo.value ? Number(campo.value) : null;
      invalidarEscala();
      saveState();
      renderDuracaoAlmoco();
    };
    renderDuracaoAlmocoDias();
  }
  /* Intervalo diferente por dia da semana (ex.: sábado com 15 min). */
  function renderDuracaoAlmocoDias() {
    const lista = document.getElementById("duracao-almoco-dias");
    if (!lista) return;
    if (!state.duracaoAlmocoPorDia || typeof state.duracaoAlmocoPorDia !== "object") state.duracaoAlmocoPorDia = {};
    const nomes = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
    const dias = [1, 2, 3, 4, 5, 6, 0].filter((d) => (state.diasTrabalho || []).includes(d));
    const opcoes = [["", "Igual aos outros dias"], ["15", "15 min"], ["30", "30 min"], ["45", "45 min"], ["60", "1h"], ["75", "1h15"], ["90", "1h30"], ["105", "1h45"], ["120", "2h"]];
    lista.innerHTML = dias.map((d) => {
      const v = state.duracaoAlmocoPorDia[d] ?? "";
      return `<label class="flex items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm"><span>${nomes[d]}</span><select data-duracao-almoco-dia="${d}" aria-label="Intervalo de ${nomes[d]}" class="px-2 py-1 border border-slate-300 rounded-md text-sm bg-white">${opcoes.map(([valor, texto]) => `<option value="${valor}"${String(v) === valor ? " selected" : ""}>${texto}</option>`).join("")}</select></label>`;
    }).join("");
    const definidos = dias.filter((d) => state.duracaoAlmocoPorDia[d] !== undefined && state.duracaoAlmocoPorDia[d] !== "");
    const wrap = document.getElementById("duracao-almoco-dias-wrap");
    if (wrap && definidos.length) wrap.open = true;
    lista.querySelectorAll("[data-duracao-almoco-dia]").forEach((sel) => {
      sel.onchange = () => {
        const d = sel.dataset.duracaoAlmocoDia;
        if (sel.value) state.duracaoAlmocoPorDia[d] = Number(sel.value);
        else delete state.duracaoAlmocoPorDia[d];
        invalidarEscala();
        saveState();
      };
    });
  }
  function renderJanelasAlmoco() {
    renderDuracaoAlmoco();
    const lista = document.getElementById("janelas-almoco-lista");
    if (!lista) return;
    if (!Array.isArray(state.janelasAlmoco)) state.janelasAlmoco = [];
    const salvar = () => { invalidarEscala(); saveState(); };
    const aviso = document.getElementById("janelas-almoco-aviso");
    const validas = state.janelasAlmoco.filter((j) => Number.isFinite(timeToMin(j.inicio)) && Number.isFinite(timeToMin(j.fim)));
    aviso.textContent = validas.length
      ? ""
      : "Preencha ao menos uma janela. Enquanto não houver janela, a proposta usa a regra automática: almoço entre 3h e 6h após a entrada.";
    aviso.className = `text-xs mt-2 ${validas.length ? "text-slate-500" : "text-amber-700 font-semibold"}`;
    lista.innerHTML = state.janelasAlmoco.map((j, i) => `<div class="flex flex-wrap items-end gap-2" data-janela-almoco="${i}">
      <label class="text-xs font-semibold text-fintria-navySoft">Começa a partir de<input type="time" data-janela-campo="inicio" value="${escapeHtml(j.inicio || "")}" class="mt-1 block px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white"></label>
      <label class="text-xs font-semibold text-fintria-navySoft">Começa até<input type="time" data-janela-campo="fim" value="${escapeHtml(j.fim || "")}" class="mt-1 block px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white"></label>
      ${timeToMin(j.fim) < timeToMin(j.inicio) ? '<span class="text-xs text-slate-500 pb-2">passa da meia-noite</span>' : ""}
      <button type="button" data-janela-remover="${i}" class="text-sm text-red-700 underline pb-2" aria-label="Remover janela ${i + 1}">Remover</button></div>`).join("");
    for (const linha of lista.querySelectorAll("[data-janela-almoco]")) {
      const i = Number(linha.dataset.janelaAlmoco);
      for (const input of linha.querySelectorAll("[data-janela-campo]"))
        input.onchange = () => { state.janelasAlmoco[i][input.dataset.janelaCampo] = input.value; salvar(); renderJanelasAlmoco(); };
      linha.querySelector("[data-janela-remover]").onclick = () => { state.janelasAlmoco.splice(i, 1); salvar(); renderJanelasAlmoco(); };
    }
    document.getElementById("janelas-almoco-adicionar").onclick = () => {
      state.janelasAlmoco.push(state.janelasAlmoco.length ? { inicio: "", fim: "" } : { inicio: "11:00", fim: "14:00" });
      salvar(); renderJanelasAlmoco();
      lista.querySelector("[data-janela-almoco]:last-child input")?.focus();
    };
  }
  /* Pausas além do almoço (café): horário do relógio e duração; quem não tem é desmarcado. */
  let observandoPausas = false;
  function renderPausasExtras() {
    const lista = document.getElementById("pausas-extras-lista");
    if (!lista) return;
    // A lista de colaboradores acompanha o cadastro: atualiza quando a seção aparece.
    const Observer = document.defaultView?.IntersectionObserver;
    if (Observer && !observandoPausas) {
      observandoPausas = true;
      new Observer((itens) => { if (itens.some((i) => i.isIntersecting)) renderPausasExtras(); }).observe(document.getElementById("pausas-extras"));
    }
    if (!Array.isArray(state.pausasExtras)) state.pausasExtras = [];
    // A carga calculada pelos horários do colaborador desconta as pausas fora da jornada.
    const salvar = () => {
      for (const c of state.colaboradores) if (c.quadroDominio) atualizarPerfilDominio(c, state);
      invalidarEscala(); saveState();
    };
    const duracoes = [5, 10, 15, 20, 30];
    const aviso = document.getElementById("pausas-extras-proprias");
    if (aviso) {
      aviso.textContent = avisoPausasProprias(state.colaboradores);
      aviso.hidden = !aviso.textContent;
    }
    lista.innerHTML = state.pausasExtras.map((p, i) => `<div class="pausa-linha" data-pausa-extra="${i}"><div class="flex flex-wrap items-end gap-2">
      <label class="text-xs font-semibold text-fintria-navySoft">Começa às<input type="time" data-pausa-campo="inicio" value="${escapeHtml(p.inicio || "")}" class="mt-1 block px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white"></label>
      <label class="text-xs font-semibold text-fintria-navySoft">Duração<select data-pausa-campo="duracao" class="mt-1 block px-2.5 py-2 border border-slate-300 rounded-md text-sm bg-white">${duracoes.map((m) => `<option value="${m}"${Number(p.duracao) === m ? " selected" : ""}>${m} min</option>`).join("")}</select></label>
      ${camposDiasPausa(p, `Pausa ${i + 1}`)}
      <button type="button" data-pausa-remover="${i}" class="text-sm text-red-700 underline pb-2" aria-label="Remover pausa ${i + 1}">Remover</button></div>
      ${camposQuemFaz(p, i, state.colaboradores)}</div>`).join("");
    for (const linha of lista.querySelectorAll("[data-pausa-extra]")) {
      const i = Number(linha.dataset.pausaExtra);
      for (const campo of linha.querySelectorAll("[data-pausa-campo]"))
        campo.onchange = () => {
          state.pausasExtras[i][campo.dataset.pausaCampo] = campo.dataset.pausaCampo === "duracao" ? Number(campo.value) : campo.value;
          salvar(); renderPausasExtras();
        };
      for (const box of linha.querySelectorAll("[data-pausa-dia]"))
        box.onchange = () => {
          if (!marcarDiaPausa(state.pausasExtras[i], Number(box.dataset.pausaDia), box.checked)) { box.checked = true; return; }
          salvar();
        };
      const quem = linha.querySelector("[data-pausa-quem]");
      for (const box of linha.querySelectorAll("[data-pausa-quem-colab]"))
        box.onchange = () => {
          if (!marcarQuemFaz(state.pausasExtras[i], box.dataset.pausaQuemColab, box.checked, state.colaboradores)) { box.checked = true; return; }
          quem.querySelector("summary span").textContent = textoQuemFaz(state.pausasExtras[i], state.colaboradores);
          salvar();
        };
      linha.querySelector("[data-pausa-remover]").onclick = () => { state.pausasExtras.splice(i, 1); salvar(); renderPausasExtras(); };
    }
    document.getElementById("pausas-extras-adicionar").onclick = () => {
      const sugestao = ["09:30", "15:00"][state.pausasExtras.length] || "";
      state.pausasExtras.push({ inicio: sugestao, duracao: 15 });
      salvar(); renderPausasExtras();
      lista.querySelector("[data-pausa-extra]:last-child input")?.focus();
    };
    const contagem = document.getElementById("pausas-contagem");
    if (contagem) {
      contagem.value = state.pausasContagem === "fora" ? "fora" : "dentro";
      contagem.onchange = () => { state.pausasContagem = contagem.value; salvar(); renderPausasExtras(); };
      const aviso = document.getElementById("pausas-contagem-aviso");
      aviso.className = `text-xs mb-3 ${contagem.value === "fora" ? "text-amber-800" : "text-slate-500"}`;
      aviso.textContent = contagem.value === "fora"
        ? "A saída avança o tempo das pausas, até o fechamento. Quando o funcionamento não permite sair depois, o almoço diminui antes, até o mínimo legal (1h, ou o reduzido do ACT/CCT); o que ainda não couber sai das horas do dia e aparece como carga a completar. Atenção: pausa que não conta como trabalho precisa estar prevista em acordo ou convenção coletiva; sem isso, a Súmula 118 do TST a considera tempo à disposição e ela deve ser paga."
        : "Pausa dada pela empresa e não prevista em lei conta como tempo trabalhado (Súmula 118 do TST): não reduz as horas nem muda a saída.";
    }
    const quem = document.getElementById("pausas-extras-quem");
    const caixa = document.getElementById("pausas-extras-colaboradores");
    quem.hidden = !state.pausasExtras.length || !state.colaboradores.length;
    caixa.innerHTML = state.colaboradores.map((c) => `<label class="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-sm"><input type="checkbox" data-pausa-colaborador="${escapeHtml(String(c.id))}"${c.semPausasExtras ? "" : " checked"}><span class="min-w-0 break-words">${escapeHtml(c.nome || "(sem nome)")}${Array.isArray(c.pausasExtras) && !c.semPausasExtras ? ' <span class="text-xs text-slate-500">(horários próprios na escala atual)</span>' : ""}</span></label>`).join("");
    for (const box of caixa.querySelectorAll("[data-pausa-colaborador]"))
      box.onchange = () => {
        const c = state.colaboradores.find((x) => String(x.id) === box.dataset.pausaColaborador);
        if (!c) return;
        if (box.checked) delete c.semPausasExtras;
        else c.semPausasExtras = true;
        salvar();
      };
  }
  function renderJornadaSection() {
    const tg24 = document.getElementById("tg-24h");
    if (tg24) {
      tg24.checked = !!state.funcionamento24h;
      document.getElementById("aviso-24h").hidden = !state.funcionamento24h;
      tg24.onchange = (e) => {
        state.funcionamento24h = e.target.checked;
        invalidarEscala();
        saveState();
        renderJornadaSection();
      };
    }
    renderMargemFuncionamento();
    renderJanelasAlmoco();
    renderPausasExtras();
    const oculta = ["12x36"].includes(state.tipoEscala);
    document.getElementById("ciclo-12x36-config").hidden = !oculta;
    document.getElementById("dias-trabalho-wrap").style.display = oculta
      ? "none"
      : "block";
    document.getElementById("tg-horario-dia").checked =
      state.horarioPorDia && state.tipoEscala !== "12x36";
    document.getElementById("tg-horario-dia").disabled =
      state.tipoEscala === "12x36";
    document.getElementById("tg-turnos").checked =
      state.turnosRevezamento && state.tipoEscala !== "12x36";
    document.getElementById("tg-turnos").disabled =
      state.tipoEscala === "12x36";
    Object.entries(JMAP).forEach(
      ([id, field]) =>
        (document.getElementById(id).value = state.jornada[field]),
    );
    document.getElementById("entrada-turno-b").value = state.entradaTurnoB;
    document.getElementById("ancora-12x36").value = state.ancora12x36;
    document
      .getElementById("jornada-padrao-grid")
      .classList.toggle(
        "hidden",
        state.horarioPorDia && state.tipoEscala !== "12x36",
      );
    document
      .getElementById("jornada-por-dia-wrap")
      .classList.toggle(
        "hidden",
        !state.horarioPorDia || state.tipoEscala === "12x36",
      );
    if (state.horarioPorDia) renderJornadaPorDia();
    refreshDiasTrabalho();
    renderResumoTurnos();
    renderFolgasSection();
    atualizarCargaSemanalMsg();
  }

  function renderJornadaPorDia() {
    const wrap = document.getElementById("jornada-por-dia-wrap");
    const dias = [...state.diasTrabalho].sort((a, b) => a - b);
    if (!dias.length) {
      wrap.innerHTML =
        '<p class="text-slate-500 text-sm">Selecione os dias trabalhados para configurar os horários.</p>';
      return;
    }
    wrap.innerHTML = dias
      .map((day) => {
        const j = state.jornadaPorDia[day] || state.jornada;
        return `<div class="grid grid-cols-2 md:grid-cols-5 gap-2.5 items-end border border-slate-200 rounded-lg p-3 bg-slate-50">
      <div class="text-sm font-semibold text-fintria-navy">${DIAS_SEMANA[day]}</div>
      <div><label class="block text-xs font-semibold text-fintria-navySoft mb-1">Entrada</label><input type="time" data-day="${day}" data-field="entrada" value="${j.entrada}" class="w-full px-2 py-1.5 border border-slate-300 rounded-md text-sm"></div>
      <div><label class="block text-xs font-semibold text-fintria-navySoft mb-1">Int. início</label><input type="time" data-day="${day}" data-field="intInicio" value="${j.intInicio}" class="w-full px-2 py-1.5 border border-slate-300 rounded-md text-sm"></div>
      <div><label class="block text-xs font-semibold text-fintria-navySoft mb-1">Int. fim</label><input type="time" data-day="${day}" data-field="intFim" value="${j.intFim}" class="w-full px-2 py-1.5 border border-slate-300 rounded-md text-sm"></div>
      <div><label class="block text-xs font-semibold text-fintria-navySoft mb-1">Saída</label><input type="time" data-day="${day}" data-field="saida" value="${j.saida}" class="w-full px-2 py-1.5 border border-slate-300 rounded-md text-sm"></div>
    </div>`;
      })
      .join("");
    wrap.querySelectorAll("input").forEach((inp) => {
      inp.onchange = (e) => {
        const day = Number(e.target.dataset.day),
          field = e.target.dataset.field;
        if (!state.jornadaPorDia[day])
          state.jornadaPorDia[day] = { ...state.jornada };
        state.jornadaPorDia[day][field] = e.target.value;
        invalidarEscala();
        atualizarCargaSemanalMsg();
        saveState();
      };
    });
  }

  function renderFolgasSection() {
    const comercio = document.getElementById("tg-comercio");
    if (comercio) {
      comercio.checked = state.atividadeComercio === true;
      document.getElementById("tg-domingos-autorizados").checked = state.domingosPermitidos === true;
      document.getElementById("domingos-autorizados-wrap").hidden = !comercio.checked;
    }
    const tipo = document.getElementById("folga-tipo");
    const fixa = state.modeloEscala === "fixa";
    tipo.querySelector('option[value="rotativa"]').disabled = fixa;
    const fimSemana = state.tipoEscala === "5x2" && state.folgasFimSemana;
    document.getElementById("folga-fim-semana-opcao").disabled =
      state.tipoEscala !== "5x2";
    tipo.value = fimSemana ? "fim_semana" : fixa ? "fixa" : state.folgaTipo;
    // Motivo de cada opção indisponível, com a etapa onde a escolha é feita.
    const bloqueios = [
      fixa && ["Rotativas", "disponível na escala mensal dinâmica. Para usar, mude em Configuração → “Como deseja organizar a escala?” → Mensal dinâmica; no padrão fixo a mesma semana se repete e não há rodízio."],
      state.tipoEscala !== "5x2" && ["Sábado e domingo", `disponível no tipo de escala 5×2 (atual: ${state.tipoEscala === "12x36" ? "12×36" : "6×1"}). Para usar, mude em Tipo de escala. Para a proposta 5×2, escolha “Sábado e domingo” em Folgas da proposta, na etapa Conversão e comparação.`],
    ].filter(Boolean);
    const lista = document.getElementById("folga-tipo-bloqueios");
    if (lista) {
      lista.hidden = !bloqueios.length;
      lista.innerHTML = bloqueios.map(([opcao, motivo]) => `<li><b>${opcao}</b>: ${motivo}</li>`).join("");
    }
    tipo.querySelector('option[value="rotativa"]').title = fixa ? bloqueios[0][1] : "";
    document.getElementById("folga-fim-semana-opcao").title = state.tipoEscala !== "5x2" ? bloqueios.at(-1)[1] : "";
    document.getElementById("folga-dias-wrap").hidden = fimSemana;
    document.getElementById("folga-dias-label").textContent =
      fixa || state.folgaTipo === "fixa"
        ? "Dias para folgas fixas adicionais"
        : "Dias permitidos para rotação";
    document.getElementById("folga-modelo-explicacao").textContent = fixa
      ? "No padrão fixo, as folgas se repetem toda semana. Dias não operacionais e restrições semanais já contam como repouso; os primeiros dias permitidos completam as folgas adicionais. Na conversão, as folgas são fixadas por colaborador para buscar cobertura, só nos dias marcados quando eles bastam para as folgas da 5×2. Feriados não alteram esse padrão."
      : fimSemana
      ? "Todos os colaboradores folgam aos sábados e domingos, em todas as semanas. Os dias operacionais da empresa permanecem como cadastrados. Um feriado não trabalhado durante a semana não desloca essas folgas fixas e pode resultar em um dia adicional sem expediente."
      : state.folgaTipo === "fixa"
        ? "Dias não operacionais já contam como folga. As folgas adicionais são escolhidas sempre nos primeiros dias permitidos selecionados, até completar a quantidade da escala. Na proposta 5×2, a nova folga fica nos dias marcados quando eles bastam para as duas folgas; se não bastam (ex.: só o domingo), pode ir para qualquer dia de funcionamento. Para garantir sábado e domingo, use o modelo pronto do 5×2."
        : "Dias não operacionais e feriados não trabalhados já contam como folga. As folgas restantes alternam só entre os dias selecionados — inclusive na proposta 5×2 e na busca de ajustes, também para quem tem horário importado. Se esses dias não bastarem para cobrir a operação, o horário fica descoberto; a folga não vai para outro dia. Única exceção: o domingo de repouso previsto em lei (comércio a cada 3 semanas, empregadas a cada 2, demais a cada 4). Folga fixa de todos (ex.: segunda) = dia em que a empresa não funciona (aba Jornada); de uma pessoa só = restrição individual. O modelo de sábado e domingo está disponível na escala 5×2.";
    tipo.onchange = (e) => {
      state.folgasFimSemana = e.target.value === "fim_semana";
      if (!state.folgasFimSemana) state.folgaTipo = e.target.value;
      invalidarEscala();
      renderFolgasSection();
      saveState();
    };

    const cobertura = document.getElementById("folga-cobertura");
    cobertura.value = state.folgaCobertura;
    cobertura.onchange = (e) => {
      state.folgaCobertura = e.target.value;
      invalidarEscala();
      saveState();
    };

    refreshFolgaPermitidos();
  }

  const JMAP = {
    "j-entrada": "entrada",
    "j-int-ini": "intInicio",
    "j-int-fim": "intFim",
    "j-saida": "saida",
  };
  return {
    renderResumoTurnos,
    renderPicker,
    refreshDiasTrabalho,
    refreshFolgaPermitidos,
    renderJornadaSection,
    renderJornadaPorDia,
    renderFolgasSection,
    bindEvents,
  };
  function bindEvents() {
    Object.entries(JMAP).forEach(([id, field]) => {
      const el = document.getElementById(id);
      el.value = state.jornada[field];
      el.onchange = (e) => {
        state.jornada[field] = e.target.value;
        invalidarEscala();
        atualizarCargaSemanalMsg();
        saveState();
      };
    });

    document.getElementById("tg-horario-dia").onchange = (e) => {
      state.horarioPorDia = e.target.checked;
      invalidarEscala();
      renderJornadaSection();
      saveState();
    };

    const comercio = document.getElementById("tg-comercio");
    const autorizados = document.getElementById("tg-domingos-autorizados");
    const renderDomingos = () => {
      comercio.checked = state.atividadeComercio === true;
      autorizados.checked = state.domingosPermitidos === true;
      document.getElementById("domingos-autorizados-wrap").hidden = !comercio.checked;
    };
    comercio.onchange = (e) => {
      state.atividadeComercio = e.target.checked;
      renderDomingos();
      invalidarEscala();
      saveState();
    };
    autorizados.onchange = (e) => {
      state.domingosPermitidos = e.target.checked;
      invalidarEscala();
      saveState();
    };
    renderDomingos();

    document.getElementById("tg-turnos").onchange = (e) => {
      state.turnosRevezamento = e.target.checked;
      aplicarTurnos();
    };

    document.getElementById("entrada-turno-b").onchange = (e) => {
      if (!Number.isFinite(timeToMin(e.target.value))) return;
      state.entradaTurnoB = e.target.value;
      aplicarTurnos();
    };
    document.getElementById("ancora-12x36").onchange = (e) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
      state.ancora12x36 = e.target.value;
      invalidarEscala();
      saveState();
    };
  }
}
