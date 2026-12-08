import { analisarCobertura } from "../domain/cobertura.js";
import {
  agruparHorarios,
  agruparConferencias,
  referenciasConferencia,
  agruparLacunas,
} from "./resumo-empregador.js";
import { ordenarQuadro } from "./pdf-quadro.js";
import { datasBR } from "../shared/formatacao.js";
import { fmtHoras, minToTime, horarioComDia, formatDateBR, dateFromKey } from "../domain/datas-horas.js";
import { DIAS_SEMANA } from "../config/regras-jornada.js";
import { janelasAlmoco } from "../domain/politica-intervalo.js";
import { tituloResultado, baseResultado, proximoPasso, textoContratacao, textoSugestaoContratacao, cargaHoras, textoRegimesPreservados } from "../shared/resultado-proposta.js";
const NAVY_PADRAO = [15, 40, 68];
// Pessoas a contratar (simulação): destaque em laranja nos relatórios.
export const DESTAQUE_CONTRATAR = { fill: [255, 237, 213], text: [154, 52, 18] };
const corStatus = { suficiente: [17, 117, 76], insuficiente: [180, 40, 40], ajustes: [154, 95, 15], incompativel: [154, 95, 15] };
const corSituacao = (s) =>
  s === "Horas OK"
    ? [17, 117, 76]
    : s === "Acima"
      ? [180, 40, 40]
      : s === "Parcial"
        ? [85, 100, 115]
        : [154, 95, 15];
const niveis = {
  erro: "Corrigir",
  alerta: "Analisar",
  pendencia: "Conferir",
  info: "Informação",
};
export function renderPdfEmpregador({ doc, rel, pessoas: lista, tabela, tabelaAgrupada = null, cor: navy = NAVY_PADRAO, folga = [234, 242, 249] }) {
  // Colaboradores agrupados pela função (e, em cada função, pelo nome): facilita a
  // leitura e permite manter cada função na mesma página.
  const pessoas = ordenarQuadro(lista, "funcao");
  let y = 49;
  const nova = () => {
    doc.addPage();
    y = 49;
  };
  const espaco = (h) => {
    if (y + h > 190) nova();
  };
  function texto(s, size = 9, { titulo = false, cor = titulo ? navy : [40, 52, 66] } = {}) {
    doc.setFont("helvetica", titulo ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...cor);
    const lines = doc.splitTextToSize(String(s), 270),
      altura = size * 0.4;
    while (lines.length) {
      espaco(altura + 4);
      const n = Math.max(1, Math.floor((190 - y - 4) / altura));
      const parte = lines.splice(0, n);
      doc.text(parte, 13, y);
      y += parte.length * altura + 4;
      if (lines.length) nova();
    }
  }
  function secao(titulo, minimo = 28) {
    espaco(minimo);
    texto(titulo, 12, { titulo: true });
  }
  function quadro(head, body, { grupos = null, ...extra } = {}) {
    if (!body.length) return;
    const opcoes = {
      tableWidth: 270,
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: 1.5,
        overflow: "linebreak",
      },
      ...extra,
    };
    if (grupos && tabelaAgrupada) {
      // Cada função com um título; a função inteira vai para a próxima página se não
      // couber no resto desta, e cada colaborador nunca fica dividido.
      const limite = tabelaAgrupada.limite - 49 - 12;
      const blocos = grupos.flatMap(({ funcao, pessoas: linhas }) => {
        const titulo = [{ content: `${funcao} (${linhas.length})`, colSpan: head.length, grupo: true }];
        const inteiro = [titulo, ...linhas.flat()];
        return tabelaAgrupada.medir(head, inteiro, opcoes) <= limite ? [inteiro] : [[titulo, ...linhas[0]], ...linhas.slice(1)];
      });
      const parse = opcoes.didParseCell;
      y = tabelaAgrupada(head, blocos, y, { ...opcoes, didParseCell(d) {
        if (d.section === "body" && d.row.raw[0]?.grupo) {
          Object.assign(d.cell.styles, { fontStyle: "bold", fillColor: [232, 239, 247], textColor: navy });
          return;
        }
        parse?.(d);
      } }) + 7;
      return;
    }
    tabela(head, body, y, opcoes);
    y = doc.lastAutoTable.finalY + 7;
  }
  const horarios = agruparHorarios(rel, pessoas),
    conferencias = agruparConferencias(pessoas, rel.fixa);
  const contratar = new Set(pessoas.flatMap((p, i) => (p.aContratar ? [`${i + 1}. ${p.nome}`] : [])));
  const destacar = (d) => {
    if (d.section === "body" && contratar.has(String(d.row.raw[0]))) {
      d.cell.styles.fillColor = DESTAQUE_CONTRATAR.fill;
      d.cell.styles.textColor = DESTAQUE_CONTRATAR.text;
      return true;
    }
    return false;
  };
  if (rel.resultado?.comparacao) {
    resultadoProposta(rel.resultado);
    nova();
  }
  function resultadoProposta(c) {
    const m = c.comparacao, g = rel.config.escalaGerada, config = rel.config;
    const X = 13, W = 271, PAD = 6;
    const pt = (n) => n * 0.3528, lh = (n) => pt(n) * 1.3;
    const cinza = [82, 101, 124], escuro = [16, 43, 73], borda = [220, 229, 238];
    const fonte = (tam, negrito = false) => { doc.setFont("helvetica", negrito ? "bold" : "normal"); doc.setFontSize(tam); };
    const quebrar = (t, tam, largura, negrito = false) => { fonte(tam, negrito); return doc.splitTextToSize(String(t), largura); };
    const escrever = (linhas, x, yy, tam, cor, negrito = false) => {
      fonte(tam, negrito); doc.setTextColor(...cor);
      doc.text(linhas, x, yy, { baseline: "top", lineHeightFactor: 1.3 });
      return yy + linhas.length * lh(tam);
    };
    // Parágrafo com rótulo em negrito no início ("Próximo passo: …").
    const comRotulo = (rotulo, corpo, largura, tam) => quebrar(`${rotulo} ${corpo}`, tam, largura - 3);
    const escreverComRotulo = (rotulo, linhas, x, yy, tam, cor) => {
      fonte(tam, true); doc.setTextColor(...cor);
      doc.text(rotulo, x, yy, { baseline: "top" });
      const largura = doc.getTextWidth(`${rotulo} `);
      fonte(tam);
      doc.text(linhas[0].slice(rotulo.length + 1), x + largura, yy, { baseline: "top" });
      if (linhas.length > 1) doc.text(linhas.slice(1), x, yy + lh(tam), { baseline: "top", lineHeightFactor: 1.3 });
      return yy + linhas.length * lh(tam);
    };
    const situacao = c.desatualizada ? "ajustes" : m.status;
    const barra = { suficiente: [8, 126, 99], insuficiente: [180, 61, 65], incompativel: [180, 61, 65] }[situacao] || [184, 121, 19];
    const fundo = { suficiente: [244, 250, 247], insuficiente: [253, 246, 246], incompativel: [253, 246, 246] }[situacao] || [253, 249, 241];

    // ── Cartão "Decisão sobre a nova escala" (como no site) ──
    const caixaL = 31, gap = 3, caixasX = X + W - PAD - (3 * caixaL + 2 * gap);
    const esqX = X + PAD + 3, esqW = caixasX - 7 - esqX;
    const etiqueta = quebrar("DECISÃO SOBRE A NOVA ESCALA", 7.5, esqW, true);
    const titulo = quebrar(tituloResultado(c), 13, esqW, true);
    const base = quebrar(baseResultado(m), 8.5, esqW);
    const altEsq = etiqueta.length * lh(7.5) + 1.5 + titulo.length * lh(13) + 1.5 + base.length * lh(8.5);
    const indicadores = [
      { rotulo: "Horas-pessoa descobertas", valor: fmtHoras(m.faltantesDepois), nota: `Antes: ${fmtHoras(m.faltantesAntes)}`, cor: m.faltantesDepois > 0 ? [154, 91, 0] : escuro },
      { rotulo: "Incompatibilidades", valor: String(m.erros), nota: "Conferir antes de adotar", cor: m.erros ? [180, 61, 65] : escuro },
      { rotulo: "Alertas e pendências", valor: String(m.pendencias), nota: "Detalhes na validação da escala", cor: m.pendencias ? [154, 91, 0] : escuro },
    ].map((i) => ({ ...i, r: quebrar(i.rotulo, 7.5, caixaL - 7), n: quebrar(i.nota, 7, caixaL - 7) }));
    const altCaixa = Math.max(...indicadores.map((i) => 3.5 + i.r.length * lh(7.5) + 1 + lh(15) + 1 + i.n.length * lh(7) + 3.5));
    const topo = Math.max(altEsq, altCaixa);
    const proximo = comRotulo("Próximo passo:", proximoPasso(c), esqW + 3 * caixaL, 9);
    const contratacao = textoContratacao(m);
    const doisPontos = contratacao.indexOf(":");
    const rotuloContr = contratacao.slice(0, doisPontos + 1), linhasContr = contratacao ? comRotulo(rotuloContr, contratacao.slice(doisPontos + 2), W - 2 * PAD - 12, 9) : [];
    const notaContr = (m.contratados || []).length ? quebrar("As pessoas a contratar aparecem em destaque laranja na escala, na carga semanal e no quadro. São fictícias: não entram na escala atual nem nos termos aditivos.", 8, W - 2 * PAD - 18) : [];
    const altContr = contratacao ? 4 + linhasContr.length * lh(9) + (notaContr.length ? 1.5 + notaContr.length * lh(8) : 0) + 4 : 0;
    const altura = PAD + topo + 4 + 3 + proximo.length * lh(9) + (contratacao ? 4 + altContr : 0) + PAD;
    espaco(altura + 2);
    const y0 = y;
    // Cartão com borda; à esquerda, a barra na cor da situação (como no site).
    doc.setFillColor(...fundo); doc.setDrawColor(...borda); doc.setLineWidth(0.25);
    doc.roundedRect(X, y0, W, altura, 3, 3, "FD");
    doc.setFillColor(...barra);
    doc.roundedRect(X, y0, 3.6, altura, 1.8, 1.8, "F");
    doc.setFillColor(...fundo);
    doc.rect(X + 1.8, y0 + 0.15, 1.9, altura - 0.3, "F");
    let yy = y0 + PAD;
    yy = escrever(etiqueta, esqX, yy, 7.5, cinza, true) + 1.5;
    yy = escrever(titulo, esqX, yy, 13, escuro, true) + 1.5;
    escrever(base, esqX, yy, 8.5, cinza);
    indicadores.forEach((i, n) => {
      const bx = caixasX + n * (caixaL + gap);
      doc.setFillColor(255, 255, 255); doc.setDrawColor(...borda);
      doc.roundedRect(bx, y0 + PAD, caixaL, altCaixa, 2, 2, "FD");
      let iy = y0 + PAD + 3.5;
      iy = escrever(i.r, bx + 3.5, iy, 7.5, cinza) + 1;
      iy = escrever([i.valor], bx + 3.5, iy, 15, i.cor, true) + 1;
      escrever(i.n, bx + 3.5, iy, 7, cinza);
    });
    yy = y0 + PAD + topo + 4;
    doc.setDrawColor(...borda); doc.setLineWidth(0.3);
    doc.line(esqX, yy, X + W - PAD, yy);
    yy = escreverComRotulo("Próximo passo:", proximo, esqX, yy + 3, 9, [51, 70, 91]);
    if (contratacao) {
      const cy = yy + 4, cx = esqX, cw = X + W - PAD - esqX;
      doc.setFillColor(255, 255, 255); doc.setDrawColor(184, 121, 19); doc.setLineWidth(0.3);
      doc.setLineDashPattern([1.2, 1], 0);
      doc.roundedRect(cx, cy, cw, altContr, 2, 2, "FD");
      doc.setLineDashPattern([], 0);
      let ty = escreverComRotulo(rotuloContr, linhasContr, cx + 5, cy + 4, 9, [51, 70, 91]);
      if (notaContr.length) {
        doc.setFillColor(...DESTAQUE_CONTRATAR.fill); doc.setDrawColor(...DESTAQUE_CONTRATAR.text); doc.setLineWidth(0.2);
        doc.rect(cx + 5, ty + 1.5 + 0.6, 3, 3, "FD");
        escrever(notaContr, cx + 10, ty + 1.5, 8, DESTAQUE_CONTRATAR.text);
      }
    }
    y = y0 + altura + 8;

    // Tabelas em estilo leve, como no site (sem faixa escura no cabeçalho).
    const leve = (extra = {}) => ({
      theme: "plain",
      headStyles: { textColor: cinza, fontStyle: "bold", fontSize: 8, fillColor: false },
      alternateRowStyles: { fillColor: false },
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: { top: 2, bottom: 2, left: 2, right: 2 }, overflow: "linebreak", textColor: [40, 52, 66], lineColor: [226, 232, 240], lineWidth: { bottom: 0.25 } },
      ...extra,
    });
    const subtitulo = (t, descricao = "", minimo = 30) => {
      espaco(minimo);
      y = escrever(quebrar(t, 11, W, true), X, y, 11, escuro, true) + 1.5;
      if (descricao) y = escrever(quebrar(descricao, 8.5, W), X, y, 8.5, cinza) + 2;
    };
    const tabelaLeve = (head, body, extra) => { if (!body.length) return; tabela(head, body, y, leve(extra)); y = doc.lastAutoTable.finalY + 8; };

    // Folguista (coringa): onde e quando cobre a equipe, dia a dia.
    for (const f of rel.folguistas || []) {
      const horasFuncao = f.horasPorFuncao.map((x) => `${x.funcao} ${fmtHoras(x.minutos / 60)}`).join(" · ");
      const totalHoras = f.dias.reduce((t, d) => t + (d.saidaMin - d.entradaMin - (d.intervalo ? d.intervalo[1] - d.intervalo[0] : 0)), 0) / 60;
      subtitulo(`${f.nome}: convocações para cobrir a equipe`,
        `Contrato intermitente (art. 452-A da CLT), sem carga semanal fixa, para cobrir as lacunas de ${f.funcoes.join(", ")}: convocado só nos dias e horários em que a equipe deixa a operação descoberta (folgas, almoços e faixas sem o mínimo). No mesmo turno pode passar de uma função para outra. Limites respeitados: até 10h de trabalho no dia (o que passar de 8h é hora extra), o limite semanal da fase, os repousos semanais e o intervalo legal. ${rel.fixa ? "Na semana recorrente" : "No mês"}: ${f.diasTrabalhados} convocação(ões), ${fmtHoras(totalHoras)} de trabalho${horasFuncao ? ` (${horasFuncao})` : ""}. A convocação deve ser feita com ao menos 3 dias corridos de antecedência (art. 452-A, § 1º).`, 40);
      // Trechos da mesma função separados só pelo intervalo aparecem juntos.
      const funcoesTexto = (d) => {
        const juntos = [];
        for (const t of d.trechos) {
          const u = juntos.at(-1);
          if (u && u.funcao === t.funcao) u.fimMin = t.fimMin; else juntos.push({ ...t });
        }
        return juntos.length > 1 ? juntos.map((t) => `${horarioComDia(t.inicioMin)}–${horarioComDia(t.fimMin)} ${t.funcao}`).join("\n") : (juntos[0]?.funcao || "—");
      };
      // Dias com o mesmo horário, as mesmas funções e a mesma cobertura ficam numa linha.
      const linhas = new Map();
      for (const d of f.dias) {
        const celulas = [
          `${horarioComDia(d.entradaMin)}–${horarioComDia(d.saidaMin)}${d.intervalo ? `\nInt. ${horarioComDia(d.intervalo[0])}–${horarioComDia(d.intervalo[1])}` : ""}`,
          funcoesTexto(d),
          d.cobre.length ? d.cobre.join("; ") : "Reforço: ninguém da função ausente neste dia",
        ];
        const k = celulas.join("|");
        if (!linhas.has(k)) linhas.set(k, { dias: [], celulas });
        linhas.get(k).dias.push(d);
      }
      const rotuloDias = (dias) => rel.fixa
        ? dias.map((d) => DIAS_SEMANA[d.weekday]).join(", ")
        : `${[...new Set(dias.map((d) => DIAS_SEMANA[d.weekday]))].join(", ")}\n${dias.map((d) => d.data.slice(8)).join(", ")}`;
      tabelaLeve([rel.fixa ? "Dias" : "Dias da semana e do mês", "Horário", "Função em cada trecho", "Cobre"],
        [...linhas.values()].map((l) => [rotuloDias(l.dias), ...l.celulas]),
        { columnStyles: { 0: { cellWidth: 50, fontStyle: "bold" }, 1: { cellWidth: 34 }, 2: { cellWidth: 56 }, 3: { cellWidth: 131 } },
          didParseCell(d) {
            if (d.section === "body" && d.column.index === 0) d.cell.styles.textColor = DESTAQUE_CONTRATAR.text;
            if (d.section === "body" && d.column.index === 3 && String(d.cell.raw).startsWith("Reforço")) d.cell.styles.textColor = [110, 125, 140];
          } });
    }

    const descoberto = (m.descobertoPorFuncao || []).filter((d) => d.horasDescobertas > 0);
    if (descoberto.length) {
      subtitulo("Horas-pessoa descobertas por função",
        `No mês da proposta, com a sugestão de contratação. Para cada pessoa, o horário cobre os dias em que a função fica descoberta (turno mínimo de 4h, com a pausa legal) e a carga semanal que cabe nesses horários em até cinco dias, limitada a ${m.cargaContratacao || 40}h. Lacunas que a busca de ajustes consegue fechar não exigem contratação.`, 34);
      tabelaLeve(["Função", "Descobertas no mês", "Pior semana", "Faltam ao mesmo tempo", "Sugestão de contratação"],
        descoberto.map((d) => [d.funcao, cargaHoras(d.horasDescobertas), cargaHoras(d.piorSemana), String(d.pico), textoSugestaoContratacao(d)]),
        { columnStyles: { 0: { cellWidth: 50, fontStyle: "bold" }, 1: { cellWidth: 32 }, 2: { cellWidth: 26 }, 3: { cellWidth: 32 }, 4: { cellWidth: 131 } } });
    }
    if ((m.funcoes || []).length) {
      subtitulo("Capacidade por função no período");
      tabelaLeve(["Função", "Demanda (h-pessoa)", "Trabalho proposto (h)", "Lacunas (h-pessoa)", "Pico de faltantes", "Explicação"],
        m.funcoes.map((f) => [f.funcao, fmtHoras(f.necessarias), fmtHoras(f.disponiveis), fmtHoras(f.faltantes), String(f.pico),
          f.insuficiencias.join(" ") || (f.faltantes ? "Revise a distribuição: insuficiência do quadro não comprovada." : "Referência atendida.")]),
        { columnStyles: { 0: { cellWidth: 50, fontStyle: "bold" }, 1: { cellWidth: 30 }, 2: { cellWidth: 32 }, 3: { cellWidth: 30 }, 4: { cellWidth: 24 }, 5: { cellWidth: 105 } },
          didParseCell(d) { if (d.section === "body" && d.column.index === 3 && d.cell.raw !== "00:00") d.cell.styles.textColor = [154, 91, 0]; } });
    }
    if ((m.pessoas || []).length) {
      subtitulo(rel.fixa ? "Antes e depois por colaborador — semana recorrente" : "Antes e depois por colaborador — mesmo mês da proposta");
      const nomesContratar = new Set((m.contratados || []).map((x) => x.nome));
      tabelaLeve(["Colaborador", "Função", "Horas 6×1 » 5×2", "Dias de trabalho", "Dias sem trabalho", "Semanas abaixo do alvo"],
        m.pessoas.map((p) => [p.nome, p.funcao || "Não informada", `${fmtHoras(p.horasAntes)} » ${fmtHoras(p.horasDepois)}`, `${p.diasAntes} » ${p.diasDepois}`, `${p.folgasAntes} » ${p.folgasDepois}`, String(p.deficits)]),
        { columnStyles: { 0: { cellWidth: 72, fontStyle: "bold" }, 1: { cellWidth: 55 } },
          didParseCell(d) {
            if (d.section === "body" && nomesContratar.has(String(d.row.raw[0]))) {
              d.cell.styles.fillColor = DESTAQUE_CONTRATAR.fill;
              d.cell.styles.textColor = DESTAQUE_CONTRATAR.text;
            }
          } });
    }
    // Premissas e ajustes feitos na proposta (os mesmos da aba Análise), num quadro de nota.
    const premissas = [];
    if (m.regimesPreservados?.length) premissas.push(textoRegimesPreservados(m));
    const janelas = janelasAlmoco(config), fmt = (n) => minToTime(n % 1440);
    premissas.push(janelas.length
      ? `Início do almoço: ${janelas.map((j) => `${fmt(j.inicio)} às ${fmt(j.fim)}`).join("; ")} (aba Jornada).`
      : "Janelas de início do almoço não preenchidas: a proposta usou a regra automática (almoço entre 3h e 6h após a entrada).");
    if (g.sugestoesIntervalos?.length)
      premissas.push(`${g.sugestoesIntervalos.length} intervalo(s) redistribuído(s) para equilibrar as pausas de cada função e manter a cobertura durante o almoço, dentro das janelas e regras de intervalo.`);
    if (g.realocacoesHabilitados?.length)
      premissas.push(`${g.realocacoesHabilitados.length} dia(s) com colaborador habilitado cobrindo outra função (só onde os titulares da função não bastam): ${[...new Set(g.realocacoesHabilitados.map((x) => `${x.nome} » ${x.para}`))].join("; ")}.`);
    const dom = m.domingo?.depois;
    if (dom?.pessoas)
      premissas.push(!dom.operacional ? "A empresa não funciona aos domingos: o domingo já é um dos repousos de todos." :
        `Repouso aos domingos: ${dom.comFolga} de ${dom.pessoas} colaborador(es) com ao menos um domingo de repouso no período (escala atual: ${m.domingo?.antes?.comFolga ?? 0}), distribuído de forma equilibrada em cada função.`);
    if (config.folgasQuinzenal)
      premissas.push("Revezamento quinzenal do sábado: em semanas alternadas, cada colaborador trabalha de segunda a sexta ou trabalha no sábado e folga em um dia útil; nas semanas com sábado a carga fica abaixo do alvo, sem reduzir salário nem carga contratual (art. 2º da EC 141).");
    if (config.folgaConsecutiva?.ids?.length) {
      const nome = (id) => config.colaboradores.find((x) => x.id === id)?.nome || id;
      premissas.push(`Folga consecutiva a cada ${config.folgaConsecutiva.cadaMeses} meses: neste mês, com a segunda folga colada ao domingo: ${config.folgaConsecutiva.ids.map(nome).join(", ")}.`);
    }
    for (const t of m.jornadaCurta || []) premissas.push(t);
    for (const t of m.avisos || []) premissas.push(t);
    if (c.buscaParcial) premissas.push("A busca atingiu seu limite de processamento. As sugestões não comprovam que esta seja a melhor escala possível nem que toda lacuna exija contratação.");
    if (premissas.length) {
      subtitulo("Premissas e ajustes da proposta", "", 24);
      const itens = premissas.map((t) => quebrar(t, 8.5, W - 16));
      for (const linhas of itens) {
        const h = linhas.length * lh(8.5) + 5;
        espaco(h + 2);
        doc.setFillColor(244, 247, 251);
        doc.roundedRect(X, y, W, h, 1.5, 1.5, "F");
        doc.setFillColor(...navy);
        doc.rect(X, y, 0.9, h, "F");
        escrever(linhas, X + 6, y + 2.6, 8.5, [51, 70, 91]);
        y += h + 2;
      }
      y += 4;
    }
  }
  const erros = pessoas.reduce(
    (n, p) => n + p.ocorrencias.filter((i) => i.severidade === "erro").length,
    0,
  );
  texto("Escala da equipe • visão resumida", 15, { titulo: true });
  texto(
    `${pessoas.length} colaborador(es) | ${conferencias.length} ponto(s) de atenção agrupado(s).`,
  );
  if (erros)
    texto(
      `RASCUNHO COM INCOMPATIBILIDADES: ${erros} ocorrência(s) de erro. Corrija os pontos de atenção antes de utilizar a escala.`,
      9,
      { cor: [180, 40, 40] },
    );
  else
    texto(
      "Rascunho para conferência. Revise os pontos de atenção e as condições de cobertura.",
    );
  texto(
    rel.fixa
      ? "Dias da semana agrupados por horários iguais. O padrão não considera feriados."
      : "Os números na coluna Dias indicam os dias do mês do cabeçalho. Datas com horários e situações iguais ficam reunidas.",
  );
  if (contratar.size)
    texto(`Em destaque laranja: ${contratar.size} pessoa(s) a contratar incluída(s) na simulação.`, 9, { cor: DESTAQUE_CONTRATAR.text });
  if (rel.pausasExtras?.length)
    texto(rel.pausasForaDaJornada
      ? `Pausas além do almoço (${rel.pausasExtras.join(" e ")}): não contam como trabalho (previsão em acordo ou convenção coletiva necessária; sem ela, a Súmula 118 do TST as considera tempo à disposição). A saída já inclui o tempo delas, e elas aparecem na coluna Intervalo de quem as faz.`
      : `Pausas além do almoço (${rel.pausasExtras.join(" e ")}): contam como trabalho (Súmula 118 do TST) e aparecem na coluna Intervalo de quem as faz.`);
  quadro(
    [
      "Colaborador",
      "Dias",
      "Situação",
      "Entrada",
      "Intervalo",
      "Saída",
      "Trabalho",
      "Função no dia",
    ],
    horarios.map((g) => [`${g.indice + 1}. ${g.nome}`, g.dias, ...g.detalhes]),
    {
      // Quebra de página por função (ou, se a função não couber numa página, por
      // colaborador): as linhas de uma mesma pessoa nunca ficam divididas.
      grupos: (() => {
        const porFuncao = new Map();
        for (const g of horarios) {
          const funcao = pessoas[g.indice].cargo || "Sem função";
          if (!porFuncao.has(funcao)) porFuncao.set(funcao, new Map());
          const porPessoa = porFuncao.get(funcao);
          if (!porPessoa.has(g.indice)) porPessoa.set(g.indice, []);
          porPessoa.get(g.indice).push([`${g.indice + 1}. ${g.nome}`, g.dias, ...g.detalhes]);
        }
        return [...porFuncao].map(([funcao, porPessoa]) => ({ funcao, pessoas: [...porPessoa.values()] }));
      })(),
      columnStyles: {
        0: { cellWidth: 46 },
        1: { cellWidth: 48 },
        2: { cellWidth: 33 },
        3: { cellWidth: 20 },
        4: { cellWidth: 33 },
        5: { cellWidth: 20 },
        6: { cellWidth: 21 },
        7: { cellWidth: 49 },
      },
      didParseCell(d) {
        if (destacar(d)) return;
        if (d.section === "body" && String(d.row.raw[2]).startsWith("Folga")) {
          d.cell.styles.fillColor = folga;
          d.cell.styles.textColor = navy;
        }
      },
    },
  );
  const semanas = [
    ...new Set(pessoas.flatMap((p) => p.semanas.map((s) => s[0]))),
  ].sort((a, b) =>
    a
      .split("/")
      .reverse()
      .join("-")
      .localeCompare(b.split("/").reverse().join("-")),
  );
  if (semanas.length) {
    secao("Carga semanal • computadas / alvo", 40);
    texto(
      "T = trabalhadas; A = abono de feriado; CCT = créditos declarados. Semanas civis podem incluir dias do mês vizinho; Parcial indica apuração incompleta.",
      8.5,
    );
    quadro(
      ["Colaborador", ...semanas.map((s) => (rel.fixa ? s : `Semana de ${s}`))],
      pessoas.map((p, i) => [
        `${i + 1}. ${p.nome}`,
        ...semanas.map((k) => {
          const s = p.semanas.find((s) => s[0] === k);
          if (!s) return "—";
          const creditos = [];
          if (s[2] !== "00:00") creditos.push(`A ${s[2]}`);
          if (s[3] !== "00:00") creditos.push(`CCT ${s[3]}`);
          return `${creditos.length ? `T ${s[1]} + ${creditos.join(" + ")}\n` : ""}${s[4]} / ${s[5]}\n${s[6]}`;
        }),
      ]),
      {
        columnStyles: { 0: { cellWidth: 46 } },
        didParseCell(d) {
          if (d.column.index === 0 && destacar(d)) return;
          if (d.section === "body" && d.column.index > 0) {
            const s = String(d.cell.raw).split("\n").at(-1);
            d.cell.styles.textColor = corSituacao(s);
          }
        },
      },
    );
  }
  const cobertura = analisarCobertura(
    rel.config,
    rel.config.escalaGerada.resultado,
  );
  const lacunas = agruparLacunas(cobertura.lacunas, rel);
  secao("Cobertura operacional");
  texto(
    !cobertura.configurada
      ? "Cobertura não avaliada: demanda operacional não cadastrada."
      : lacunas.length
        ? "Há horários descobertos nas faixas abaixo. Lacunas isoladas não comprovam necessidade de contratação."
        : cobertura.avisos.length
          ? "Cobertura com avisos: a ausência de lacunas não confirma o atendimento da operação. Confira as condições abaixo."
          : "Sem lacunas nas faixas cadastradas. Confira também as condições e pendências da escala.",
  );
  for (const aviso of new Set(cobertura.avisos || [])) texto(aviso, 8.5);
  quadro(
    ["Função", "Dias", "Horário descoberto", "Pessoas faltantes"],
    lacunas.map((l) => [l.funcao, l.dias, l.horario, l.faltantes]),
    {
      columnStyles: {
        0: { cellWidth: 85 },
        1: { cellWidth: 80 },
        2: { cellWidth: 65 },
        3: { cellWidth: 40 },
      },
    },
  );
  if (conferencias.length) {
    secao("Pontos de atenção • ocorrências reunidas", 40);
    texto(
      "Cada condição aparece uma vez, com os colaboradores e suas referências. Valores ou condições diferentes continuam separados.",
      8.5,
    );
    quadro(
      ["Nível", "Conferência necessária", "Colaboradores / referências"],
      conferencias.map((g) => [
        `${niveis[g.severidade] || g.severidade}\n${g.ocorrencias} ocorrência(s)`,
        datasBR(g.mensagem) + (g.acao ? `\nAção: ${g.acao}` : ""),
        referenciasConferencia(g, pessoas.length),
      ]),
      {
        columnStyles: {
          0: { cellWidth: 24 },
          1: { cellWidth: 148 },
          2: { cellWidth: 98 },
        },
        didParseCell(d) {
          if (
            d.section === "body" &&
            conferencias[d.row.index]?.severidade === "erro"
          ) {
            d.cell.styles.textColor = [180, 40, 40];
          }
        },
      },
    );
  }
}
