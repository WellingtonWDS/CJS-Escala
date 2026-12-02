// Conteúdo do módulo "Cobertura operacional" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/cobertura/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const ETAPA = `${fig("cobertura", "Etapa Cobertura de uma padaria: um atendente e um padeiro em todo o horário de funcionamento.")}
${legenda([
  "<strong>Ativar a cobertura operacional.</strong>",
  "<strong>Faixas cadastradas</strong>, em ordem de função, com <em>Editar</em> e <em>Remover</em>.",
  "<strong>Função</strong>: as funções vêm do cadastro dos colaboradores.",
  "<strong>Início</strong> da faixa.",
  "<strong>Fim</strong> da faixa.",
  "<strong>Mínimo de pessoas</strong> (1 a 999).",
  "<strong>Dias em que esta faixa é necessária</strong>, com <em>Selecionar todos</em> e <em>Remover seleção</em>.",
  "<strong>Também exigir em feriados cadastrados.</strong>",
  "<strong>+ Adicionar faixa.</strong>",
])}`;

export const PAGINAS = {
  ativar: `
<p>A <strong>cobertura operacional</strong> é o mínimo de pessoas por <strong>função</strong>, <strong>horário</strong> e <strong>dia</strong> para a empresa funcionar, por exemplo “1 atendente das 06:00 às 20:30, de segunda a sábado”. É com ela que o Reescala conclui se a equipe atual dá conta da operação na escala 5×2.</p>

<h2>Quando ativar</h2>
<ul>
  <li><strong>Para concluir se o quadro é suficiente:</strong> sem cobertura, o sistema não consegue afirmar que a equipe atende à operação, só comparar com a presença de hoje.</li>
  <li><strong>Para orientar a proposta:</strong> a conversão distribui as folgas e os horários buscando reduzir as faixas descobertas.</li>
  <li><strong>Para buscar ajustes e simular contratações:</strong> as duas ferramentas trabalham sobre as faixas descobertas.</li>
</ul>
<p>É opcional para gerar a proposta. Para equipes pequenas, em que todos fazem tudo, uma faixa por função já basta.</p>

<h2>Como ativar</h2>
<ol class="ajuda-passos">
  <li>Na etapa <strong>6. Cobertura</strong>, ligue a chave ao lado do título <em>Cobertura operacional</em>.</li>
  <li>Cadastre as faixas de cada função (veja ${ver("cobertura/minimos", "Mínimo por função, horário e dia")}).</li>
  <li>Gere a escala atual e a proposta para ver o resultado (veja ${ver("cobertura/leitura", "Ler a cobertura no resultado")}).</li>
</ol>
${ETAPA}

<h2>O que muda com a cobertura ativa</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Sem cobertura</th><th>Com cobertura</th></tr></thead>
  <tbody>
    <tr><td>A proposta usa como referência a presença da escala atual: “Referência estimada a partir dos horários efetivamente trabalhados na escala atual. Não é uma demanda operacional confirmada…”</td><td>A proposta é avaliada pelas faixas, funções e quantidades informadas.</td></tr>
    <tr><td>A conclusão vale só se a empresa precisar manter a mesma presença de hoje.</td><td>A conclusão diz se o quadro é suficiente, insuficiente ou precisa de ajustes.</td></tr>
    <tr><td>O relatório da escala atual não mostra lacunas por função.</td><td>O relatório lista cada faixa descoberta, com data, função, horário e quantos faltam.</td></tr>
  </tbody>
</table>
${fig("resumo-proposta", "Com a cobertura ativa, a proposta conclui se o quadro é suficiente.")}
${legenda(["Conclusão sobre a equipe.", "Horas-pessoa descobertas, incompatibilidades e alertas.", "Próximo passo."])}
${dica("Desligar a chave não apaga as faixas: elas ficam guardadas e voltam ao ligar de novo.")}`,

  minimos: `
<p>Cada <strong>faixa</strong> diz: nesta função, neste horário e nestes dias, preciso de pelo menos N pessoas. Uma função pode ter várias faixas, por exemplo um mínimo maior no horário de pico.</p>
${ETAPA}

<h2>Cadastrar uma faixa</h2>
<ol class="ajuda-passos">
  <li>Escolha a <strong>Função</strong>. A lista traz os cargos cadastrados nos colaboradores; sem nenhum cargo preenchido, aparece <em>“Preencha o Cargo / função de pelo menos um colaborador para cadastrar a cobertura.”</em></li>
  <li>Informe <strong>Início</strong> e <strong>Fim</strong>. O formulário começa com 09:00 às 18:00.</li>
  <li>Informe o <strong>Mínimo de pessoas</strong>.</li>
  <li>Marque os <strong>dias</strong> em que a faixa é necessária. O formulário começa com os dias operacionais da empresa.</li>
  <li>Se a faixa vale também em feriados, marque <strong>Também exigir em feriados cadastrados</strong>.</li>
  <li>Clique em <strong>+ Adicionar faixa</strong>.</li>
</ol>

<h2>Regras de cálculo</h2>
<ul>
  <li><strong>Dias:</strong> a faixa vale nos dias escolhidos, mesmo que não sejam dias operacionais da empresa.</li>
  <li><strong>Virada do dia:</strong> fim anterior ao início termina no dia seguinte (aparece <em>termina no dia seguinte</em>); os dias e os feriados se referem ao início da faixa.</li>
  <li><strong>24 horas:</strong> início igual ao fim (00:00 a 00:00) vale 24 horas.</li>
  <li><strong>Sobreposição:</strong> faixas sobrepostas da mesma função usam o <strong>maior</strong> mínimo, sem somar.</li>
  <li><strong>Função:</strong> corresponde ao cargo, ignorando acentos, maiúsculas e espaços extras.</li>
  <li><strong>Funções habilitadas:</strong> cada pessoa pode atender às funções para as quais está habilitada, em períodos distintos, sem contar em duas ao mesmo tempo (veja ${ver("colaboradores/funcoes", "Funções e funções habilitadas")}).</li>
  <li><strong>Intervalos</strong> são descontados: quem está almoçando não conta como presente.</li>
  <li><strong>Feriados:</strong> por padrão, a faixa não é exigida em feriados (<em>Exceto feriados</em>). No padrão fixo, a faixa aparece como <em>Toda semana</em>.</li>
</ul>

<h2>Exemplo com horário de pico</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Função</th><th>Horário</th><th>Mínimo</th><th>Dias</th></tr></thead>
  <tbody>
    <tr><td>Atendente</td><td>06:00–20:30</td><td>1</td><td>Seg a Sáb</td></tr>
    <tr><td>Atendente</td><td>11:00–14:00</td><td>3</td><td>Seg a Sex</td></tr>
    <tr><td>Atendente</td><td>08:00–13:00</td><td>2</td><td>Sáb</td></tr>
  </tbody>
</table>
<p>Das 11:00 às 14:00, de segunda a sexta, valem 3 atendentes (o maior mínimo), não 4.</p>

<h2>Editar e remover</h2>
${fig("editar-faixa", "Edição de uma faixa.")}
${legenda([
  "<strong>Editar</strong> carrega a faixa no formulário.",
  "O formulário com os dados da faixa.",
  "<strong>Salvar alteração.</strong>",
  "<strong>Cancelar edição.</strong>",
])}
<p><strong>Remover</strong> apaga a faixa na hora, sem confirmação. Qualquer mudança nas faixas marca a escala e a proposta como desatualizadas.</p>

<h2>Mensagens de validação</h2>
<ul>
  <li><em>“Selecione uma função preenchida no cadastro dos colaboradores.”</em></li>
  <li><em>“Informe horários válidos para início e fim (iguais = 24 horas).”</em></li>
  <li><em>“O mínimo deve ser um número inteiro entre 1 e 999.”</em></li>
  <li><em>“Selecione ao menos um dia da semana válido.”</em></li>
</ul>
${atencao("Informe o mínimo para a operação funcionar, não o ideal. Faixas exageradas levam a uma conclusão de “insuficiente” e a sugestões de contratação maiores do que o necessário.")}`,

  leitura: `
<p>Com a cobertura ativa, o resultado mostra onde e quando falta gente, tanto na escala atual quanto na proposta 5×2.</p>

<h2>Na escala atual</h2>
<p>Em <strong>Conversão e comparação</strong> → <em>Escala atual / prévia avulsa</em> → <em>Pré-visualizar escala atual</em>, abaixo da grade aparece o quadro <strong>Cobertura por horário e função</strong>:</p>
${fig("relatorio-escala-atual", "Cobertura da escala atual de uma padaria com equipe enxuta.")}
${legenda([
  "<strong>Cobertura por horário e função.</strong>",
  "Resumo: quantas faixas estão descobertas, em quantos dias, e o total de <strong>horas-pessoa faltantes</strong>.",
  "Uma linha por faixa descoberta: data, função, horário, mínimo, presentes e quantos faltam.",
])}
<ul>
  <li><strong>Presentes</strong> são as pessoas alocadas na função para a qual estão habilitadas e trabalhando no período, sem contar intervalos, folgas ou funções diferentes.</li>
  <li><strong>Horas-pessoa</strong> somam a duração de cada falta multiplicada pela quantidade que falta. Uma hora sem 2 pessoas = 2 horas-pessoa.</li>
  <li>Sem faltas, aparece <em>“Todas as faixas aplicáveis estão cobertas na escala atual.”</em></li>
  <li>Se nenhuma faixa se aplica ao período, confira os dias da semana, o dia inicial e a opção de feriados.</li>
</ul>
<p>No exemplo, as faltas ficam nos horários de almoço (10:00–11:00 e 16:00–17:00): com uma pessoa por função, quando ela almoça, ninguém cobre.</p>

<h2>Na proposta 5×2</h2>
<p>Depois de <strong>Gerar proposta 5×2 e comparar</strong>, o quadro <strong>Decisão sobre a nova escala</strong> resume a conclusão:</p>
${fig("resumo-proposta", "Resumo da proposta: quadro insuficiente, com contratação sugerida.")}
${legenda([
  "<strong>Conclusão</strong> sobre a equipe.",
  "<strong>Indicadores:</strong> horas-pessoa descobertas na proposta (e na escala atual, em <em>Antes</em>), incompatibilidades e alertas. Clique para ir ao detalhe.",
  "<strong>Próximo passo</strong> recomendado.",
])}
<table class="ajuda-tabela">
  <thead><tr><th>Conclusão</th><th>O que significa</th></tr></thead>
  <tbody>
    <tr><td>O quadro atual é suficiente para cobrir a operação informada nesta proposta 5×2.</td><td>Todas as faixas ficam cobertas, sem incompatibilidades.</td></tr>
    <tr><td>O quadro atual é insuficiente para manter esta operação nas condições cadastradas.</td><td>Mesmo com a melhor distribuição, falta capacidade. O sistema sugere contratações.</td></tr>
    <tr><td>A proposta precisa de ajustes de horários ou distribuição.</td><td>Há lacunas que a distribuição pode resolver: use a busca de ajustes de cobertura.</td></tr>
    <tr><td>A operação está coberta, mas há incompatibilidades a corrigir.</td><td>Confira os pontos de atenção.</td></tr>
    <tr><td>Ainda não é possível concluir se o quadro atual é suficiente.</td><td>Faltam dados para avaliar.</td></tr>
  </tbody>
</table>
${atencao("O pico de pessoas faltantes não é o total exato de contratações. Antes de decidir, use a <em>busca de ajustes de cobertura</em>: lacunas que ela consegue fechar não exigem contratação.")}

<h2>Análise da equipe</h2>
<p>A aba <strong>Análise da equipe</strong> detalha a conclusão em seções recolhíveis:</p>
${fig("analise-equipe", "Aba Análise da equipe.")}
${legenda([
  "Aba <strong>Análise da equipe</strong>.",
  "Seções: diagnóstico da equipe e contratação (faixas com atenção), folgas e repousos, ajustes e premissas, distribuição da carga semanal e tabelas detalhadas (capacidade por função, antes e depois, e as faixas descobertas). Use <em>Expandir tudo</em> e <em>Recolher tudo</em>.",
])}

<h2>O que fazer com as faltas</h2>
<ol class="ajuda-passos">
  <li><strong>Confira as faixas:</strong> os mínimos e os horários estão certos?</li>
  <li><strong>Reveja as regras que limitam a proposta:</strong> dias permitidos para folga, janelas de almoço, horário de funcionamento, restrições individuais e funções habilitadas.</li>
  <li><strong>Busque ajustes de cobertura</strong> (veja ${ver("resultado/busca-ajustes", "Buscar ajustes de cobertura")}).</li>
  <li><strong>Simule contratações:</strong> inclua a sugestão do sistema ou uma pessoa “A contratar” na proposta (veja ${ver("resultado/contratacao", "Simular contratação")}).</li>
</ol>`,
};
