// Conteúdo do módulo "Período e modelo de escala" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/periodo/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const FASES = `<table class="ajuda-tabela">
  <thead><tr><th>Período</th><th>Limite semanal</th><th>Repousos por semana</th></tr></thead>
  <tbody>
    <tr><td>Até 15/12/2026</td><td>até 44h (antes da 1ª fase)</td><td>1</td></tr>
    <tr><td>De 16/12/2026 a 15/12/2027</td><td>42h (1ª fase)</td><td>2</td></tr>
    <tr><td>A partir de 16/12/2027</td><td>40h (2ª fase)</td><td>2</td></tr>
  </tbody>
</table>`;

export const PAGINAS = {
  "dinamica-fixa": `
<p>A primeira decisão do preenchimento é <strong>como organizar a escala</strong>. Ela fica no alto da etapa <strong>1. Configuração</strong>, no campo <em>Como deseja organizar a escala?</em>, e muda o que as demais etapas pedem.</p>

<h2>As duas opções</h2>
<table class="ajuda-tabela">
  <thead><tr><th></th><th>Mensal dinâmica — calendário e feriados</th><th>Mensal fixa — mesmos horários e folgas toda semana</th></tr></thead>
  <tbody>
    <tr><td><strong>O que representa</strong></td><td>Um mês real: cada data, com seus feriados e exceções individuais.</td><td>Um padrão de segunda a domingo que se repete em qualquer mês.</td></tr>
    <tr><td><strong>Período</strong></td><td>Mês, ano e, se quiser, o dia de início.</td><td>Uma data de referência, só para a conferência jurídica.</td></tr>
    <tr><td><strong>Feriados</strong></td><td>Etapa <em>Feriados</em> disponível.</td><td>Não se aplicam; a etapa some (7 etapas em vez de 8).</td></tr>
    <tr><td><strong>Férias, afastamentos e admissão</strong></td><td>Aplicados nas datas informadas.</td><td>Férias e afastamentos que alcançam a semana de referência deixam a pessoa ausente nesses dias em todo o padrão; os demais períodos e a admissão não alteram o padrão (há aviso). As restrições semanais (dias e horários permitidos) são respeitadas.</td></tr>
    <tr><td><strong>Fase legal e ACT/CCT</strong></td><td>Conferidos em cada data da escala.</td><td>Conferidos na data de referência.</td></tr>
    <tr><td><strong>Edição na grade</strong></td><td>Cada célula é um dia.</td><td>A alteração vale para o mesmo dia da semana em todo o padrão.</td></tr>
    <tr><td><strong>Proposta 5×2</strong></td><td>Para um mês escolhido, com todas as opções de folga.</td><td>Também fixa: uma semana recorrente, sem feriados.</td></tr>
  </tbody>
</table>

<h2>Escala mensal dinâmica</h2>
${fig("configuracao-dinamica", "Etapa Configuração no modelo mensal dinâmico.")}
${legenda([
  "<strong>Como deseja organizar a escala?</strong> Aqui está escolhida a opção <em>Mensal dinâmica — calendário e feriados</em>.",
  "Explicação do modelo escolhido.",
  "<strong>Mês</strong> da escala atual.",
  "<strong>Ano.</strong>",
  "<strong>Dia de início (opcional).</strong>",
])}
<p>É o modelo indicado na maioria dos casos: a escala acompanha o calendário, inclusive os feriados nacionais e locais, as férias e os afastamentos, a data de admissão e as folgas que mudam de uma semana para outra. Detalhes em ${ver("periodo/mes-ano", "Escolher o mês e o ano")}.</p>

<h2>Escala mensal fixa (padrão fixo)</h2>
${fig("configuracao-fixa", "Etapa Configuração no modelo mensal fixo.")}
${legenda([
  "A barra passa a ter <strong>7 etapas</strong>: a etapa Feriados não aparece.",
  "<em>Mensal fixa — mesmos horários e folgas toda semana</em>.",
  "Explicação: um padrão de segunda a domingo que se repete em qualquer mês.",
  "<strong>Data de referência para conferir legislação e ACT/CCT</strong>, no lugar de mês, ano e dia de início.",
  "Orientações do padrão: quadro recorrente, sem datas ou feriados; férias e afastamentos só entram se alcançarem a semana de referência.",
])}
<p>Use o padrão fixo quando a empresa trabalha com a <strong>mesma semana sempre</strong>, como uma loja em que cada pessoa folga no mesmo dia da semana e cumpre o mesmo horário. Ele gera um quadro de horário simples, válido para qualquer mês. Como funciona a data de referência: ${ver("periodo/data-referencia", "Data de referência (padrão fixo)")}.</p>

<h3>O que muda nas outras etapas</h3>
<ul>
  <li><strong>Feriados:</strong> a etapa não aparece, e a cobertura não oferece a opção de feriados.</li>
  <li><strong>Jornada:</strong> a opção de dois turnos passa a se chamar <em>Jornada em 2 turnos fixos</em>: o Turno A e o Turno B mantêm os mesmos grupos toda semana, em vez de trocar semanalmente.</li>
  <li><strong>Grade:</strong> ao clicar em um card para editar, a alteração vale para o mesmo dia da semana em todas as semanas.</li>
  <li><strong>Proposta 5×2:</strong> não há campo de mês. A <em>Referência da mudança</em> tem a opção <em>Automática — na data de referência</em> e começa em <em>Simular fase de 40h</em>. O revezamento quinzenal do sábado e a folga consecutiva periódica não estão disponíveis, porque mudam de uma semana ou de um mês para outro.</li>
  <li><strong>Tutorial guiado:</strong> tem 11 etapas, sem a de feriados.</li>
</ul>
${fig("proposta-fixa", "Conversão no padrão fixo: sem mês da proposta.")}
${legenda([
  "Orientação da etapa: a comparação e a cobertura representam uma semana recorrente, sem feriados.",
  "<strong>Referência da mudança</strong>, sem o campo de mês ao lado.",
])}

<h3>Quando o padrão fixo não serve</h3>
<p>O sistema avisa e pede a escala mensal dinâmica nestes casos:</p>
<ul>
  <li><strong>Escala 12×36</strong> ou colaborador importado com ciclo 12×36: <em>“O ciclo 12×36 não se repete nos mesmos dias da semana. Utilize a escala mensal dinâmica para esses colaboradores.”</em></li>
  <li><strong>ACT/CCT com compensação de repousos ou apuração de horas por período</strong>: <em>“Compensação de repousos ou apuração de horas por período exige datas reais. Utilize a escala mensal dinâmica ou revise as condições do ACT/CCT para um padrão semanal.”</em></li>
  <li>Folgas em <strong>revezamento quinzenal</strong> ou folga consecutiva a cada 2 ou 3 meses.</li>
  <li>Quando é preciso considerar <strong>feriados, férias ou afastamentos</strong> de um mês específico.</li>
</ul>

<h2>Trocar de modelo</h2>
<p>Pode trocar a qualquer momento. Colaboradores, horários, folgas e cobertura continuam cadastrados; o que se perde é a escala já gerada, que precisa ser gerada de novo. A tela avisa: <em>“Configuração alterada. Gere a escala para atualizar os resultados.”</em> Se já houver uma proposta 5×2, ela é marcada como desatualizada.</p>
${dica(`Quer comparar os dois modelos? Use <em>Salvar uma cópia</em> no painel de salvamento antes de trocar e mantenha um preenchimento para cada modelo (veja ${ver("empresas/preenchimentos", "Preenchimentos e versões")}).`)}`,

  "mes-ano": `
<p>Na escala <strong>mensal dinâmica</strong> há dois períodos diferentes: o <strong>mês da escala atual</strong> (como a empresa trabalha hoje, em 6×1), escolhido na etapa Configuração, e o <strong>mês da proposta 5×2</strong>, escolhido na etapa Conversão e comparação.</p>

<h2>O mês da escala atual</h2>
${fig("configuracao-dinamica", "Mês, ano e dia de início na etapa Configuração.")}
${legenda([
  "Modelo <em>Mensal dinâmica</em>.",
  "Explicação do modelo.",
  "<strong>Mês.</strong>",
  "<strong>Ano:</strong> a lista vai de dois anos antes a cinco anos depois do ano corrente.",
  "<strong>Dia de início (opcional):</strong> <em>Dia 1 (mês completo)</em> ou qualquer dia do mês.",
])}
<p>Escolha um mês típico da operação, em que a escala 6×1 represente bem o dia a dia. Ao trocar o mês ou o ano:</p>
<ul>
  <li>a etapa <strong>Feriados</strong> passa a mostrar os feriados nacionais do novo mês. As escolhas feitas em cada mês (feriados locais e feriados trabalhados) ficam guardadas, e voltam se você retornar a esse mês;</li>
  <li>a escala já gerada é descartada e precisa ser gerada de novo;</li>
  <li>a fase legal da prévia passa a ser a das novas datas.</li>
</ul>

<h3>Semanas completas</h3>
<p>A escala é montada em <strong>semanas de segunda a domingo</strong>. A primeira semana começa na segunda-feira da semana do primeiro dia do período, e a última termina no domingo da semana do último dia do mês. Os dias do mês anterior ou seguinte aparecem para completar as semanas, com fundo mais claro e a sigla do mês abaixo do número, e não entram nos totais do mês.</p>

<h3>Dia de início</h3>
<p>Use o <strong>dia de início</strong> quando a escala começa no meio do mês, por exemplo uma equipe nova ou uma mudança de horário a partir do dia 16. Os dias anteriores aparecem na grade só para completar a semana e ficam fora do <em>Resumo geral do mês</em>.</p>
${fig("dia-inicio", "Escala atual de outubro com início no dia 16.")}
${legenda([
  "Dias 12 a 15: anteriores ao início. Aparecem com a sigla <em>OUT</em> e fundo claro e não contam nos totais.",
  "Dia 16: primeiro dia da escala.",
])}

<h3>Mês que atravessa uma mudança de fase</h3>
<p>A EC 141 muda os limites no dia 16 de dezembro. Em dezembro de 2026, por exemplo, os dias 1 a 15 seguem o limite de 44h e os dias a partir de 16 já seguem a fase de 42h. Na etapa Tipo de escala, o aviso da referência legal informa: <em>“Este mês atravessa uma mudança de fase; as semanas de transição serão sinalizadas.”</em></p>
${FASES}

<h2>O mês da proposta 5×2</h2>
<p>A proposta tem um período próprio, independente do mês da escala atual. Ele fica na etapa <strong>Conversão e comparação</strong>:</p>
${fig("proposta-mes", "Mês e referência da proposta 5×2.")}
${legenda([
  "<strong>Mês da proposta 5×2</strong> (de janeiro de 2026 a dezembro de 2100). Na primeira vez, vem preenchido com o mês da escala atual ou, se ele for anterior, com dezembro de 2026, mês do início da 1ª fase.",
  "<strong>Referência da mudança:</strong> <em>Automática — vigência nas datas</em> aplica a fase em vigor em cada data do mês escolhido; <em>Simular fase de 42h</em> e <em>Simular fase de 40h</em> aplicam uma fase a todo o mês, para estudo.",
  "Orientação sobre a fase de 42h, atualizada conforme o mês escolhido.",
])}
<p>Assim, é possível descrever a escala de outubro (como a empresa funciona hoje) e gerar a proposta para janeiro, já na fase de 42h. A escala atual é preservada; a proposta é calculada à parte e comparada com ela.</p>
${dica(`Para ver a proposta de vários meses, gere uma vez para cada mês. Com a folga consecutiva periódica ativa, a análise mostra o ciclo e permite gerar o mês seguinte com um clique. Mais em ${ver("proposta/gerar", "Gerar a proposta e comparar")}.`)}
${atencao("A opção <em>Simular</em> não equivale à adequação nas datas da escala: serve para antecipar como ficaria a operação em uma fase. Para a escala que será aplicada, prefira a referência automática.")}`,

  "data-referencia": `
<p>No modelo <strong>mensal fixa</strong>, a escala não tem datas: é uma semana que se repete. Mesmo assim, o sistema precisa de uma data para saber <strong>qual regra legal vale</strong> e se o <strong>ACT/CCT está vigente</strong>. Essa é a <strong>data de referência</strong>.</p>

<h2>Onde informar</h2>
<p>Na etapa <strong>1. Configuração</strong>, depois de escolher <em>Mensal fixa — mesmos horários e folgas toda semana</em>, preencha <strong>Data de referência para conferir legislação e ACT/CCT</strong>.</p>
${fig("configuracao-fixa", "Data de referência no padrão fixo.")}
${legenda([
  "Barra com 7 etapas (sem Feriados).",
  "Modelo <em>Mensal fixa</em>.",
  "Explicação do modelo.",
  "<strong>Data de referência</strong> (entre 2026 e 2100). Um preenchimento novo começa com a data de hoje.",
  "Orientações: a referência serve à conferência jurídica; revise o padrão quando mudar a fase legal ou vencer o ACT/CCT.",
])}
<p>Escolha a data a partir da qual o padrão vai valer na prática, por exemplo o dia em que a nova escala começa na empresa.</p>

<h2>O que a data define</h2>
<h3>1. A fase legal</h3>
<p>O limite semanal e o número de repousos são os da fase em vigor na data de referência:</p>
${FASES}
<p>O aviso no fim da etapa <strong>Tipo de escala</strong> confirma a referência usada:</p>
${fig("referencia-alerta", "Aviso da referência legal no padrão fixo, com referência em 16/12/2026.")}
<p>Com a referência em 16/12/2026, por exemplo, o padrão é conferido na 1ª fase: 42h por semana e 2 repousos remunerados. A escala 6×1 deixa de ser o modelo geral nessa fase; uma compensação excepcional depende de acordo ou convenção coletiva.</p>

<h3>2. A vigência do ACT/CCT</h3>
<p>As condições do acordo ou convenção coletiva (compensação diária, domingo igual para homens e mulheres, intervalo reduzido e outras) só são aplicadas se a data de referência estiver dentro da vigência cadastrada. Caso contrário, a análise avisa que, na referência jurídica do padrão, o ACT/CCT informado não está vigente, e mostra a vigência cadastrada.</p>

<h3>3. A semana usada nas contas</h3>
<p>Para calcular descansos, viradas de dia e cobertura, o sistema usa a <strong>primeira semana completa, de segunda a domingo, do mês da data de referência</strong>. Se a referência for 16/12/2026, por exemplo, as contas usam a semana de segunda 07/12/2026 a domingo 13/12/2026, porque dezembro começa numa terça-feira. As datas que aparecem na análise são dessa semana e valem para o mesmo dia da semana em todas as semanas (07/12 = todas as segundas). A fase, porém, continua sendo a da data de referência.</p>
${dica("Esse calendário interno serve só para conferir a repetição do padrão. Ele não aplica o padrão a datas reais e não altera o cadastro dos colaboradores.")}

<h2>Data de referência e proposta 5×2</h2>
<p>Na etapa Conversão e comparação do padrão fixo, a <strong>Referência da mudança</strong> oferece <em>Automática — na data de referência</em> (a fase da data informada), além de <em>Simular fase de 42h</em> e <em>Simular fase de 40h</em>. A orientação abaixo dos campos repete a referência do padrão, por exemplo <em>“Referência deste padrão: 16/12/2026.”</em></p>
${fig("proposta-fixa", "Proposta 5×2 no padrão fixo.")}
${legenda(["Orientação da proposta fixa.", "<strong>Referência da mudança.</strong>"])}

<h2>Quando revisar a data</h2>
<ul class="ajuda-checklist">
  <li>Quando a fase legal mudar (16/12/2026 e 16/12/2027): atualize a data e gere a proposta de novo.</li>
  <li>Quando o ACT/CCT vencer ou for renovado: atualize a vigência na etapa Tipo de escala e confira a data de referência.</li>
  <li>Antes de entregar o quadro: confira se a data corresponde ao início real da escala na empresa.</li>
</ul>
${atencao("O padrão fixo não considera feriados. Férias e afastamentos que alcançam a semana de referência deixam a pessoa ausente nesses dias da semana em todo o padrão (e fora da cobertura); períodos fora dessa semana não alteram o padrão, mas aparecem como aviso nos pontos de atenção. Para aplicar o quadro em datas reais, use a escala mensal dinâmica para o mês desejado.")}`,
};
