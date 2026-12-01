/* Depois de editar o horário de um dia na grade: pergunta se o mesmo horário deve ser
 * replicado para outros dias da semana (só dias de trabalho; folgas não mudam). */
import { closeDialog } from "./motion.js";
import { botoesSelecao } from "./selecao-em-massa.js";
import { aplicarHorarioManual } from "../domain/horario-manual.js";
import { encaixarNoFuncionamento } from "../domain/troca-dias.js";
import { dateFromKey, getMonday, formatDateBR } from "../domain/datas-horas.js";

const ORDEM = [1, 2, 3, 4, 5, 6, 0];
const NOMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const trabalha = (d) => ["T", "FE"].includes(d.status);
const assinatura = (d) => [d.entradaMin, d.saidaMin, d.intervaloInicioMin ?? "", d.intervaloFimMin ?? ""].join("|");
const semanaDe = (data) => getMonday(dateFromKey(data)).getTime();

/** Dias de trabalho de destino conforme os dias da semana e o alcance escolhidos.
 * "todos": todos os dias de trabalho do mês, mesmo quando as semanas têm dias de
 * trabalho e folgas diferentes (na fixa, todos os dias de trabalho da semana). */
export function destinosReplicacao(state, colaboradorId, data, weekdays, escopo) {
  const r = state.escalaGerada.resultado.find((x) => x.colaborador.id === colaboradorId);
  const fixa = state.modeloEscala === "fixa";
  const mes = data.slice(0, 7);
  if (escopo === "todos") {
    const todos = r.dias.filter((d) => d.data !== data && trabalha(d) && (fixa ? d.weekday !== r.dias.find((x) => x.data === data)?.weekday : d.data.slice(0, 7) === mes));
    return fixa ? [...new Map(todos.map((d) => [d.weekday, d])).values()] : todos;
  }
  // No mês inteiro, o próprio dia da semana editado também vale nas outras semanas.
  const editado = r.dias.find((d) => d.data === data)?.weekday;
  const dias = new Set([...weekdays, ...(!fixa && escopo === "mes" ? [editado] : [])]);
  const candidatos = r.dias.filter((d) => d.data !== data && dias.has(d.weekday) && trabalha(d) &&
    (fixa || (escopo === "semana" ? semanaDe(d.data) === semanaDe(data) : d.data.slice(0, 7) === mes)));
  // Na escala fixa, um dia por dia da semana basta: a edição vale para todas as semanas.
  return fixa ? [...new Map(candidatos.map((d) => [d.weekday, d])).values()] : candidatos;
}

/** Aplica o horário aos destinos, um a um. Em dia com funcionamento diferente
 * (ex.: sábado reduzido), o horário é encaixado no funcionamento desse dia, com a
 * pausa pela duração, quando ajustarReduzidos; dias que não aceitam ficam de fora. */
export function replicarHorario(state, colaboradorId, destinos, status, jornada, { ajustarReduzidos = true } = {}) {
  let escala = state.escalaGerada;
  const aplicados = [], ignorados = [], ajustados = [];
  for (const d of destinos) {
    const atual = { ...state, escalaGerada: escala };
    const st = d.status === "FE" ? "FE" : status === "FE" && !d.feriado ? "T" : d.status;
    try {
      escala = aplicarHorarioManual(atual, colaboradorId, d.data, st, jornada);
      aplicados.push(d);
      continue;
    } catch (e) {
      const encaixe = ajustarReduzidos ? encaixarNoFuncionamento(atual, colaboradorId, d, jornada) : null;
      if (encaixe) {
        try {
          escala = aplicarHorarioManual(atual, colaboradorId, d.data, st, encaixe);
          aplicados.push(d);
          ajustados.push({ dia: d, horario: encaixe });
          continue;
        } catch (e2) {
          ignorados.push({ dia: d, motivo: e2.message.split("\n")[0] });
          continue;
        }
      }
      ignorados.push({ dia: d, motivo: e.message.split("\n")[0] });
    }
  }
  return { escala, aplicados, ignorados, ajustados };
}

const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const horarioDoDia = (d) => ({ entrada: hhmm(d.entradaMin), saida: hhmm(d.saidaMin),
  intInicio: d.intervaloInicioMin != null ? hhmm(d.intervaloInicioMin) : "", intFim: d.intervaloFimMin != null ? hhmm(d.intervaloFimMin) : "" });
const textoHorario = (h) => `${h.entrada}–${h.saida}${h.intInicio ? ` (intervalo ${h.intInicio}–${h.intFim})` : " (sem intervalo)"}`;

/** Diálogo: alcance (todos os dias de trabalho, dias da semana escolhidos em todas
 * as semanas ou só nesta semana) e encaixe nos dias de funcionamento reduzido. */
export function perguntarReplicacao(env, state, colaboradorId, diaEditado, antes, jornada = null) {
  const { document } = env;
  const r = state.escalaGerada.resultado.find((x) => x.colaborador.id === colaboradorId);
  const fixa = state.modeloEscala === "fixa";
  const mes = diaEditado.data.slice(0, 7);
  const doMes = (d) => fixa || d.data.slice(0, 7) === mes;
  const disponiveis = ORDEM.filter((w) => w !== diaEditado.weekday &&
    r.dias.some((d) => d.weekday === w && trabalha(d) && doMes(d)));
  const outrasSemanas = !fixa && r.dias.some((d) => d.data !== diaEditado.data && d.weekday === diaEditado.weekday && trabalha(d) && doMes(d));
  if (!disponiveis.length && !outrasSemanas) return Promise.resolve(null);
  // Já marcados: dias com o mesmo horário de antes, ou com a versão dele encaixada
  // no funcionamento reduzido daquele dia (ex.: o sábado do mesmo padrão).
  const horarioAntes = trabalha(antes) ? horarioDoDia(antes) : null;
  const mesmoPadrao = (d) => {
    if (assinatura(d) === assinatura(antes)) return true;
    const encaixe = horarioAntes && encaixarNoFuncionamento(state, colaboradorId, d, horarioAntes);
    return !!encaixe && JSON.stringify(horarioDoDia(d)) === JSON.stringify(encaixe);
  };
  const mesmoHorario = new Set(r.dias.filter((d) => trabalha(d) && doMes(d) && mesmoPadrao(d)).map((d) => d.weekday));
  // Dias da semana em que o novo horário não cabe no funcionamento: mostra o encaixe.
  const reduzidos = jornada ? disponiveis.map((w) => {
    const d = r.dias.find((x) => x.weekday === w && trabalha(x) && doMes(x));
    const encaixe = d && encaixarNoFuncionamento(state, colaboradorId, d, jornada);
    return encaixe ? `${NOMES[w]}: ${textoHorario(encaixe)}` : null;
  }).filter(Boolean) : [];
  const todosMarcados = disponiveis.every((w) => mesmoHorario.has(w));
  const padrao = todosMarcados ? "todos" : "mes";
  return new Promise((resolve) => {
    const anterior = document.activeElement;
    const dialog = document.createElement("dialog");
    dialog.className = "app-dialog replicar-dialog no-print";
    dialog.dataset.replicarHorario = "";
    dialog.dataset.appDialog = "replicar";
    dialog.setAttribute("aria-labelledby", "replicar-titulo");
    const radio = (valor, texto) => `<label><input type="radio" name="replicar-escopo" value="${valor}"${valor === padrao ? " checked" : ""}> ${texto}</label>`;
    dialog.innerHTML = `<form method="dialog"><header><span class="app-dialog-symbol" aria-hidden="true">⇄</span><h2 id="replicar-titulo">Replicar este horário?</h2></header>
      <p>O horário de ${fixa ? NOMES[diaEditado.weekday].toLowerCase() : `${NOMES[diaEditado.weekday].toLowerCase()}, ${formatDateBR(dateFromKey(diaEditado.data))}`} foi alterado${jornada ? ` para ${textoHorario(jornada)}` : ""}. Escolha onde ${r.colaborador.nome} deve ter o mesmo horário. Folgas não mudam.</p>
      <fieldset class="replicar-escopo"><legend>Alcance</legend>
        ${radio("todos", fixa ? "Todos os dias de trabalho da semana" : "Todos os dias de trabalho do mês (mesmo nas semanas com folga em outros dias)")}
        ${radio("mes", fixa ? "Só os dias da semana marcados abaixo" : "Dias da semana marcados abaixo, em todas as semanas do mês")}
        ${fixa ? "" : radio("semana", "Dias da semana marcados abaixo, só nesta semana")}
      </fieldset>
      <fieldset class="replicar-dias" data-replicar-dias><legend>Dias da semana</legend>${disponiveis.length > 1 ? botoesSelecao("[data-replicar-horario] [data-replicar-dia]", "dias da semana") : ""}${disponiveis.map((w) => `<label><input type="checkbox" data-replicar-dia="${w}"${mesmoHorario.has(w) ? " checked" : ""}> ${NOMES[w]}</label>`).join("")}</fieldset>
      ${reduzidos.length ? `<fieldset class="replicar-escopo"><legend>Dias com funcionamento reduzido</legend><label><input type="checkbox" data-replicar-ajustar checked> Encaixar o horário no funcionamento desses dias, com a pausa pela duração</label><p class="replicar-nota" data-replicar-reduzidos>${reduzidos.map((x) => x.replace(/[<>&]/g, "")).join("<br>")}</p></fieldset>` : ""}
      <p class="replicar-nota">Já marcados: dias que tinham o mesmo horário (ou a versão reduzida dele) antes da alteração.</p>
      <div class="app-dialog-actions"><button type="button" data-replicar-nao>Não replicar</button><button type="submit" data-dialog-accept data-replicar-sim>Replicar</button></div></form>`;
    const dias = dialog.querySelector("[data-replicar-dias]");
    const atualizar = () => {
      const todos = dialog.querySelector('[name="replicar-escopo"]:checked')?.value === "todos";
      for (const x of dias.querySelectorAll("input")) x.disabled = todos;
      dias.toggleAttribute("data-desativado", todos);
    };
    dialog.addEventListener("change", atualizar);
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
      const weekdays = [...dialog.querySelectorAll("[data-replicar-dia]:checked")].map((x) => Number(x.dataset.replicarDia));
      const escopo = dialog.querySelector('[name="replicar-escopo"]:checked').value;
      const ajustarReduzidos = dialog.querySelector("[data-replicar-ajustar]")?.checked ?? true;
      fim(escopo === "todos" || weekdays.length || (escopo === "mes" && !fixa) ? { weekdays, escopo, ajustarReduzidos } : null);
    });
    dialog.querySelector("[data-replicar-nao]").addEventListener("click", () => fim(null));
    dialog.addEventListener("cancel", (e) => { e.preventDefault(); fim(null); });
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector("[data-replicar-sim]").focus({ preventScroll: true });
  });
}
