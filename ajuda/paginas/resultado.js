// Conteúdo do módulo "Resultado e ajustes" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/resultado/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const ABAS = `${fig("abas", "Busca de ajustes, documentos e as abas do resultado.")}
${legenda([
  "<strong>Escala proposta:</strong> a grade do mês, com filtro por função.",
  "<strong>Pontos de atenção:</strong> incompatibilidades, alertas e pendências, com o total ao lado.",
  "<strong>Análise da equipe:</strong> seções recolhíveis com o diagnóstico e as tabelas.",
  "<strong>Conferência com o diagnóstico:</strong> compara a proposta com as respostas do diagnóstico da empresa.",
])}`;

export const PAGINAS = {
  abas: `
<p>Depois de <strong>Gerar proposta 5×2 e comparar</strong>, a etapa Conversão e comparação mostra o bloco <strong>3. Resultado da proposta 5×2</strong>: a decisão sobre a nova escala, a busca de ajustes, os documentos e quatro abas.</p>

<h2>De cima para baixo</h2>
<ol class="ajuda-passos">
  <li><strong>Decisão sobre a nova escala:</strong> a conclusão, os indicadores (horas-pessoa descobertas, incompatibilidades, alertas e pendências), o próximo passo e a simulação de contratação (veja ${ver("cobertura/leitura", "Ler a cobertura no resultado")}).</li>
  <li><strong>Readequar escala · ajustes de cobertura:</strong> a busca automática de melhorias (veja ${ver("resultado/busca-ajustes", "Buscar ajustes de cobertura")}).</li>
  <li><strong>Documentos da proposta:</strong> PDF do empregador, quadro da escala, PDFs dos colaboradores e termos aditivos (veja o módulo Documentos e exportação).</li>
  <li><strong>Abas</strong> com a grade e as análises.</li>
</ol>
${ABAS}

<h2>As abas</h2>
<h3>Escala proposta</h3>
<p>A grade do mês, com dias na horizontal, semanas na vertical e o resumo da semana na última coluna. Use <strong>Filtrar por função</strong> para ver só uma função: o filtro é visual, e cálculos, ajustes e PDFs continuam com a equipe completa. Clique em um card para editar o dia (veja ${ver("resultado/editar-grade", "Editar dias na grade")}). Abaixo da grade fica o <strong>Resumo geral do mês</strong> de cada pessoa.</p>
<h3>Pontos de atenção</h3>
<p>As ocorrências da validação, agrupadas por assunto e nível (veja ${ver("legislacao/pendencias", "Pendências e pontos de atenção")}). O número ao lado do nome da aba é o total.</p>
<h3>Análise da equipe</h3>
<p>Seções recolhíveis com o diagnóstico da equipe, folgas e repousos, ajustes e premissas, distribuição da carga e tabelas detalhadas (veja ${ver("resultado/analise", "Aba Análise")}).</p>
${fig("analise", "Aba Análise da equipe, com o diagnóstico aberto.")}
${legenda(["Título da seção.", "Conteúdo da seção."])}
<h3>Conferência com o diagnóstico</h3>
<p>Confere se a proposta respeita as respostas do diagnóstico da empresa: funcionamento, mínimo por função, alterações aceitas, ACT/CCT, prioridades e equipe (veja ${ver("empresas/diagnostico-empresa", "Diagnóstico da empresa")}).</p>

<h2>A escala atual</h2>
<p>Em <strong>Escala atual / prévia avulsa</strong>, abaixo do botão de gerar, ficam a escala atual 6×1 (<em>Pré-visualizar escala atual / gerar escala avulsa</em>), os documentos dela e seus pontos de atenção.</p>
${dica("O resultado fica salvo no preenchimento. Ao reabrir, ele volta como foi gerado; se alguma regra do sistema mudou desde então, o sistema pede para gerar de novo.")}`,

  "editar-grade": `
<p>A grade da proposta (e a da escala atual) pode ser ajustada à mão: trocar o status de um dia, mudar horários ou trocar dois dias de lugar. Cada alteração é validada na hora.</p>

<h2>Alterar o status de um dia</h2>
<ol class="ajuda-passos">
  <li>Clique no <strong>card</strong> do colaborador no dia.</li>
  <li>Escolha o novo status e clique em <strong>Confirmar</strong>.</li>
  <li>Para trabalho, confira os horários e clique em <strong>Salvar horários</strong>.</li>
</ol>
${fig("editar-status", "Alterar status do dia.")}
<table class="ajuda-tabela">
  <thead><tr><th>Status</th><th>Significado</th></tr></thead>
  <tbody>
    <tr><td><strong>T</strong></td><td>Trabalho.</td></tr>
    <tr><td><strong>F</strong></td><td>Folga ou repouso.</td></tr>
    <tr><td><strong>FE</strong></td><td>Feriado trabalhado. Se o dia não for feriado cadastrado, o sistema pede confirmação. Não existe no padrão fixo.</td></tr>
    <tr><td><strong>FC</strong></td><td>Folga compensatória. Use somente quando houver fundamento para a compensação; o sistema pede confirmação.</td></tr>
  </tbody>
</table>
<p>Dias com férias, afastamento ou indisponibilidade não podem ser editados na grade: altere a restrição no cadastro e gere de novo. Dias anteriores à admissão (NC) também não.</p>

<h2>Editar horários</h2>
${fig("editar-horario", "Editar horários de trabalho.")}
<ul>
  <li>Informe <strong>Entrada</strong> e <strong>Saída</strong>; o intervalo é opcional (sem intervalo, deixe início e fim vazios).</li>
  <li>Saída anterior à entrada indica término no dia seguinte.</li>
  <li>O horário precisa caber no funcionamento da empresa; caso contrário, aparece <em>“O horário de trabalho ultrapassa o funcionamento da empresa…”</em> e a alteração não é aplicada.</li>
  <li>No padrão fixo, a alteração vale para o mesmo dia da semana em todas as semanas.</li>
</ul>
<p>Depois de salvar, o sistema pergunta se deseja replicar o horário para outros dias (veja ${ver("resultado/replicar", "Replicar horário")}).</p>

<h2>Trocar dois dias</h2>
<p>Para mover uma folga, <strong>arraste</strong> um dia para outro dia do mesmo colaborador. No celular, use o botão <strong>Trocar dois dias</strong>: selecione o primeiro dia e depois o segundo (<kbd>Esc</kbd> cancela). O sistema mostra o impacto na cobertura e pede confirmação; os horários completos acompanham o trabalho. Se o dia de destino tiver funcionamento diferente, há a opção <em>Ajustar ao horário de funcionamento</em>.</p>

<h2>Depois da edição</h2>
<ul>
  <li>Os totais, os pontos de atenção e a cobertura são recalculados na hora.</li>
  <li>O quadro <strong>Revisão da edição manual</strong> resume a alteração e oferece <strong>Buscar readequação</strong>, que procura trocas complementares sem desfazer a sua edição, e <strong>Desfazer última edição</strong>.</li>
  <li>Se a proposta estiver desatualizada, a edição é bloqueada: <em>“A proposta está desatualizada. Gere novamente antes de editar.”</em></li>
</ul>
${atencao("Gerar a proposta de novo descarta as edições manuais. Faça os ajustes finais por último e salve o preenchimento.")}`,

  replicar: `
<p>Depois de editar o horário de um dia, o sistema pergunta <strong>Replicar este horário?</strong>, para aplicar o mesmo horário em outros dias de trabalho da pessoa sem editar um por um.</p>
${fig("replicar", "Replicar o horário de segunda-feira.")}

<h2>Alcance</h2>
<ul>
  <li><strong>Todos os dias de trabalho do mês</strong> (mesmo nas semanas com folga em outros dias).</li>
  <li><strong>Dias da semana marcados abaixo, em todas as semanas do mês.</strong> O próprio dia da semana editado também vale nas outras semanas.</li>
  <li><strong>Dias da semana marcados abaixo, só nesta semana.</strong></li>
</ul>
<p>Em <strong>Dias da semana</strong>, já vêm marcados os dias que tinham o mesmo horário (ou a versão reduzida dele) antes da alteração. Há <em>Selecionar todos</em> e <em>Remover seleção</em>. No padrão fixo, a replicação vale para os dias da semana em todo o padrão.</p>

<h2>O que acontece</h2>
<ul>
  <li>Só <strong>dias de trabalho</strong> recebem o horário: as folgas não mudam.</li>
  <li>Em dias de <strong>funcionamento reduzido</strong>, como o sábado, o horário é encaixado no funcionamento do dia, com a pausa conforme a duração. A mensagem lista esses dias em <em>“Encaixado no funcionamento reduzido…”</em></li>
  <li>Dias que não aceitam o horário ficam de fora e aparecem em <em>“Não aplicado em…”</em>, com o motivo.</li>
  <li>Ao final: <em>“Horário replicado em N dia(s).”</em></li>
</ul>
<p>Clique em <strong>Não replicar</strong> para manter a alteração só no dia editado.</p>
${fig("editar-horario", "A replicação é oferecida depois de salvar os horários de um dia.")}
${dica(`Para dar o mesmo horário a várias pessoas, use o horário individual no cadastro e a opção <em>Copiar horários de outro colaborador</em> (veja ${ver("colaboradores/manual", "Cadastro manual")}).`)}`,

  "busca-ajustes": `
<p>A <strong>busca de ajustes de cobertura</strong> procura melhorias na proposta: trocas de folga, ajustes de entrada e saída, intervalos e funções habilitadas, para reduzir os horários descobertos. Ela mantém o padrão de horário de cada colaborador no mês e <strong>nada é aplicado sem a sua confirmação</strong>.</p>

<h2>Como usar</h2>
<ol class="ajuda-passos">
  <li>No quadro <strong>Readequar escala · ajustes de cobertura</strong>, clique em <strong>Buscar ajustes de cobertura</strong>.</li>
  <li>Acompanhe o progresso (<em>“Calculando alternativas: N de M…”</em>). É possível cancelar; a escala é preservada.</li>
  <li>Leia o resultado e a prévia das alterações.</li>
  <li>Se fizer sentido, clique em <strong>Aplicar ajustes sugeridos</strong>.</li>
  <li>Para voltar, use <strong>Desfazer último ajuste</strong> (disponível enquanto não houver alterações posteriores).</li>
</ol>
${fig("busca-resultado", "Resultado da busca quando a escala já está na menor lacuna possível.")}

<h2>Os resultados possíveis</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Resultado</th><th>O que fazer</th></tr></thead>
  <tbody>
    <tr><td><em>Sugestão encontrada: redução de X horas-pessoa descobertas.</em></td><td>Confira a prévia e aplique.</td></tr>
    <tr><td><em>As faixas cadastradas já estão cobertas…</em></td><td>Nenhum ajuste necessário.</td></tr>
    <tr><td><em>A escala já está na menor lacuna possível com as regras e os cadastros atuais…</em></td><td>Veja em <em>Por que estes horários não podem ser cobertos</em> o motivo e o que fazer: rever regras ou simular contratação.</td></tr>
    <tr><td><em>Nenhuma melhoria encontrada nas N alternativas avaliadas…</em></td><td>Abra <em>Entenda a busca</em> para ver tentativas, impedimentos e limites. Esse resultado não comprova que a escala é inviável.</td></tr>
  </tbody>
</table>

<h2>O que a busca respeita</h2>
<ul>
  <li>Limites de jornada, descansos, intervalos e janelas de almoço.</li>
  <li>Dias permitidos para folga, restrições individuais e edições manuais.</li>
  <li>A carga semanal de cada pessoa: a busca não reduz a meta contratual nem cria abonos para fechar a conta.</li>
  <li>Quem está fora do 6×1 com regime mantido não é alterado.</li>
</ul>
<p>Os dias alterados pela busca ganham a marca <strong>↻</strong> na grade (veja ${ver("resultado/marcas", "Marcas dos cards e legenda")}).</p>
${ABAS}
${dica("Rode a busca antes de concluir que falta gente: lacunas que ela consegue fechar não exigem contratação.")}`,

  marcas: `
<p>Alguns cards da grade têm um símbolo no canto superior direito. São <strong>marcas</strong> que indicam algo feito pelo sistema naquele dia. Passe o mouse sobre a marca para ler a explicação.</p>
${fig("marcas", "Card com a marca ⇄ (intervalo sugerido para cobertura).")}
${legenda(["<strong>Marca</strong> no canto do card."])}

<h2>As marcas</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Marca</th><th>Significado</th></tr></thead>
  <tbody>
    <tr><td><strong>↻</strong></td><td>Ajuste de cobertura aplicado pela busca de ajustes.</td></tr>
    <tr><td><strong>⇄</strong></td><td>Intervalo sugerido para cobertura: o almoço foi deslocado para não deixar a função descoberta.</td></tr>
    <tr><td><strong>↓</strong></td><td>Intervalo ajustado ao expediente, com a nova duração entre parênteses.</td></tr>
  </tbody>
</table>
<p>Abaixo da grade, a <strong>legenda</strong> lista só as marcas presentes no mês:</p>
${fig("legenda-marcas", "Legenda das marcas, abaixo da grade.")}
${legenda(["Legenda das marcas presentes."])}

<h2>Outras indicações nos cards</h2>
<ul>
  <li><strong>Cores:</strong> verde para trabalho e azul para folga.</li>
  <li><strong>Função:</strong> quando a pessoa trabalha em outra função habilitada no dia (veja ${ver("proposta/habilitados", "Remanejamento de habilitados")}).</li>
  <li><strong>A CONTRATAR:</strong> pessoa fictícia incluída pela simulação de contratação, com borda tracejada.</li>
  <li><strong>VA, AF e I:</strong> férias, afastamento e indisponibilidade.</li>
  <li><strong>NC:</strong> data anterior à admissão (não é folga).</li>
  <li>Abaixo dos dias, o nome do <strong>feriado</strong> quando houver.</li>
</ul>`,

  analise: `
<p>A aba <strong>Análise da equipe</strong> explica a conclusão da proposta em seções recolhíveis. O número ao lado de cada título é a quantidade de itens, e a cor da borda indica a gravidade.</p>
${fig("analise", "Seção Diagnóstico da equipe e contratação aberta.")}
${legenda([
  "Título da seção, com a quantidade e o resumo. Clique para abrir ou recolher; <em>Expandir tudo</em> e <em>Recolher tudo</em> ficam no alto da aba.",
  "Conteúdo: a situação da equipe e, em <em>Por que o quadro não comporta a operação?</em>, as verificações semana a semana.",
])}

<h2>As seções</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Seção</th><th>O que mostra</th></tr></thead>
  <tbody>
    <tr><td><strong>Rodízio da folga consecutiva</strong></td><td>Quando a opção está ativa: o grupo do mês e a tabela do ciclo (veja ${ver("proposta/folga-consecutiva", "Folga consecutiva periódica")}).</td></tr>
    <tr><td><strong>Diagnóstico da equipe e contratação</strong></td><td>Se falta capacidade, por função e semana, e onde a cobertura precisa de atenção.</td></tr>
    <tr><td><strong>Folgas e repousos</strong></td><td>Revezamento quinzenal e domingos.</td></tr>
    <tr><td><strong>Ajustes e premissas da proposta</strong></td><td>O que o sistema assumiu, como janelas de almoço não preenchidas.</td></tr>
    <tr><td><strong>Distribuição da carga semanal</strong></td><td>Quem teve a carga rateada e por quê.</td></tr>
    <tr><td><strong>Tabelas detalhadas</strong></td><td>Capacidade por função, antes e depois, e as faixas descobertas.</td></tr>
  </tbody>
</table>
<p>No fim da aba, uma nota lembra o mês comparado e que a análise orienta a decisão, mas não certifica a regularidade da escala. No padrão fixo, a análise explica qual semana foi usada nas contas.</p>
${ABAS}`,

  contratacao: `
<p>Quando a equipe não dá conta da operação, o Reescala ajuda a dimensionar contratações: sugere quantas pessoas, com que carga e em que horários, e permite incluí-las na proposta para ver o resultado.</p>

<h2>Simular contratação</h2>
<p>No quadro <strong>Decisão sobre a nova escala</strong>, abra <strong>Simular contratação</strong>:</p>
${fig("contratacao", "Contratação sugerida e simulação.")}
${legenda([
  "<strong>Contratação sugerida</strong> e <strong>Incluir na proposta</strong>: inclui todas as sugestões de uma vez.",
  "<strong>Horas-pessoa descobertas por função</strong>: descobertas no mês, pior semana, quantas faltam ao mesmo tempo e a sugestão.",
  "<strong>Incluir sugestão</strong> de uma função.",
  "<strong>Escolha manual:</strong> função, carga semanal (1 a 44h) e quantidade (até 10), com <em>Incluir na proposta</em>.",
])}
<ul>
  <li>Para cada pessoa, o sistema sugere o horário de cada dia em que a função fica descoberta (turno mínimo de 4h, com a pausa legal) e a carga que cabe nesses horários em até cinco dias, limitada a 42h. Na empresa 24 horas, a noite descoberta vira um horário que atravessa a meia-noite (ex.: 22:00 às 07:00).</li>
  <li>Quando faltam várias pessoas ao mesmo tempo, cada contratação cobre uma camada.</li>
  <li>O pico de faltantes não é o total exato de contratações. Lacunas que a busca de ajustes consegue fechar não exigem contratação.</li>
</ul>

<h2>A pessoa “A contratar”</h2>
<p>Ao incluir, a proposta é gerada de novo com a pessoa fictícia:</p>
${fig("a-contratar", "Atendente a contratar, de 40h, incluída pela simulação manual.")}
${legenda(["Card <strong>A CONTRATAR</strong>, com borda tracejada."])}
<ul>
  <li>Ela aparece na grade com horário e folgas, entra na cobertura e nos indicadores.</li>
  <li><strong>Não</strong> entra na escala atual nem nos termos aditivos; nos relatórios, aparece em destaque.</li>
  <li>O quadro de decisão mostra <em>Inclui N pessoa(s) a contratar</em> e o botão <strong>Remover contratações</strong>.</li>
</ul>
${atencao("A contratação sugerida é uma estimativa para apoiar a decisão. Confira as conclusões depois de incluir: compare as horas-pessoa descobertas e os pontos de atenção antes e depois.")}
${dica(`Antes de simular contratações, rode a ${ver("resultado/busca-ajustes", "busca de ajustes de cobertura")} e revise as regras que limitam a proposta.`)}`,
};
