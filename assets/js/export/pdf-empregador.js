import { analisarCobertura } from "../domain/cobertura.js";
import {
  agruparHorarios,
  agruparConferencias,
  referenciasConferencia,
  agruparLacunas,
} from "./resumo-empregador.js";
import { ordenarQuadro } from "./pdf-quadro.js";
import { fmtHoras, minToTime } from "../domain/datas-horas.js";
import { janelasAlmoco } from "../domain/politica-intervalo.js";
import { tituloResultado, baseResultado, proximoPasso, textoContratacao, textoSugestaoContratacao, cargaHoras } from "../shared/resultado-proposta.js";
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
    texto("Resultado da proposta", 15, { titulo: true });
    texto(tituloResultado(c), 11, { titulo: true, cor: corStatus[m.status] || navy });
    texto(baseResultado(m), 8.5);
    quadro(["Horas-pessoa descobertas", "Incompatibilidades", "Alertas e pendências"],
      [[`${fmtHoras(m.faltantesDepois)} (escala atual: ${fmtHoras(m.faltantesAntes)})`, String(m.erros), String(m.pendencias)]],
      { columnStyles: { 0: { cellWidth: 110 }, 1: { cellWidth: 70 }, 2: { cellWidth: 90 } },
        didParseCell(d) {
          if (d.section !== "body") return;
          const alerta = [m.faltantesDepois > 0, m.erros > 0, m.pendencias > 0][d.column.index];
          if (alerta) d.cell.styles.textColor = d.column.index === 1 ? [180, 40, 40] : [154, 95, 15];
          d.cell.styles.fontStyle = "bold";
        } });
    texto(`Próximo passo: ${proximoPasso(c)}`, 9);
    const contratacao = textoContratacao(m);
    if (contratacao) {
      secao("Contratação", 24);
      quadro(["Contratação na proposta"], [[contratacao]], {
        columnStyles: { 0: { cellWidth: 270 } },
        didParseCell(d) {
          if (d.section !== "body") return;
          d.cell.styles.fillColor = DESTAQUE_CONTRATAR.fill;
          d.cell.styles.textColor = DESTAQUE_CONTRATAR.text;
          d.cell.styles.fontStyle = "bold";
        },
      });
      if ((m.contratados || []).length)
        texto("As pessoas a contratar aparecem em destaque laranja na escala e na carga semanal. São fictícias: não entram na escala atual nem nos termos aditivos.", 8.5, { cor: DESTAQUE_CONTRATAR.text });
    }
    const descoberto = (m.descobertoPorFuncao || []).filter((d) => d.horasDescobertas > 0);
    if (descoberto.length) {
      secao("Horas-pessoa descobertas por função e sugestão de contratação", 34);
      texto(`No mês da proposta. Para cada pessoa sugerida, o horário cobre os dias em que a função fica descoberta (turno mínimo de 4h, com a pausa legal), com carga semanal de até ${m.cargaContratacao || 40}h em até cinco dias. Lacunas que a busca de ajustes consegue fechar não exigem contratação.`, 8.5);
      quadro(["Função", "Descobertas no mês", "Pior semana", "Faltam ao mesmo tempo", "Sugestão de contratação"],
        descoberto.map((d) => [d.funcao, cargaHoras(d.horasDescobertas), cargaHoras(d.piorSemana), String(d.pico), textoSugestaoContratacao(d)]),
        { columnStyles: { 0: { cellWidth: 55 }, 1: { cellWidth: 32 }, 2: { cellWidth: 28 }, 3: { cellWidth: 32 }, 4: { cellWidth: 123 } } });
    }
    if ((m.funcoes || []).length) {
      secao("Capacidade por função no período", 30);
      quadro(["Função", "Demanda (h-pessoa)", "Trabalho proposto (h)", "Lacunas (h-pessoa)", "Pico de faltantes", "Explicação"],
        m.funcoes.map((f) => [f.funcao, fmtHoras(f.necessarias), fmtHoras(f.disponiveis), fmtHoras(f.faltantes), String(f.pico),
          f.insuficiencias.join(" ") || (f.faltantes ? "Revise a distribuição: insuficiência do quadro não comprovada." : "Referência atendida.")]),
        { columnStyles: { 0: { cellWidth: 50 }, 1: { cellWidth: 30 }, 2: { cellWidth: 30 }, 3: { cellWidth: 30 }, 4: { cellWidth: 22 }, 5: { cellWidth: 108 } } });
    }
    if ((m.pessoas || []).length) {
      secao(rel.fixa ? "Antes e depois por colaborador — semana recorrente" : "Antes e depois por colaborador — mesmo mês da proposta", 30);
      const nomesContratar = new Set((m.contratados || []).map((x) => x.nome));
      quadro(["Colaborador", "Função", "Horas 6×1 » 5×2", "Dias de trabalho", "Dias sem trabalho", "Semanas abaixo do alvo"],
        m.pessoas.map((p) => [p.nome, p.funcao || "Não informada", `${fmtHoras(p.horasAntes)} » ${fmtHoras(p.horasDepois)}`, `${p.diasAntes} » ${p.diasDepois}`, `${p.folgasAntes} » ${p.folgasDepois}`, String(p.deficits)]),
        { columnStyles: { 0: { cellWidth: 70 }, 1: { cellWidth: 55 } },
          didParseCell(d) {
            if (d.section === "body" && nomesContratar.has(String(d.row.raw[0]))) {
              d.cell.styles.fillColor = DESTAQUE_CONTRATAR.fill;
              d.cell.styles.textColor = DESTAQUE_CONTRATAR.text;
            }
          } });
    }
    // Premissas e ajustes feitos na proposta (os mesmos da aba Análise).
    const premissas = [];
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
      secao("Premissas e ajustes da proposta", 24);
      for (const t of premissas) texto(`• ${t}`, 8.5);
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
  quadro(
    [
      "Colaborador",
      "Dias",
      "Situação",
      "Entrada",
      "Intervalo",
      "Saída",
      "Trabalho",
      "Função",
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
        g.mensagem + (g.acao ? `\nAção: ${g.acao}` : ""),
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
