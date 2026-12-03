// Conteúdo do módulo "Documentos e exportação" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios); as páginas
// de PDF são convertidas em imagem com o pdftoppm.
const IMG = "/ajuda/img/documentos/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const DOCS = `${fig("documentos-proposta", "Documentos da proposta.")}
${legenda([
  "<strong>Baixar PDF do empregador:</strong> relatório resumido para a empresa.",
  "<strong>Baixar quadro da escala (PDF):</strong> só a grade, semana a semana.",
  "<strong>Baixar PDFs dos colaboradores (ZIP):</strong> um PDF detalhado por pessoa.",
  "<strong>Gerar termo aditivo:</strong> um termo por colaborador, em PDF ou Word.",
  "<strong>Ver prévia do termo aditivo.</strong>",
  "<strong>Sobre estes documentos:</strong> resumo do que cada arquivo contém.",
])}`;

export const PAGINAS = {
  "pdf-escala": `
<p>O Reescala gera os documentos da <strong>proposta 5×2</strong> e da <strong>escala atual</strong> em PDF, prontos para conferir, enviar ao cliente e entregar aos colaboradores. Tudo é gerado no navegador, com os dados da tela.</p>

<h2>Onde ficam</h2>
<p>Na etapa <strong>Conversão e comparação</strong>, depois de gerar a proposta, no quadro <strong>Documentos da proposta</strong>:</p>
${DOCS}
<p>Os documentos da escala atual ficam em <strong>Escala atual / prévia avulsa</strong>, depois de pré-visualizar a escala:</p>
${fig("documentos-atual", "Documentos da escala atual.")}
${legenda(["PDF do empregador.", "Quadro da escala.", "PDFs dos colaboradores (ZIP)."])}

<h2>Os documentos</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Documento</th><th>Para quem</th><th>Conteúdo</th></tr></thead>
  <tbody>
    <tr><td><strong>PDF do empregador</strong></td><td>Empresa</td><td>Na proposta: a decisão, a capacidade por função, o antes e depois de cada pessoa e as premissas. Depois: quadro resumido de horários, carga semanal, cobertura e pontos de atenção (veja ${ver("documentos/resumo-empregador", "Resumo para o empregador")}).</td></tr>
    <tr><td><strong>Quadro da escala</strong></td><td>Afixar ou enviar à equipe</td><td>Só a grade, semana a semana, com o horário e o intervalo ou a situação do dia (veja ${ver("documentos/quadro", "Quadro de horário e ordenação")}).</td></tr>
    <tr><td><strong>PDFs dos colaboradores</strong></td><td>Cada colaborador</td><td>Um PDF por pessoa, com o detalhe dia a dia, reunidos em um arquivo ZIP.</td></tr>
    <tr><td><strong>Termos aditivos</strong></td><td>Assinatura</td><td>Modelo de cláusulas por colaborador, em PDF ou Word, dentro de um ZIP (veja ${ver("documentos/termos-aditivos", "Termos aditivos")}).</td></tr>
  </tbody>
</table>

<h2>Cabeçalho, rodapé e marca</h2>
<ul>
  <li>Os PDFs são em A4 paisagem (o termo aditivo, em retrato), com o tipo de documento, a empresa e o CNPJ, o mês ou a data de referência e a fase da jornada.</li>
  <li>O cabeçalho usa a <strong>logomarca e as cores do escritório</strong>, se cadastradas (veja ${ver("empresas/cadastrar", "Marca do escritório nos relatórios")}); senão, a identidade do Reescala.</li>
  <li>O rodapé traz <em>“Elaborado no Reescala • Rascunho”</em>, a versão das regras usada no cálculo, a data e hora de emissão e a numeração das páginas.</li>
  <li>Pessoas <strong>a contratar</strong> aparecem em destaque laranja; elas não recebem termo aditivo.</li>
</ul>
${fig("pdf-empregador", "Primeira página do PDF do empregador da proposta.")}

<h2>Nomes dos arquivos</h2>
<p>Os arquivos levam a empresa, o tipo e o mês (ou a data de referência no padrão fixo), por exemplo <em>padaria-exemplo-ltda-proposta-5x2-2027-01.pdf</em>, <em>…-quadro.pdf</em> e <em>…-colaboradores.zip</em>.</p>

<h2>Antes de baixar</h2>
<ul class="ajuda-checklist">
  <li>Gere a proposta de novo se ela estiver <strong>desatualizada</strong>.</li>
  <li>Confira os pontos de atenção e salve o preenchimento.</li>
  <li>Para baixar documentos, a empresa precisa estar aberta no servidor e dentro do plano; empresa arquivada não exporta.</li>
</ul>
${atencao("Os documentos são rascunhos para conferência. Confira com a convenção coletiva e a situação de cada colaborador antes de entregar ou colher assinaturas.")}`,

  "resumo-empregador": `
<p>O <strong>PDF do empregador</strong> é o relatório para apresentar à empresa. Ele resume a situação em poucas páginas, agrupando o que se repete.</p>

<h2>Na proposta 5×2</h2>
${fig("pdf-empregador", "Página 1: decisão, capacidade por função e antes e depois.")}
<ol class="ajuda-passos">
  <li><strong>Decisão sobre a nova escala:</strong> a conclusão, as horas-pessoa descobertas (com o valor de antes), incompatibilidades, alertas e o próximo passo, no mesmo visual da tela. Com contratação simulada, mostra quem é a contratar.</li>
  <li><strong>Capacidade por função no período:</strong> demanda e trabalho proposto em horas-pessoa, lacunas, pico de faltantes e a explicação.</li>
  <li><strong>Antes e depois por colaborador:</strong> horas 6×1 » 5×2, dias de trabalho, dias sem trabalho e semanas abaixo do alvo.</li>
  <li><strong>Premissas e ajustes da proposta:</strong> o que o sistema assumiu, como a regra automática de almoço ou o domingo fechado.</li>
</ol>
${fig("pdf-empregador-p2", "Página 2: continuação do antes e depois e as premissas.")}

<h2>A parte detalhada</h2>
<p>Em seguida, o relatório traz:</p>
<ul>
  <li><strong>Quadro de horários:</strong> reúne os dias em que a pessoa tem exatamente a mesma situação, entrada, intervalo, saída, horas e função (por exemplo, “02 a 06”). Folgas, feriados, férias e horários especiais ficam em linhas próprias.</li>
  <li><strong>Carga semanal:</strong> horas computadas e alvo por semana, com a situação em cores (verde, âmbar, vermelho) e as parcelas trabalhadas, abonadas e creditadas quando houver.</li>
  <li><strong>Cobertura:</strong> funções, datas, faixas descobertas e quantidades faltantes, reunindo faixas e dias iguais.</li>
  <li><strong>Pontos de atenção:</strong> agrupados por condição, com a quantidade de ocorrências e os colaboradores. Os erros vêm em destaque.</li>
</ul>
<p>Os colaboradores são numerados no documento, para facilitar as referências e distinguir homônimos.</p>
${DOCS}
${dica("O detalhe completo de cada pessoa, data a data, fica nos PDFs individuais do ZIP. O PDF do empregador é o resumo para a conversa com a empresa.")}`,

  quadro: `
<p>O <strong>quadro da escala</strong> é o documento mais simples: só a grade, uma tabela por semana (segunda a domingo), com os colaboradores nas linhas e os dias nas colunas. É o que se costuma afixar no mural ou enviar à equipe.</p>

<h2>Escolher a ordem</h2>
<p>Ao clicar em <strong>Baixar quadro da escala (PDF)</strong>, o sistema pergunta a ordem dos colaboradores:</p>
${fig("ordem-quadro", "Ordem do quadro da escala.")}
<ul>
  <li><strong>Ordem alfabética:</strong> todos os colaboradores pelo nome.</li>
  <li><strong>Agrupado por função principal:</strong> um bloco por função (cargo), em ordem alfabética dentro de cada função.</li>
</ul>
<p>Clique em <strong>Gerar quadro</strong>.</p>

<h2>O documento</h2>
${fig("pdf-quadro", "Primeira página do quadro, em ordem alfabética.")}
<ul>
  <li>Cada célula mostra o <strong>horário de trabalho e o intervalo</strong> (Int.) ou a situação do dia: Folga, Feriado (com o nome), férias e afastamentos.</li>
  <li>Os dias de outro mês, na primeira e na última semana, ficam em branco.</li>
  <li>“(+1d)” indica horário no dia seguinte.</li>
  <li>Pessoas a contratar aparecem em destaque laranja.</li>
  <li>Em ordem alfabética, cada colaborador fica inteiro na página. Agrupado por função, a função não é dividida entre páginas: se não couber, vai inteira para a próxima, com o título da semana repetido como “(continuação)”.</li>
</ul>
${DOCS}
${dica("No padrão fixo, o quadro mostra uma semana recorrente, que vale para qualquer mês.")}`,

  "termos-aditivos": `
<p>Com a mudança de jornada, cada contrato de trabalho precisa de um <strong>termo aditivo</strong>. O Reescala gera um termo por colaborador, já preenchido com o horário, as folgas e a carga da proposta 5×2.</p>
${atencao("O termo é um <strong>modelo de referência</strong>. Confira com a assessoria jurídica e contábil e com a convenção coletiva antes da assinatura.")}

<h2>Escolher as cláusulas</h2>
<p>Clique em <strong>Gerar termo aditivo</strong>, no quadro Documentos da proposta:</p>
${fig("termo-clausulas", "Escolha das cláusulas do termo aditivo.")}
<table class="ajuda-tabela">
  <thead><tr><th>Grupo</th><th>Cláusulas</th></tr></thead>
  <tbody>
    <tr><td><strong>Adequação à EC 141</strong> (preenchidas com a proposta)</td><td>Objeto, Duração do trabalho, Horário de trabalho e Repouso semanal remunerado (obrigatórias); Remuneração, Salário-hora, Distribuição diária da jornada (quando a jornada diária passa de 8h) e Segunda etapa da redução (contratos acima de 40h na fase de 42h).</td></tr>
    <tr><td><strong>Cláusulas complementares</strong> (texto padrão)</td><td>Colaboração com outras áreas, compensação e prorrogação, horas extras, deveres e normas internas, extinção do contrato, transferência, viagens, eventos, atestados, responsabilidade por danos, celular particular, câmeras, equipamentos corporativos, sigilo e uso de imagem. Há <em>Selecionar todos</em> e <em>Remover seleção</em>.</td></tr>
    <tr><td><strong>Encerramento</strong></td><td>Disposições finais e Foro.</td></tr>
  </tbody>
</table>
<p>As cláusulas são numeradas na ordem da tela. A escolha fica guardada neste navegador para os próximos termos.</p>

<h2>Baixar</h2>
<ul>
  <li><strong>Baixar PDF</strong> ou <strong>Baixar Word</strong>: um termo para cada colaborador da proposta, todos juntos em um arquivo ZIP.</li>
  <li>Pessoas a contratar não recebem termo.</li>
  <li>CPF, salário, endereço, CTPS e o fundamento da distribuição diária ficam em branco para o escritório completar. Use o Word para editar antes de imprimir.</li>
</ul>
${fig("pdf-termo", "Primeira página do termo aditivo de um colaborador fictício.")}

<h2>Prévia</h2>
<p>Em <strong>Ver prévia do termo aditivo</strong>, abaixo dos botões, a tela mostra o termo do primeiro colaborador com as cláusulas escolhidas, para conferir antes de baixar.</p>
${fig("termo-previa", "Prévia do termo aditivo na tela.")}
<ul class="ajuda-checklist">
  <li>Confira o horário, as folgas e a carga de cada pessoa na proposta antes de gerar.</li>
  <li>Revise as cláusulas complementares: o texto é padrão e pode não se aplicar.</li>
  <li>Complete os campos em branco e colha as assinaturas.</li>
</ul>`,
};
