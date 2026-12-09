/* Relatório simples: só o quadro da escala, como na grade da tela. Uma tabela por
 * semana (segunda a domingo), colaboradores nas linhas e dias nas colunas. */
import { dateFromKey, formatDateBR, getMonday, addDays, isoDate } from "../domain/datas-horas.js";

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
// Pessoas a contratar (simulação): mesmo destaque laranja do relatório da equipe.
const DESTAQUE = { fill: [255, 237, 213], text: [154, 52, 18] };
// Linha de cobertura de outra função: destaque sutil, abaixo do colaborador.
const COBERTURA = { fill: [255, 250, 238], text: [146, 94, 22] };
const chave = (d) => isoDate(d.getFullYear(), d.getMonth(), d.getDate());
const curta = (iso) => formatDateBR(dateFromKey(iso)).slice(0, 5);

const comparar = (a, b) => String(a || "").localeCompare(String(b || ""), "pt-BR", { sensitivity: "base" });
/** Ordem do quadro: alfabética por nome, ou agrupada pela função principal
 * (cargo) e, dentro de cada função, por nome. */
export function ordenarQuadro(pessoas, ordem = "alfabetica") {
  return [...pessoas].sort((a, b) =>
    (ordem === "funcao" ? comparar(a.cargo || "Sem função", b.cargo || "Sem função") : 0) || comparar(a.nome, b.nome));
}

export function renderPdfQuadro({ doc, rel, pessoas: lista, tabela, tabelaAgrupada, cor, folga, textoFolga, ordem = "alfabetica" }) {
  const pessoas = ordenarQuadro(lista, ordem);
  const porFuncao = ordem === "funcao";
  let y = 49;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...cor);
  doc.text("Quadro da escala", 13, y);
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(40, 52, 66);
  doc.text(rel.fixa
    ? "Padrão semanal recorrente: os mesmos horários e folgas em todas as semanas."
    : "Cada célula mostra o horário de trabalho e o intervalo (Int.), ou a situação do dia.", 13, y);
  y += 4.5;
  if (rel.pausasExtras?.length) {
    // Os horários de cada pessoa estão nas células ("Pausas"); a nota só diz como contam.
    const nota = doc.splitTextToSize(`Pausas além do almoço: aparecem nas células de quem as faz, ${rel.pausasForaDaJornada ? "fora da jornada (não contam como trabalho; a saída já inclui o tempo delas)" : "contadas como trabalho"}.`, doc.internal.pageSize.getWidth() - 26);
    doc.text(nota, 13, y);
    y += 4.5 * nota.length;
  }
  if (pessoas.some((p) => p.quadro.some((d) => d.cobertura))) {
    doc.setTextColor(...COBERTURA.text);
    doc.text("Linha em destaque abaixo do colaborador: possível cobertura de outra função, com o horário.", 13, y);
    doc.setTextColor(40, 52, 66);
    y += 4.5;
  }
  doc.text(porFuncao ? "Colaboradores agrupados pela função principal e, em cada função, em ordem alfabética." : "Colaboradores em ordem alfabética.", 13, y);
  y += 4.5;
  const contratar = pessoas.filter((p) => p.aContratar).length;
  if (contratar) {
    doc.setTextColor(...DESTAQUE.text);
    doc.text(`Em destaque laranja: ${contratar} pessoa(s) a contratar incluída(s) na simulação.`, 13, y);
    doc.setTextColor(40, 52, 66);
    y += 4.5;
  }
  y += 1.5;
  // Semanas (segunda a domingo) que contêm dias do período do relatório.
  const datas = [...new Set(pessoas.flatMap((p) => p.quadro.map((d) => d.data)))].sort();
  const semanas = [];
  if (rel.fixa) semanas.push(null);
  else if (datas.length)
    for (let s = getMonday(dateFromKey(datas[0])); chave(s) <= datas.at(-1); s = addDays(s, 7)) semanas.push(s);
  for (const semana of semanas) {
    const dias = semana ? DIAS.map((_, i) => chave(addDays(semana, i))) : null;
    const cabecalho = ["Colaborador", ...DIAS.map((d, i) => (dias ? `${d} ${curta(dias[i])}` : d))];
    // Grupos que não se dividem entre páginas: cada função (título e colaboradores) ou,
    // em ordem alfabética, cada colaborador.
    const grupos = [];
    let funcaoAtual = null;
    pessoas.forEach((p, n) => {
      const funcao = p.cargo || "Sem função";
      if (!porFuncao || funcao !== funcaoAtual) grupos.push([]);
      const grupo = grupos.at(-1);
      if (porFuncao && funcao !== funcaoAtual) {
        funcaoAtual = funcao;
        grupo.push([{ content: `${funcao} (${pessoas.filter((x) => (x.cargo || "Sem função") === funcao).length})`, colSpan: 8, grupo: true }]);
      }
      const doDia = DIAS.map((_, i) => (dias ? p.quadro.find((d) => d.data === dias[i]) : p.quadro.find((d) => (d.weekday + 6) % 7 === i)));
      const celulas = doDia.map((dia) => (dia ? { content: dia.texto, folga: !dia.trabalho } : { content: "", fora: true }));
      // Agrupado por função, a função já está no título do grupo.
      grupo.push([{ content: `${n + 1}. ${p.nome}${p.cargo && !porFuncao ? `\n${p.cargo}` : ""}${p.aContratar ? "\nA contratar" : ""}`, contratar: p.aContratar }, ...celulas]);
      // Só na semana em que a pessoa cobre outra função: linha menor logo abaixo.
      if (doDia.some((dia) => dia?.cobertura))
        grupo.push([{ content: "Possível cobertura de outra função", cobertura: true }, ...doDia.map((dia) => ({ content: dia?.cobertura || "", cobertura: true }))]);
    });
    const opcoes = {
      styles: { font: "helvetica", fontSize: 7.6, cellPadding: 1.6, overflow: "linebreak", valign: "middle", halign: "center", lineColor: [214, 223, 232], lineWidth: 0.15 },
      // 271 mm úteis: colaborador com 47 mm e sete dias com a mesma largura.
      columnStyles: { 0: { cellWidth: 47, halign: "left", fontStyle: "bold" }, ...Object.fromEntries(DIAS.map((_, i) => [i + 1, { cellWidth: 32 }])) },
      alternateRowStyles: {},
      didParseCell(d) {
        if (d.section !== "body") return;
        if (d.row.raw[0]?.cobertura) {
          Object.assign(d.cell.styles, { fontSize: 6.4, fontStyle: d.column.index === 0 ? "italic" : "normal", fillColor: COBERTURA.fill, textColor: COBERTURA.text, cellPadding: 0.9 });
          return;
        }
        if (d.row.raw[0]?.grupo) {
          Object.assign(d.cell.styles, { halign: "left", fontStyle: "bold", fillColor: [232, 239, 247], textColor: cor, fontSize: 8.4 });
          return;
        }
        if (d.row.raw[0]?.contratar) {
          d.cell.styles.fillColor = DESTAQUE.fill;
          d.cell.styles.textColor = DESTAQUE.text;
          if (d.column.index === 0 || !d.row.raw[d.column.index]?.folga) return;
        }
        if (d.column.index === 0) return;
        const raw = d.row.raw[d.column.index];
        if (raw?.folga) { d.cell.styles.fillColor = folga; d.cell.styles.textColor = textoFolga; }
        if (raw?.fora) d.cell.styles.fillColor = [244, 246, 249];
      },
    };
    const titulo = (continua) => (ty) => {
      if (!semana) return ty;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...cor);
      doc.text(`Semana de ${curta(dias[0])} a ${formatDateBR(dateFromKey(dias[6]))}${continua ? " (continuação)" : ""}`, 13, ty);
      return ty + 3;
    };
    if (!tabelaAgrupada) {
      if (y > 160) { doc.addPage(); y = 49; }
      y = titulo(false)(y);
      tabela(cabecalho, grupos.flat(), y, opcoes);
      y = doc.lastAutoTable.finalY + 8;
      continue;
    }
    // O título da semana fica junto do cabeçalho e do primeiro grupo.
    const inicio = 7 + tabelaAgrupada.medir(cabecalho, [], opcoes, true) + tabelaAgrupada.medir(cabecalho, grupos[0] || [], opcoes);
    if (y + inicio > tabelaAgrupada.limite && y > 60) { doc.addPage(); y = 49; }
    y = titulo(false)(y);
    y = tabelaAgrupada(cabecalho, grupos, y, opcoes, { continuacao: titulo(true) }) + 8;
  }
}