import { escapeHtml as e } from "../shared/formatacao.js";
import { fmtHoras, minToTime, formatDateBR, dateFromKey } from "../domain/datas-horas.js";
import { escalaFixa, explicacaoSemanaFixa } from "../domain/modelo-escala.js";
import { renderDiagnosticoEquipe } from "./diagnostico-equipe.js";
import { analisarRateioSemanal } from "../domain/rateio-semanal.js";
import { consecutivosNoMes } from "../domain/folga-consecutiva.js";
import { janelasAlmoco } from "../domain/politica-intervalo.js";

const titulos = {
  suficiente: "O quadro atual é suficiente para cobrir a operação informada nesta proposta 5×2.",
  insuficiente: "O quadro atual é insuficiente para manter esta operação nas condições cadastradas.",
  ajustes: "A proposta precisa de ajustes de horários ou distribuição.",
  incompativel: "A operação está coberta, mas há incompatibilidades a corrigir.",
  nao_avaliada: "Ainda não é possível concluir se o quadro atual é suficiente.",
};
const motivosRateio = {
  aplicado: "Carga semanal distribuída nos horários da proposta.",
  janela: "Os horários disponíveis não comportam todo o alvo semanal; reveja a janela de trabalho, os dias permitidos e o intervalo mínimo aplicável.",
  disponibilidade: "Os dias de trabalho disponíveis não comportam a distribuição habitual; confira férias, afastamentos, folgas e restrições individuais.",
  revezamento_quinzenal: "Semana com sábado no revezamento quinzenal: o sábado reduzido deixa a semana abaixo do alvo; na semana seguinte, de segunda a sexta, o alvo é cumprido. Sem redução de salário nem da carga contratual (art. 2º da EC 141).",
  fundamento_coletivo: "A distribuição exigiria ultrapassar o limite diário autorizado. Confira o período da distribuição transitória sem ACT/CCT ou a vigência e as condições do instrumento coletivo informado.",
};
const numeros = (m) => `<div class="diagnostico-indicadores"><button type="button" data-conv-ir="analise" data-alerta="${m.faltantesDepois > 0}"><span>Horas-pessoa descobertas</span><strong>${fmtHoras(m.faltantesDepois)}</strong><small>Antes: ${fmtHoras(m.faltantesAntes)}</small></button><button type="button" data-conv-ir="atencao" data-erro="${m.erros > 0}"><span>Incompatibilidades</span><strong>${m.erros}</strong><small>Conferir antes de adotar</small></button><button type="button" data-conv-ir="atencao" data-alerta="${m.pendencias > 0}"><span>Alertas e pendências</span><strong>${m.pendencias}</strong><small>Detalhes na validação da escala</small></button></div>`;
export function renderResumoConversao(c) {
  const m = c.comparacao, inferida = m.baseCobertura === "escala_atual";
  return `<section class="diagnostico-executivo" data-situacao="${c.desatualizada ? "ajustes" : e(m.status)}" aria-label="Resumo da proposta"><div class="diagnostico-executivo-texto"><span class="diagnostico-etiqueta">${c.desatualizada ? "Recalcular proposta" : "Decisão sobre a nova escala"}</span><h3>${c.desatualizada ? "Comparação desatualizada — conclusão suspensa." : inferida && m.status === "insuficiente" ? "Para manter a presença atual, será necessário reforçar a equipe ou rever a operação." : inferida && m.status === "suficiente" ? "A proposta mantém a presença observada na escala atual." : titulos[m.status]}</h3><p>${inferida ? "Referência estimada a partir dos horários efetivamente trabalhados na escala atual. Não é uma demanda operacional confirmada; os intervalos não contam como presença. A conclusão vale se a empresa precisar manter essa mesma cobertura." : "Análise das faixas, funções e quantidades informadas na cobertura operacional."}</p></div>${numeros(m)}<p class="diagnostico-proximo"><b>Próximo passo:</b> ${c.desatualizada ? "Gere uma nova proposta antes de decidir ou exportar." : m.erros ? "Corrija as incompatibilidades da escala. Depois, reavalie os horários descobertos." : m.status === "insuficiente" ? "Confira as funções e horários indicados no diagnóstico. Planeje reforço, cobertura parcial ou revisão da operação; o pico de faltantes não é o total exato de contratações." : m.faltantesDepois ? "Teste os ajustes de cobertura e revise as disponibilidades. Lacunas de distribuição, isoladamente, não comprovam necessidade de contratar." : "Confira a grade e os intervalos antes de salvar e compartilhar."}</p>${c.desatualizada ? "" : contratacao(m)}</section>`;
}
/** Contratação: sugestão para incluir na proposta, as pessoas já incluídas e a
 * simulação manual (sempre disponível, mesmo sem falta de capacidade). */
/** Carga contratual: "21h45", "30h". */
const carga = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`; };
const SIGLAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** "Seg a Sex 10:00–14:00; Sáb 08:00–14:00": agrupa dias seguidos com o mesmo horário. */
function horariosTexto(horarios) {
  const grupos = [];
  for (const h of [...horarios].sort((a, b) => ((a.dia + 6) % 7) - ((b.dia + 6) % 7))) {
    const g = grupos.at(-1), faixa = `${h.entrada}–${h.saida}`;
    if (g && g.faixa === faixa && (g.ultimo + 1) % 7 === h.dia) { g.ultimo = h.dia; g.n++; }
    else grupos.push({ primeiro: h.dia, ultimo: h.dia, faixa, n: 1 });
  }
  return grupos.map((g) => `${SIGLAS[g.primeiro]}${g.n > 1 ? ` a ${SIGLAS[g.ultimo]}` : ""} ${g.faixa}`).join("; ");
}
function contratacao(m) {
  const incluidos = m.contratados || [], sugestao = m.contratacaoSugerida || [];
  let bloco = "";
  if (incluidos.length)
    bloco = `<div class="conv-contratacao" data-conv-contratados><p><b>Inclui ${incluidos.length} pessoa(s) a contratar:</b> ${incluidos.map((x) => `${e(x.nome)} (${carga(x.horasSemana)})`).join(", ")}. Os horários e folgas estão na grade.${sugestao.length ? ` Ainda falta capacidade: sugestão de mais ${sugestao.map((x) => `${x.quantidade} ${e(x.funcao)}`).join(", ")}.` : ""}</p><div class="conv-botoes">${sugestao.length ? `<button type="button" class="conv-btn conv-btn-pri" data-conv-contratar>Incluir mais na proposta</button>` : ""}<button type="button" class="conv-btn" data-conv-sem-contratacao>Remover contratações</button></div></div>`;
  else if (sugestao.length)
    bloco = `<div class="conv-contratacao" data-conv-sugestao-contratacao><p><b>Contratação sugerida:</b> ${sugestao.map((x) => `${x.quantidade} ${e(x.funcao)} (${carga(x.horasSemana)})`).join(", ")}, com carga e horário calculados a partir dos horários descobertos. Inclua na proposta para ver o horário e as folgas de quem será contratado.</p><div class="conv-botoes"><button type="button" class="conv-btn conv-btn-pri" data-conv-contratar>Incluir na proposta</button></div></div>`;
  const funcoes = m.funcoesContratacao || [];
  if (!funcoes.length) return bloco;
  const descoberto = (m.descobertoPorFuncao || []).filter((d) => d.horasDescobertas > 0);
  const topo = descoberto.find((d) => d.sugestao.length);
  const funcaoPadrao = topo && funcoes.some((f) => f.toLocaleLowerCase("pt-BR") === topo.funcao.toLocaleLowerCase("pt-BR")) ? topo.funcao : funcoes[0];
  const horasPadrao = topo?.sugestao[0]?.horasSemana || m.cargaContratacao || 40;
  const textoSugestao = (d) => d.sugestao.length
    ? d.sugestao.map((x) => `${x.quantidade} pessoa${x.quantidade > 1 ? "s" : ""} de ${carga(x.horasSemana)}/semana${x.horarios?.length ? ` (${horariosTexto(x.horarios)})` : ""}`).join(" + ")
    : "Menos de 2h por semana: ajuste horários em vez de contratar";
  const resumo = descoberto.length
    ? `<div class="conv-simular-resumo"><p><b>Horas-pessoa descobertas por função</b> no mês da proposta, com a sugestão de contratação. Para cada pessoa, o sistema sugere o horário de cada dia onde a função fica descoberta (turno mínimo de 4h, com a pausa legal) e a carga semanal que cabe nesses horários em até cinco dias, limitada a ${m.cargaContratacao || 40}h. Quando faltam várias pessoas ao mesmo tempo, cada contratação cobre uma camada.</p>
      <table data-conv-descoberto><thead><tr><th scope="col">Função</th><th scope="col">Descobertas no mês</th><th scope="col">Pior semana</th><th scope="col">Faltam ao mesmo tempo</th><th scope="col">Sugestão</th><th scope="col"><span class="conv-sr">Ação</span></th></tr></thead><tbody>
      ${descoberto.map((d, i) => `<tr><th scope="row">${e(d.funcao)}</th><td>${carga(d.horasDescobertas)}</td><td>${carga(d.piorSemana)}</td><td>${d.pico}</td><td>${e(textoSugestao(d))}</td><td>${d.sugestao.length ? `<button type="button" class="conv-btn conv-btn-pri" data-conv-simular-sugestao="${i}">Incluir sugestão</button>` : ""}</td></tr>`).join("")}
      </tbody></table><p class="conv-simular-nota">Lacunas que a busca de ajustes consegue fechar não exigem contratação: confira “Buscar ajustes de cobertura” antes de decidir.</p></div>`
    : `<p>Não há horas descobertas na proposta. Se quiser, simule uma contratação mesmo assim.</p>`;
  return bloco + `<details class="conv-contratacao conv-simular" data-conv-simular-contratacao${descoberto.length && !incluidos.length ? " open" : ""}><summary>Simular contratação</summary>${resumo}<p>Ou escolha manualmente: inclui na proposta uma pessoa fictícia (“A contratar”), com horário e folgas na grade. Ela não entra na escala atual nem nos termos aditivos.</p><div class="conv-simular-campos">
    <label>Função<select data-conv-simular-funcao>${funcoes.map((f) => `<option value="${e(f)}"${f === funcaoPadrao ? " selected" : ""}>${e(f)}</option>`).join("")}</select></label>
    <label>Carga semanal (h)<input type="number" data-conv-simular-horas min="1" max="44" step="1" value="${horasPadrao}"></label>
    <label>Quantidade<input type="number" data-conv-simular-quantidade min="1" max="10" step="1" value="1"></label>
    <button type="button" class="conv-btn" data-conv-simular-incluir>Incluir na proposta</button></div></details>`;
}
function tabela(titulo, colunas, linhas) {
  return `<details class="diagnostico-detalhes"><summary>${titulo}</summary><div class="diagnostico-tabela-scroll" tabindex="0" role="region" aria-label="${titulo}"><table class="comparacao-tabela"><thead><tr>${colunas.map(t => `<th scope="col">${t}</th>`).join("")}</tr></thead><tbody>${linhas.join("")}</tbody></table></div></details>`;
}
function rateios(config) {
  const itens = analisarRateioSemanal(config, config.escalaGerada.resultado);
  if (!itens.length) return "";
  return `<section class="diagnostico-rateio"><h3>Distribuição da carga semanal</h3><p>As horas são rateadas em minutos entre os dias de trabalho, respeitando o contrato, o limite diário, o intervalo e a janela disponível. Uma jornada de 42h em cinco dias corresponde a 8h24 por dia. Sem ACT/CCT, essa distribuição está limitada a 16/12/2026–15/12/2027, conforme a liminar informada nas ADIs 8041/8042, sujeita a referendo. Outras ampliações dependem da base aplicável.</p>${itens.map(p => {
    const grupos = new Map();
    for (const s of p.semanas) {
      const chave = [s.alvoMin,s.computadosMin,s.faltantesMin,s.diasTrabalho,s.horasPorDiaMin,s.horasPorDiaMax,s.viavelLegalmente,s.motivo,s.aplicado].join("|");
      if (!grupos.has(chave)) grupos.set(chave, {s, datas:[]});
      grupos.get(chave).datas.push(s.inicio);
    }
    return `<article class="diagnostico-rateio-pessoa"><h4>${e(p.nome)}</h4>${[...grupos.values()].map(({s,datas})=>`<div class="diagnostico-rateio-item" data-rateio="${s.aplicado ? "aplicado" : "pendente"}"><b>${s.aplicado ? "Rateio aplicado" : "Rateio a revisar"}</b><p>Alvo ${fmtHoras(s.alvoMin / 60)} · computado ${fmtHoras(s.computadosMin / 60)} · ${s.diasTrabalho} dia(s) de trabalho.</p><p>${s.horasPorDiaMin != null ? `Referência por dia: <strong>${fmtHoras(s.horasPorDiaMin / 60)}${s.horasPorDiaMax !== s.horasPorDiaMin ? ` a ${fmtHoras(s.horasPorDiaMax / 60)}` : ""}</strong>. ` : ""}${s.faltantesMin > 0 ? `Faltam ${fmtHoras(s.faltantesMin / 60)} na semana. ` : ""}${e(motivosRateio[s.motivo] || s.motivo || "")}</p>${!s.aplicado && s.faltantesMin > 0 && s.diasTrabalho ? `<p><b>Sugestão:</b> distribuir aproximadamente ${fmtHoras(Math.ceil(s.faltantesMin / s.diasTrabalho) / 60)} adicionais por dia, se houver janela, intervalo e autorização aplicáveis. O sistema mantém os limites informados quando essa ampliação não cabe.</p>` : ""}<details><summary>${datas.length} semana(s) — ver referências</summary><p>${datas.map(d=>formatDateBR(dateFromKey(d))).join(", ")}</p></details></div>`).join("")}</article>`;
  }).join("")}</section>`;
}
function domingos(m) {
  const d = m.domingo?.depois, a = m.domingo?.antes;
  if (!d || !d.pessoas) return "";
  const texto = !d.operacional
    ? "A empresa não funciona aos domingos: o domingo já é um dos repousos de todos os colaboradores."
    : `${d.comFolga} de ${d.pessoas} colaborador(es) com ao menos um domingo de repouso no período (escala atual: ${a?.comFolga ?? 0}). A preferência é aplicada depois da legalidade, da carga contratual e da cobertura informada. ${m.baseCobertura === "escala_atual" ? "Sem cobertura cadastrada, cada função mantém no domingo ao menos a presença atual reduzida na proporção de 6 para 5 dias de trabalho." : "A cobertura cadastrada para o domingo é preservada."} Confira também as regras setoriais de revezamento dominical.`;
  return `<aside class="diagnostico-nota" data-domingo-preferencial><p><b>Repouso aos domingos · art. 7º, XV.</b> ${e(texto)}</p></aside>`;
}
function folgaConsecutiva(config) {
  const { cadaMeses, ids, semOpcao = [] } = config.folgaConsecutiva;
  const nome = (id) => config.colaboradores.find((x) => x.id === id)?.nome || id;
  const lista = ids.map(nome);
  // Ciclo completo: um mês para cada grupo, a partir do mês da proposta.
  const meses = Array.from({ length: cadaMeses }, (_, i) => {
    const data = new Date(config.ano, config.mes + i, 1);
    const ano = data.getFullYear(), mes = data.getMonth();
    const grupo = [...consecutivosNoMes(config.colaboradores, ano, mes, cadaMeses)].map(nome);
    return { periodo: `${ano}-${String(mes + 1).padStart(2, "0")}`, rotulo: `${String(mes + 1).padStart(2, "0")}/${ano}`, grupo, atual: i === 0 };
  });
  const linhas = meses.map((m) => `<tr${m.atual ? ' aria-current="true"' : ""}><th scope="row">${m.rotulo}${m.atual ? " (este)" : ""}</th><td>${e(m.grupo.join(", ") || "—")}</td><td>${m.atual ? "Proposta exibida" : `<button type="button" class="conv-btn" data-conv-gerar-mes="${m.periodo}">Gerar ${m.rotulo}</button>`}</td></tr>`).join("");
  return `<aside class="diagnostico-nota" data-folga-consecutiva><p><b>Folga consecutiva a cada ${cadaMeses} meses.</b> Com o domingo como folga fixa, neste mês ${lista.length ? `têm a segunda folga colada ao domingo (sábado ou segunda): ${e(lista.join(", "))}` : "nenhum colaborador está no grupo da folga consecutiva"}. A tabela mostra o ciclo completo: gere a proposta de cada mês para conferir o rodízio.${semOpcao.length ? ` Sem dia permitido para a folga consecutiva: ${e(semOpcao.map(nome).join(", "))} (confira os dias permitidos de folga).` : ""}</p>
  <div class="ciclo-consecutiva"><table data-ciclo-consecutiva><caption>Rodízio da folga consecutiva</caption><thead><tr><th scope="col">Mês</th><th scope="col">Com folga consecutiva</th><th scope="col">Proposta</th></tr></thead><tbody>${linhas}</tbody></table></div></aside>`;
}
function notaAlmoco(config) {
  const janelas = janelasAlmoco(config);
  const fmt = (n) => minToTime(n % 1440);
  return janelas.length
    ? `<aside class="diagnostico-nota" data-nota-almoco><p><b>Início do almoço:</b> ${janelas.map((j) => `${fmt(j.inicio)} às ${fmt(j.fim)}`).join("; ")} (aba Jornada). Turnos em que nenhuma janela cabe usam a regra automática (3h a 6h após a entrada).</p></aside>`
    : `<aside class="diagnostico-nota" data-nota-almoco data-pendente><p><b>Janelas de início do almoço não preenchidas.</b> A proposta usou a regra automática (almoço entre 3h e 6h após a entrada). Preencha as janelas na aba Jornada para que os almoços sigam a rotina da empresa.</p></aside>`;
}
/** Seção recolhível da análise: título, contador de observações e resumo de uma
 * linha no cabeçalho; o conteúdo só aparece quando a pessoa expande. */
function secao(id, titulo, { qtd = 0, nivel = "info", resumo = "", conteudo = "", unidade = ["observação", "observações"] }) {
  if (!conteudo.trim()) return "";
  const rotulo = qtd ? `${qtd} ${qtd === 1 ? unidade[0] : unidade[1]}` : "";
  return `<details class="conv-secao" data-conv-secao="${id}" data-nivel="${nivel}"><summary><span class="conv-secao-titulo">${titulo}</span>${qtd ? `<span class="conv-secao-qtd" data-nivel="${nivel}" aria-label="${rotulo}">${qtd}</span>` : ""}${resumo ? `<span class="conv-secao-resumo">${e(resumo)}</span>` : ""}</summary><div class="conv-secao-corpo">${conteudo}</div></details>`;
}
export function renderDetalhesConversao(c) {
  const m = c.comparacao, config = c.proposta.config, fixa = escalaFixa(config);
  const hora = n => n === 1440 ? "24:00" : minToTime(n);
  const atual = !c.desatualizada, g = config.escalaGerada;
  // 1. Equipe e contratação.
  const diag = m.diagnostico, faixas = diag?.grupos?.length || 0;
  const equipe = atual ? renderDiagnosticoEquipe(diag) : "";
  // 2. Folgas e repousos.
  const consecutiva = atual && config.folgaConsecutiva ? folgaConsecutiva(config) : "";
  const quinzenal = atual && config.folgasQuinzenal ? `<aside class="diagnostico-nota" data-revezamento-quinzenal><p><b>Revezamento quinzenal do sábado.</b> Em semanas alternadas, cada colaborador trabalha de segunda a sexta ou trabalha no sábado e folga em um dia útil; a equipe é dividida para cobrir todos os sábados. Nas semanas com sábado, a carga fica abaixo do alvo semanal porque o sábado é reduzido — isso não reduz o salário nem a carga contratual (art. 2º da EC 141) e aparece como informação, não como alerta. Para compensar horas entre as duas semanas, é preciso acordo de compensação ou ACT/CCT.</p></aside>` : "";
  const dom = atual ? domingos(m) : "";
  const folgas = [consecutiva, quinzenal, dom].filter(Boolean);
  // 3. Ajustes e premissas da proposta.
  const almoco = atual ? notaAlmoco(config) : "";
  const notas = [
    fixa && atual && explicacaoSemanaFixa(config) ? `<aside class="diagnostico-nota" data-semana-calculo><p><b>Semana de cálculo.</b> ${e(explicacaoSemanaFixa(config))}</p></aside>` : "",
    almoco,
    g.realocacoesHabilitados?.length ? `<p data-realocacoes-habilitados>${g.realocacoesHabilitados.length} dia(s) com colaborador habilitado cobrindo outra função: ${e([...new Set(g.realocacoesHabilitados.map((x) => `${x.nome} → ${x.para}`))].join("; "))}. A função do dia aparece na grade.</p>` : "",
    g.sugestoesIntervalos?.length ? `<p>${g.sugestoesIntervalos.length} intervalo(s) redistribuído(s) na proposta para equilibrar as pausas de cada função e manter a cobertura durante o almoço, sempre dentro das janelas e regras de intervalo. Confira os horários na grade.</p>` : "",
    atual && m.jornadaCurta?.length ? `<aside class="diagnostico-nota" data-jornada-curta>${m.jornadaCurta.map((t) => `<p>${e(t)}</p>`).join("")}</aside>` : "",
    c.buscaParcial || g.limiteBuscaIntervalos ? '<aside class="diagnostico-nota">A busca atingiu seu limite de processamento. As sugestões não comprovam que esta seja a melhor escala possível nem que toda lacuna exija contratação.</aside>' : "",
    (m.avisos || []).length ? `<aside class="diagnostico-nota">${m.avisos.map(a=>`<p>${e(a)}</p>`).join("")}</aside>` : "",
  ].filter(Boolean);
  const rateio = rateios(config);
  const pessoasRateio = (rateio.match(/class="diagnostico-rateio-pessoa"/g) || []).length;
  // 4. Tabelas detalhadas.
  const tabelas = [
    tabela("Capacidade por função no período",["Função","Demanda (h-pessoa)","Trabalho proposto (h)","Lacunas (h-pessoa)","Pico de faltantes","Explicação"],m.funcoes.map(f=>`<tr><th scope="row">${e(f.funcao)}</th><td>${fmtHoras(f.necessarias)}</td><td>${fmtHoras(f.disponiveis)}</td><td>${fmtHoras(f.faltantes)}</td><td>${f.pico}</td><td>${e(f.insuficiencias.join(" ") || (f.faltantes ? "Revise a distribuição: insuficiência do quadro não comprovada." : "Referência atendida."))}</td></tr>`)),
    tabela(fixa ? "Antes e depois por colaborador — semana recorrente" : "Antes e depois por colaborador — mesmo mês da proposta",["Colaborador","Função","Horas 6×1 → 5×2","Dias de trabalho","Dias sem trabalho","Semanas abaixo do alvo"],m.pessoas.map(p=>`<tr><th scope="row">${e(p.nome)}</th><td>${e(p.funcao || "Não informada")}</td><td>${fmtHoras(p.horasAntes)} → ${fmtHoras(p.horasDepois)}</td><td>${p.diasAntes} → ${p.diasDepois}</td><td>${p.folgasAntes} → ${p.folgasDepois}</td><td>${p.deficits}</td></tr>`)),
    m.lacunas.length ? tabela(`Horários descobertos (${m.lacunas.length} faixas)`,[fixa?"Referência da semana":"Data","Função","Horário","Necessários","Presentes","Faltantes"],m.lacunas.map(l=>`<tr><td>${formatDateBR(dateFromKey(l.data))}</td><td>${e(l.funcao)}</td><td>${hora(l.inicioMin)}–${hora(l.fimMin)}</td><td>${l.necessarios}</td><td>${l.presentes}</td><td>${l.faltantes}</td></tr>`)) : "",
  ].filter(Boolean);
  const abaixo = m.pessoas.filter((p) => p.deficits).length;
  const secoes = [
    consecutiva && secao("consecutiva", "Rodízio da folga consecutiva", { qtd: config.folgaConsecutiva.cadaMeses, unidade: ["mês", "meses"], resumo: `Ciclo de ${config.folgaConsecutiva.cadaMeses} meses · gerar a proposta de cada mês`, conteudo: consecutiva }),
    secao("equipe", "Diagnóstico da equipe e contratação", { qtd: faixas, nivel: diag?.status === "capacidade_insuficiente" ? "erro" : faixas ? "alerta" : "info",
      resumo: faixas ? `${faixas} faixa(s) de cobertura com atenção` : "Sem faixas descobertas", conteudo: equipe }),
    secao("folgas", "Folgas e repousos", { qtd: [quinzenal, dom].filter(Boolean).length, resumo: [quinzenal && "revezamento quinzenal", dom && "domingos"].filter(Boolean).join(" · "), conteudo: [quinzenal, dom].join("") }),
    secao("ajustes", "Ajustes e premissas da proposta", { qtd: notas.length, nivel: almoco.includes("data-pendente") ? "alerta" : "info",
      resumo: almoco.includes("data-pendente") ? "Janelas de almoço não preenchidas" : "Almoço, intervalos, habilitados e avisos", conteudo: notas.join("") }),
    secao("rateio", "Distribuição da carga semanal", { qtd: pessoasRateio, resumo: `${pessoasRateio} colaborador(es) com rateio`, conteudo: rateio }),
    secao("tabelas", "Tabelas detalhadas", { qtd: m.lacunas.length, nivel: m.lacunas.length ? "alerta" : "info",
      resumo: `Capacidade por função · antes e depois${abaixo ? ` (${abaixo} abaixo do alvo)` : ""}${m.lacunas.length ? ` · ${m.lacunas.length} faixa(s) descobertas` : ""}`, conteudo: tabelas.join("") }),
  ].filter(Boolean).join("");
  return `<section class="diagnostico-conversao"><div class="conv-analise-topo"><div><h3>${fixa ? "Comparação dos padrões semanais · 6×1 → 5×2" : "Comparação e suficiência da equipe"}</h3><p id="conversao-diagnostico">${c.desatualizada ? "Comparação desatualizada. Gere novamente antes de utilizar." : m.baseCobertura === "escala_atual" ? (m.status === "insuficiente" ? "O quadro atual é insuficiente para manter a presença atual, se essa cobertura continuar necessária." : "Sem demanda operacional confirmada, não é possível concluir se a equipe atende toda a empresa. A comparação usa a presença da escala atual.") : titulos[m.status]}</p></div>
  <div class="conv-analise-acoes"><button type="button" class="conv-btn" data-conv-secoes="abrir">Expandir tudo</button><button type="button" class="conv-btn" data-conv-secoes="fechar">Recolher tudo</button></div></div>
  <div class="conv-secoes">${secoes}</div>
  <p class="diagnostico-rodape">A origem foi preservada. ${fixa ? "Uma semana recorrente, sem feriados; as datas são da semana de cálculo explicada acima, e a data de referência determina a fase jurídica." : `Os dois padrões foram comparados em ${config.mes + 1}/${config.ano}, com feriados e restrições desse período.`} Saldo de horas não garante cobertura em todos os horários. A análise orienta a decisão e não certifica a regularidade da escala.</p></section>`;
}
