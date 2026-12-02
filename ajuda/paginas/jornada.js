// Conteúdo do módulo "Jornada e funcionamento" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/jornada/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const VISAO = `${fig("funcionamento", "Etapa Jornada de uma padaria que funciona de segunda a sábado, das 06:00 às 20:30.")}
${legenda([
  "<strong>A empresa funciona 24 horas.</strong>",
  "<strong>Horário da empresa:</strong> entrada, início e fim do intervalo e saída.",
  "<strong>Horário diferente por dia da semana.</strong>",
  "<strong>Jornada em 2 turnos (revezamento).</strong>",
  "<strong>Dias operacionais da empresa.</strong>",
  "Lembrete: a jornada padrão é o horário de funcionamento, não a carga contratual.",
])}`;

export const PAGINAS = {
  funcionamento: `
<p>A etapa <strong>4. Jornada</strong> descreve <strong>quando a empresa funciona</strong>. Esse horário é o limite da proposta 5×2: ninguém é escalado fora dele, salvo quem tem horário individual próprio ou atividades antes da abertura e depois do fechamento.</p>
${VISAO}

<h2>Horário da empresa não é carga contratual</h2>
<p>Os campos <strong>Entrada</strong>, <strong>Intervalo início</strong>, <strong>Intervalo fim</strong> e <strong>Saída</strong> são o horário operacional da empresa. O sistema não os compara com 40h, 42h ou 44h: a carga semanal de cada pessoa vem do cadastro dos colaboradores (veja ${ver("colaboradores/carga-sexo-admissao", "Carga contratual, sexo e admissão")}). Quem não tem horário individual trabalha dentro desse horário.</p>

<h2>Dias operacionais</h2>
<p>Marque em <strong>Dias operacionais da empresa</strong> todos os dias em que a empresa funciona (há <em>Selecionar todos</em> e <em>Remover seleção</em>). A escala decide quais desses dias cada pessoa trabalha. Em um dia não marcado ninguém é escalado; uma edição na grade nesse dia é recusada com <em>“A empresa não funciona neste dia… revise os dias de funcionamento na aba Jornada.”</em></p>

<h2>Como o limite de cada dia é calculado</h2>
<ol class="ajuda-passos">
  <li><strong>Horário da empresa do dia</strong>: o horário geral ou, com <em>Horário diferente por dia da semana</em>, o do dia.</li>
  <li><strong>Turno individual da pessoa</strong>: se ela tem horário individual em uso, o dia dela vai da menor entrada à maior saída entre o horário da empresa e o turno dela. O turno de um colega não estende o dia dos demais.</li>
  <li><strong>Atividades fora do horário</strong>: somam os minutos antes da abertura e depois do fechamento informados para a pessoa.</li>
  <li><strong>Empresa 24 horas</strong>: qualquer turno que comece no dia cabe, inclusive os que terminam na madrugada seguinte.</li>
</ol>
<p>Ao editar um dia na grade com horário fora desse limite, a alteração não é aplicada: <em>“O horário de trabalho ultrapassa o funcionamento da empresa (dia): 06:00–20:30. Ajuste entrada e saída para esse período ou revise a aba Jornada.”</em></p>

<h2>Empresa 24 horas</h2>
<p>Marque <strong>A empresa funciona 24 horas</strong> em operações contínuas, como hospital, portaria ou indústria em turnos.</p>
${fig("funcionamento-24h", "Empresa 24 horas: os horários passam a ser o turno padrão.")}
${legenda([
  "<strong>A empresa funciona 24 horas</strong> ligado.",
  "Orientações: não é preciso preencher 00:00; informe o turno de quem não usa horário individual.",
  "<strong>Turno padrão</strong>, por exemplo 07:00 às 19:00 ou 22:00 às 06:00.",
])}
<ul>
  <li>A proposta pode posicionar os turnos em qualquer hora do dia, respeitando limites de jornada, descansos e as janelas de almoço.</li>
  <li>Para equipes em vários turnos, use horários individuais, a opção de 2 turnos ou o tipo 12×36.</li>
  <li>Na cobertura, uma faixa com início igual ao fim (00:00 a 00:00) vale 24 horas.</li>
</ul>
${atencao("Sem marcar 24 horas, entrada igual à saída (00:00 a 00:00) <strong>não</strong> representa 24 horas: o dia fica sem duração, e a etapa avisa.")}`,

  "horarios-dia": `
<p>Quando a empresa tem horários diferentes conforme o dia, como o sábado até as 13:00 ou a sexta estendida, ligue <strong>Horário diferente por dia da semana</strong>.</p>
${fig("horario-por-dia", "Horário por dia: segunda a sexta das 06:00 às 20:30 e sábado das 06:00 às 13:00, sem intervalo.")}
${legenda([
  "Um quadro para cada <strong>dia operacional</strong>, com entrada, início e fim do intervalo e saída. Ao ligar a opção, todos começam com o horário geral.",
  "<strong>Sábado reduzido</strong>, sem intervalo.",
  "<strong>Horário diferente por dia da semana</strong> ligado.",
])}

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Marque primeiro os <strong>dias operacionais</strong>: só eles aparecem na lista.</li>
  <li>Ligue <strong>Horário diferente por dia da semana</strong>.</li>
  <li>Ajuste os dias diferentes. Para meio período sem pausa, deixe o intervalo em branco.</li>
</ol>

<h2>O que muda</h2>
<ul>
  <li>A distribuição respeita o horário máximo de cada dia, inclusive o sábado reduzido. A carga restante vai para os outros dias com disponibilidade; se não couber, o resumo semanal mostra o déficit.</li>
  <li>Com 2 turnos, a entrada do Turno A passa a ser a de cada dia.</li>
  <li>Um dia sem trabalho continua sendo desmarcado em <em>Dias operacionais</em>, não com horário zerado.</li>
</ul>
${VISAO}
${dica(`Se só algumas pessoas trabalham em horário diferente, use o horário individual delas, no cadastro dos colaboradores, em vez de mudar o horário da empresa (veja ${ver("colaboradores/manual", "Cadastro manual")}).`)}
<p>Não está disponível no tipo 12×36, que usa o horário do plantão.</p>`,

  turnos: `
<p>A opção <strong>Jornada em 2 turnos (revezamento)</strong> divide a equipe em <strong>Turno A</strong> e <strong>Turno B</strong>, com entradas diferentes. Na escala mensal dinâmica os grupos trocam toda semana; no padrão fixo, os grupos são mantidos (<em>Jornada em 2 turnos fixos</em>).</p>
${fig("dois-turnos", "Dois turnos: Turno A às 06:00 e Turno B às 14:00.")}
${legenda([
  "<strong>Jornada em 2 turnos</strong> ligada.",
  "<strong>Entrada do Turno B.</strong> O Turno A usa a entrada da empresa (ou a de cada dia).",
  "Regras da troca: os grupos trocam toda segunda-feira.",
  "Quem está em cada turno nas duas primeiras semanas. Os grupos se alternam pela ordem da lista de colaboradores.",
])}

<h2>Como funciona</h2>
<ul>
  <li>Os colaboradores são divididos alternadamente pela ordem do cadastro: o 1º no Turno A, o 2º no Turno B, o 3º no A e assim por diante. Para colocar alguém num turno específico, use o horário individual dessa pessoa.</li>
  <li>Os grupos trocam toda segunda-feira (escala dinâmica).</li>
  <li>Ligar, desligar ou mudar a entrada do Turno B com a escala já gerada atualiza os horários, preservando as folgas e as horas de cada dia.</li>
</ul>

<h2>Turno ininterrupto de revezamento</h2>
<p>Se os turnos alternados alcançarem os períodos <strong>diurno e noturno</strong> (22h às 5h), há turno ininterrupto de revezamento: jornada de <strong>6h diárias</strong>, salvo ACT/CCT, com média do mês no limite semanal e dois repousos (Decreto nº 13.173/2026, art. 2º). Para jornadas maiores, marque no ACT/CCT <em>Autoriza mais de 6h diárias em turnos ininterruptos de revezamento</em> (veja ${ver("instrumentos/compensacao-diaria", "ACT/CCT: compensação diária")}).</p>
<p>Na troca de turno depois do repouso, a geração atrasa a entrada quando necessário para garantir <strong>11h de descanso somadas às 24h</strong> de cada repouso.</p>
${VISAO}
${atencao("A opção de 2 turnos não está disponível no tipo 12×36. Para mais de dois turnos, use os horários individuais de cada colaborador.")}`,

  noturno: `
<p>O Reescala trata jornadas que atravessam a meia-noite e trabalho noturno, tanto no horário da empresa quanto nos horários individuais.</p>

<h2>Saída no dia seguinte</h2>
<p>Informe a saída normalmente, mesmo que seja menor que a entrada: <strong>22:00 às 06:00</strong> é entendido como um turno que começa num dia e termina no seguinte. O turno pertence ao dia em que começa.</p>
${fig("funcionamento-24h", "Empresa 24 horas: o turno padrão pode terminar no dia seguinte.")}
${legenda([
  "A empresa funciona 24 horas.",
  "Orientações: “22:00 às 06:00 — a saída pode ser no dia seguinte”.",
  "Turno padrão.",
])}
<ul>
  <li>Sem a opção <em>24 horas</em>, o funcionamento do dia vai até a saída do dia seguinte informada.</li>
  <li>Restrições individuais por período também bloqueiam o plantão iniciado na véspera que avance sobre elas.</li>
  <li>Entrada igual à saída não é 24 horas: use a opção <em>A empresa funciona 24 horas</em>.</li>
</ul>

<h2>Descansos</h2>
<ul>
  <li><strong>Interjornada:</strong> pelo menos 11h entre a saída de um dia e a entrada do seguinte. Abaixo disso, a escala mostra um erro com o descanso real.</li>
  <li><strong>Repouso semanal:</strong> o repouso não se confunde com o intervalo entre jornadas; na volta, as 11h somam-se às 24h do repouso.</li>
  <li><strong>12×36:</strong> plantão de 12h seguido de pelo menos 36h de descanso. Informe na etapa Jornada a <em>Data de referência do ciclo 12×36 (grupo A trabalha)</em>; o grupo B começa no dia seguinte.</li>
</ul>

<h2>Trabalho noturno</h2>
<p>Dias com trabalho entre <strong>22h e 5h</strong> geram a pendência <em>“Há trabalho na faixa noturna urbana de referência (22h–5h). A presença usa horas de relógio e a data de início do turno; confira hora noturna reduzida, adicional, prorrogações e apuração na virada da semana conforme a categoria.”</em> O sistema não calcula o adicional noturno nem a hora noturna reduzida.</p>
<p>Se a CCT prevê, nos plantões 12×36, o cômputo do intervalo ou um crédito fixo de 1h pelo trabalho entre 22h e 5h, marque essas condições no ACT/CCT (veja ${ver("instrumentos/compensacao-diaria", "ACT/CCT: compensação diária")}).</p>

<h2>Almoço na madrugada</h2>
<p>Para operação 24h ou turno noturno, cadastre uma janela de almoço na madrugada, por exemplo das 00:00 às 03:00. A janela pode passar da meia-noite.</p>
${fig("almoco", "Duas janelas de almoço: uma no dia e outra na madrugada.")}
${legenda(["Duração do almoço.", "Orientações.", "Janela do dia.", "<strong>Janela na madrugada</strong> (00:00 às 03:00).", "+ Adicionar janela."])}`,

  "fora-horario": `
<p>Às vezes alguém precisa chegar antes da abertura para preparar a loja, ou ficar depois do fechamento para organizar o caixa. Em <strong>Atividades antes da abertura ou depois do fechamento</strong>, você informa esse tempo <strong>por colaborador</strong>, sem mudar o horário da empresa para todos.</p>
${fig("atividades-fora", "Atendente 01 pode começar 30 min antes da abertura; Atendente 02 pode ficar 45 min depois do fechamento.")}
${legenda([
  "<strong>Há colaboradores com atividades antes da abertura ou depois do fechamento.</strong>",
  "Uma linha por colaborador, com nome e cargo.",
  "<strong>Antes da abertura (min).</strong>",
  "<strong>Depois do fechamento (min).</strong>",
])}

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Marque <strong>Há colaboradores com atividades antes da abertura ou depois do fechamento</strong>.</li>
  <li>Para cada pessoa, informe os minutos antes da abertura e depois do fechamento, de <strong>0 a 240</strong>, de 5 em 5.</li>
  <li>Deixe 0 para quem segue o horário da empresa.</li>
</ol>
<p>A lista acompanha o cadastro: quem for incluído depois aparece automaticamente.</p>

<h2>O que muda</h2>
<ul>
  <li>A proposta pode usar esse tempo <strong>só para as pessoas indicadas</strong>. No exemplo, com a loja das 06:00 às 20:30, a Atendente 01 pode entrar às 05:30 e a Atendente 02 pode sair até 21:15.</li>
  <li>A <strong>cobertura mínima</strong> continua sendo exigida só no horário de atendimento cadastrado.</li>
  <li>É a resposta da pergunta do diagnóstico <em>“Existem atividades antes da abertura ou depois do fechamento?”</em> (veja ${ver("empresas/diagnostico-empresa", "Diagnóstico da empresa")}).</li>
</ul>
${VISAO}
${dica("Preenchimentos antigos que tinham uma margem geral para a empresa foram convertidos: a mesma margem passou a valer para cada colaborador. Confira e zere quem não faz essas atividades.")}`,

  "janelas-almoco": `
<p>O bloco <strong>Almoço: duração e janelas de início</strong> define quanto tempo dura o almoço na proposta e em que horários ele pode começar.</p>
${fig("almoco", "Almoço de 1h, com janelas das 11:00 às 14:00 e das 00:00 às 03:00.")}
${legenda([
  "<strong>Duração do almoço.</strong>",
  "Como a duração é usada.",
  "<strong>Janela de início:</strong> <em>Começa a partir de</em> e <em>Começa até</em>.",
  "Segunda janela, na madrugada, para turnos noturnos.",
  "<strong>+ Adicionar janela.</strong> A primeira vem sugerida das 11:00 às 14:00.",
])}

<h2>Duração do almoço</h2>
<ul>
  <li>É o tempo de almoço para quem trabalha <strong>mais de 6h no dia</strong>, na proposta 5×2, para quem não usa horário individual.</li>
  <li>Opções: <em>Usar o intervalo do horário da empresa</em>, 30 min, 45 min, 1h, 1h15, 1h30, 1h45 e 2h.</li>
  <li><strong>30 e 45 min</strong> só valem com intervalo reduzido no ACT/CCT. Sem ele, aparece <em>“Sem intervalo reduzido informado no ACT/CCT (aba Tipo de escala), a proposta usa 1h.”</em> (veja ${ver("instrumentos/intervalo-reduzido", "ACT/CCT: intervalo intrajornada reduzido")}).</li>
  <li>Com <em>Estender a jornada (mantém o almoço)</em>, o almoço fica com essa duração; com <em>Reduzir o almoço</em>, pode diminuir até o mínimo legal para completar a carga.</li>
  <li>Sem preencher, vale o intervalo do horário da empresa ou, se não houver, o mínimo legal de 1h. Acima de 2h, só com acordo escrito ou ACT/CCT (art. 71 da CLT).</li>
</ul>

<h2>Janelas de início</h2>
<ul>
  <li>A proposta e a busca de ajustes só posicionam o almoço (intervalo de 1h ou mais) <strong>começando dentro</strong> de uma das janelas.</li>
  <li>Sempre com pelo menos <strong>1h</strong> e no máximo <strong>6h</strong> de trabalho antes e depois do almoço.</li>
  <li>Cadastre mais de uma janela para operação 24h ou turno noturno. Uma janela que termina depois da meia-noite mostra <em>passa da meia-noite</em>.</li>
  <li>Sem nenhuma janela, aparece <em>“Preencha ao menos uma janela. Enquanto não houver janela, a proposta usa a regra automática: almoço entre 3h e 6h após a entrada.”</em></li>
</ul>
${dica(`Janelas mais largas dão mais liberdade para a proposta distribuir os almoços e manter a cobertura nos horários de pico. Para escalonar os almoços de uma mesma função, veja ${ver("cobertura/minimos", "Mínimo por função, horário e dia")}.`)}
${VISAO}`,
};
