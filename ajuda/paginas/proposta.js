// Conteúdo do módulo "Proposta 5×2" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/proposta/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const OPCOES = `${fig("opcoes", "Opções da proposta 5×2, na etapa Conversão e comparação.")}
${legenda([
  "<strong>Mês da proposta 5×2.</strong>",
  "<strong>Referência da mudança:</strong> fase automática ou simulada.",
  "<strong>Folgas da proposta.</strong>",
  "<strong>Folga consecutiva.</strong>",
  "<strong>Completar a carga diária.</strong>",
  "<strong>Prioridade da proposta.</strong>",
  "<strong>Gerar proposta 5×2 e comparar.</strong>",
])}`;

const CARGA_PRIORIDADE = `${fig("carga-prioridade", "Opções “Manter o horário de hoje” e “Cobrir o funcionamento”, com a explicação de cada uma.")}
${legenda([
  "<strong>Completar a carga diária.</strong>",
  "Explicação da opção escolhida.",
  "<strong>Prioridade da proposta.</strong>",
  "Explicação da prioridade escolhida.",
])}`;

export const PAGINAS = {
  gerar: `
<p>A <strong>proposta 5×2</strong> é a nova escala que o Reescala monta a partir da escala atual 6×1: mesma equipe, mesmos dias de funcionamento, duas folgas por semana e a carga da fase legal. A escala atual é preservada; a proposta é calculada à parte e comparada com ela.</p>

<h2>Passo a passo</h2>
<ol class="ajuda-passos">
  <li>Confira as etapas 1 a 7. Pendências de preenchimento impedem a geração (veja ${ver("legislacao/pendencias", "Pendências e pontos de atenção")}).</li>
  <li>Na etapa <strong>8. Conversão e comparação</strong>, escolha o mês e as opções.</li>
  <li>Clique em <strong>Gerar proposta 5×2 e comparar</strong>. Enquanto calcula, o botão mostra <em>Gerando proposta…</em></li>
  <li>Leia o resultado e ajuste o que for preciso.</li>
  <li>Salve o preenchimento.</li>
</ol>
${OPCOES}
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>Onde está explicada</th></tr></thead>
  <tbody>
    <tr><td>Mês da proposta e referência da mudança</td><td>${ver("periodo/mes-ano", "Escolher o mês e o ano")} e ${ver("legislacao/stf-portaria", "Liminar do STF")}</td></tr>
    <tr><td>Folgas da proposta</td><td>${ver("proposta/distribuicao", "Distribuição das folgas")}</td></tr>
    <tr><td>Folga consecutiva</td><td>${ver("proposta/folga-consecutiva", "Folga consecutiva periódica")}</td></tr>
    <tr><td>Completar a carga diária</td><td>${ver("proposta/carga-diaria", "Completar a carga diária")}</td></tr>
    <tr><td>Prioridade da proposta</td><td>${ver("proposta/prioridade", "Prioridade: carga × cobertura")}</td></tr>
  </tbody>
</table>

<h2>O que a proposta respeita</h2>
<ul>
  <li>Os <strong>horários de hoje</strong> servem de referência: a proposta pode ratear a carga e sugerir novas saídas, respeitando intervalos, descansos e restrições individuais.</li>
  <li>Dias de <strong>até 4h de trabalho</strong> ficam com horário corrido, sem intervalo (a CLT não exige pausa até 4h), mesmo que o horário de referência tenha almoço.</li>
  <li>O <strong>horário de funcionamento</strong> e as atividades fora do horário de cada pessoa.</li>
  <li>Os <strong>dias permitidos para folga</strong>. Quando a empresa abre aos domingos, há preferência pelo repouso nesse dia, sem prejudicar jornada ou cobertura. A escala 5×2 não fecha a empresa aos sábados.</li>
  <li>A meta de cada pessoa: o menor valor entre o contrato e o limite da fase.</li>
  <li>Quem está fora do 6×1 com horário individual em uso mantém o regime atual (veja ${ver("instrumentos/tipos", "Tipos de escala")}).</li>
</ul>

<h2>O resultado</h2>
${fig("resultado", "Resultado da proposta 5×2.")}
${legenda([
  "<strong>Decisão sobre a nova escala:</strong> conclusão, indicadores (horas-pessoa descobertas, incompatibilidades e alertas), próximo passo e <em>Simular contratação</em>. Abaixo, a busca de ajustes de cobertura e os documentos da proposta.",
  "<strong>Abas:</strong> Escala proposta, Pontos de atenção, Análise da equipe e Conferência com o diagnóstico.",
])}
${fig("escala-proposta", "Aba Escala proposta: a grade do mês, com filtro por função.")}
<p>A leitura das conclusões está em ${ver("cobertura/leitura", "Ler a cobertura no resultado")}; os ajustes, no módulo ${ver("resultado/abas", "Resultado e ajustes")}.</p>

<h2>Proposta desatualizada</h2>
<p>Ao mudar uma opção da proposta ou qualquer dado das etapas anteriores, o resultado continua na tela, mas fica marcado como desatualizado:</p>
${fig("desatualizada", "Proposta desatualizada depois de mudar a prioridade.")}
${legenda([
  "Etiqueta <strong>Recalcular proposta</strong>.",
  "<em>“Comparação desatualizada — conclusão suspensa.”</em>",
  "<em>“Gere uma nova proposta antes de decidir ou exportar.”</em>",
])}
${atencao("Antes de exportar documentos ou tomar decisões, confira se a proposta não está desatualizada. Gere de novo e salve o preenchimento.")}`,

  distribuicao: `
<p>O campo <strong>Folgas da proposta</strong> define como o segundo repouso semanal é distribuído na proposta 5×2.</p>
${OPCOES}

<h2>As três opções</h2>
<h3>Distribuir para buscar cobertura — rodízio semanal</h3>
<p>Cada colaborador recebe o segundo repouso no dia que <strong>melhor ajuda a cobertura</strong>, repetido todas as semanas. É a opção padrão e a mais flexível. As folgas ficam só nos dias permitidos da etapa Folgas.</p>

<h3>Revezamento quinzenal do sábado</h3>
<p>Semanas alternadas: em uma, a pessoa trabalha de segunda a sexta; na outra, trabalha no sábado e folga em um dia útil. A equipe é dividida para cobrir todos os sábados, com equilíbrio dentro de cada função. A semana com sábado reduzido fica abaixo do alvo, <strong>sem redução de salário</strong> nem da carga contratual.</p>
<p>Fica indisponível, com o motivo, quando:</p>
<ul>
  <li>a escala é do padrão fixo;</li>
  <li>a empresa não funciona de segunda a sábado, ou funciona aos domingos;</li>
  <li>o sábado não está entre os dias permitidos para rotação.</li>
</ul>

<h3>Fixar sábado e domingo</h3>
<p>Todos folgam aos sábados e domingos. Com essa opção, a folga consecutiva periódica não se aplica: as folgas já são consecutivas.</p>

<h2>Regras que valem nas três</h2>
<ul>
  <li>Os <strong>dias permitidos para rotação</strong> são respeitados à risca; a única exceção é o domingo de repouso previsto em lei (veja ${ver("folgas/dias-permitidos", "Dias permitidos para a rotação")}).</li>
  <li>As <strong>folgas obrigatórias</strong> individuais entram antes das demais.</li>
  <li>O <strong>domingo de repouso</strong> segue a regra de cada pessoa (veja ${ver("folgas/domingo-lei", "Domingo de repouso previsto em lei")}).</li>
  <li>Nenhuma pessoa trabalha sete dias seguidos.</li>
</ul>
${fig("escala-proposta", "Na grade da proposta, as folgas aparecem com F, em azul.")}
${dica("Gere a proposta com mais de uma opção de folga, em preenchimentos separados (Salvar uma cópia), e compare as horas-pessoa descobertas de cada uma.")}`,

  "folga-consecutiva": `
<p>A <strong>folga consecutiva periódica</strong> dá a cada colaborador, de tempos em tempos, as duas folgas juntas: o domingo e o sábado, ou o domingo e a segunda. É uma forma de oferecer “fim de semana prolongado” em rodízio.</p>

<h2>Como funciona</h2>
<ul>
  <li>O <strong>domingo é a folga fixa</strong> de todos (a empresa não funciona aos domingos).</li>
  <li>A cada 2 ou 3 meses, cada pessoa tem a <strong>segunda folga colada ao domingo</strong>: no sábado ou na segunda-feira.</li>
  <li>Em cada mês, <strong>metade</strong> (a cada 2 meses) ou <strong>um terço</strong> (a cada 3 meses) de cada função recebe a folga consecutiva; no mês seguinte, outro grupo.</li>
  <li>Nos meses fora do seu grupo, a segunda folga fica no dia que melhor ajuda a cobertura.</li>
</ul>
${fig("consecutiva-opcao", "Folga consecutiva a cada 2 meses.")}
${legenda(["<strong>Folga consecutiva:</strong> Não prever, A cada 2 meses ou A cada 3 meses.", "Explicação: neste mês, metade de cada função; no seguinte, outro grupo."])}

<h2>Quando está disponível</h2>
<p>A opção fica bloqueada, com o motivo, quando:</p>
<ul>
  <li>a escala é do padrão fixo: <em>“A folga consecutiva periódica muda de um mês para outro; use a escala mensal dinâmica.”</em></li>
  <li>a empresa funciona aos domingos: <em>“A folga consecutiva periódica considera o domingo como folga fixa; disponível quando a empresa não funciona aos domingos.”</em></li>
  <li>as folgas da proposta são sábado e domingo fixos: <em>“Com sábado e domingo fixos, as folgas já são consecutivas.”</em></li>
</ul>

<h2>A tabela do ciclo</h2>
<p>Depois de gerar, a aba <strong>Análise da equipe</strong> mostra a seção <strong>Rodízio da folga consecutiva</strong>:</p>
${fig("consecutiva-ciclo", "Rodízio da folga consecutiva a cada 2 meses.")}
${legenda([
  "<strong>Rodízio da folga consecutiva</strong>, com o ciclo em meses.",
  "Quem tem a folga consecutiva neste mês.",
  "<strong>Tabela do ciclo:</strong> os meses do ciclo, quem tem a folga consecutiva em cada um e a proposta.",
  "<strong>Gerar</strong> o mês seguinte do ciclo com um clique.",
])}
<p>Gere a proposta de cada mês do ciclo para conferir o rodízio completo. Se alguém não tiver dia permitido para a folga consecutiva (sábado ou segunda desmarcados nos dias permitidos), a seção avisa: <em>“Sem dia permitido para a folga consecutiva…”</em></p>
${dica("O rodízio é feito dentro de cada função, para que nenhuma função perca metade da equipe no mesmo sábado ou segunda.")}`,

  "carga-diaria": `
<p>Na 5×2, a carga semanal é dividida em cinco dias em vez de seis. Para 42h, por exemplo, são 8h24 por dia. O campo <strong>Completar a carga diária</strong> diz como chegar a essa carga quando o horário de hoje não basta.</p>
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>Como funciona</th><th>Quando usar</th></tr></thead>
  <tbody>
    <tr><td><strong>Estender a jornada (mantém o almoço)</strong></td><td>Mantém o almoço e estende a saída (ou antecipa a entrada), dentro do funcionamento.</td><td>Padrão. Quando o funcionamento tem folga para alongar o dia.</td></tr>
    <tr><td><strong>Reduzir o almoço (mantém entrada e saída)</strong></td><td>Mantém entrada e saída de hoje e reduz o almoço até o mínimo (1h, ou o mínimo do ACT/CCT); só estende a saída se nem assim couber.</td><td>Quando o horário de entrada e saída não pode mudar e o almoço hoje é maior que 1h.</td></tr>
    <tr><td><strong>Manter o horário de hoje (só ajustar as folgas)</strong></td><td>Mantém entrada e saída de hoje e só ajusta as folgas (dois repousos). A carga semanal pode ficar abaixo do contrato, sem redução salarial.</td><td>Quando a equipe já trabalha menos que a carga contratada, por exemplo uma lanchonete das 18h à meia-noite.</td></tr>
  </tbody>
</table>
${CARGA_PRIORIDADE}

<h2>Limites que continuam valendo</h2>
<ul>
  <li><strong>Limite diário:</strong> 8h, ou 8h24 na transição de 42h sem ACT/CCT, ou o limite do ACT/CCT ou do acordo individual.</li>
  <li><strong>Funcionamento da empresa</strong> e as atividades fora do horário de cada pessoa.</li>
  <li><strong>Duração do almoço</strong> e janelas de início, da etapa Jornada (veja ${ver("jornada/janelas-almoco", "Janelas de início do almoço")}).</li>
  <li><strong>Restrições individuais</strong>, como horários permitidos.</li>
</ul>
<p>Quando a carga não cabe, a aba <strong>Análise da equipe</strong>, na seção <em>Distribuição da carga semanal</em>, explica o motivo: os horários não comportam o alvo, faltam dias disponíveis, a semana tem sábado do revezamento quinzenal ou seria preciso ultrapassar o limite diário autorizado.</p>
${OPCOES}`,

  prioridade: `
<p>Às vezes não dá para fechar a carga de todos e cobrir todos os horários ao mesmo tempo. O campo <strong>Prioridade da proposta</strong> diz o que vem primeiro.</p>
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>Como funciona</th></tr></thead>
  <tbody>
    <tr><td><strong>Completar a carga semanal</strong> (padrão)</td><td>Garante primeiro a carga semanal de cada pessoa; entre as opções que fazem isso, escolhe a de melhor cobertura.</td></tr>
    <tr><td><strong>Cobrir o funcionamento</strong></td><td>Distribui folgas e habilitados para cobrir os horários de funcionamento, mesmo que alguém fique abaixo da carga semanal em dias curtos (sem redução salarial).</td></tr>
  </tbody>
</table>
${CARGA_PRIORIDADE}

${fig("resultado", "O efeito da prioridade aparece nas horas-pessoa descobertas e na distribuição da carga.")}
${legenda(["Decisão sobre a nova escala, com os indicadores.", "Abas do resultado; a distribuição da carga fica em Análise da equipe."])}

<h2>Como escolher</h2>
<ul>
  <li>Use <strong>Completar a carga semanal</strong> quando a empresa quer manter as horas contratadas de cada pessoa, por exemplo para não ter horas a compensar.</li>
  <li>Use <strong>Cobrir o funcionamento</strong> quando a operação não pode ficar descoberta e a empresa aceita que alguém trabalhe menos em semanas com dias curtos, como o sábado reduzido.</li>
  <li>Na dúvida, gere com as duas opções, em preenchimentos separados, e compare as horas-pessoa descobertas e a distribuição da carga.</li>
</ul>
${atencao("Em nenhuma das opções a proposta reduz o salário ou a carga contratual: quem fica abaixo da carga semanal em uma semana aparece na análise, para a empresa decidir.")}
${dica(`A prioridade faz mais diferença com a cobertura ativa. Sem faixas cadastradas, a proposta usa a presença da escala atual como referência (veja ${ver("cobertura/ativar", "Ativar a cobertura")}).`)}`,

  habilitados: `
<p>Quem tem <strong>funções habilitadas</strong> pode ser deslocado, na proposta, para cobrir outra função no dia em que ela fica descoberta, por exemplo uma atendente que também sabe trabalhar como padeira.</p>

<h2>Quando acontece</h2>
<ul>
  <li>A <strong>cobertura operacional</strong> precisa estar ativa, com faixas cadastradas.</li>
  <li>Pelo menos uma pessoa precisa ter funções habilitadas além da principal (veja ${ver("colaboradores/funcoes", "Funções e funções habilitadas")}).</li>
</ul>

<h2>As regras do remanejamento</h2>
<ol class="ajuda-passos">
  <li>Cada função é ocupada primeiro por quem a tem como <strong>função principal</strong>.</li>
  <li>Um habilitado só cobre outra função no dia em que a <strong>própria função tem gente sobrando</strong>.</li>
  <li>A troca só é aceita quando o <strong>total de minutos descobertos diminui</strong> e a função de origem <strong>não fica descoberta</strong>.</li>
  <li>No fim, remanejamentos que deixaram de ser necessários são desfeitos.</li>
  <li>A pessoa nunca conta em duas funções ao mesmo tempo.</li>
</ol>

<h2>Na grade</h2>
${fig("habilitado-grade", "Atendente remanejada para Padeiro em uma segunda-feira.")}
${legenda([
  "Card de quem foi remanejado.",
  "<strong>Função:</strong> a função em que a pessoa trabalha naquele dia. Passe o mouse para ver o detalhe.",
])}
<p>No exemplo, a cobertura exige dois padeiros e há atendentes de sobra: a Atendente Demo 05, habilitada como padeiro, cobre a padaria na segunda-feira.</p>
${OPCOES}
<ul>
  <li>Com a prioridade <strong>Cobrir o funcionamento</strong>, a proposta distribui folgas e habilitados para cobrir os horários de funcionamento (veja ${ver("proposta/prioridade", "Prioridade: carga × cobertura")}).</li>
  <li>A <strong>busca de ajustes de cobertura</strong> também pode alternar funções habilitadas por período, dentro do mesmo dia (veja ${ver("resultado/busca-ajustes", "Buscar ajustes de cobertura")}).</li>
</ul>
${atencao("Habilitar é dizer que a pessoa pode exercer a função. Confira se o contrato, o cargo e o salário permitem o remanejamento antes de adotar a escala.")}`,
};
