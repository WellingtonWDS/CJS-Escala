// Conteúdo do módulo "Tipo de escala, ACT/CCT e feriados" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/instrumentos/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

// Requisitos comuns a todas as condições do ACT/CCT.
const VALIDADE = `<p>Uma condição do ACT/CCT só é aplicada numa data quando <strong>todos</strong> estes pontos estão preenchidos:</p>
<ul class="ajuda-checklist">
  <li><strong>Base para compensação de jornada:</strong> <em>ACT/CCT</em>.</li>
  <li><strong>Identificação do ACT/CCT</strong> preenchida.</li>
  <li><strong>Início</strong> e <strong>fim da vigência</strong> preenchidos, com a data da escala dentro desse período.</li>
  <li><strong>Cláusulas compatíveis com a EC 141</strong> marcada, para datas a partir de 16/12/2026.</li>
  <li>A <strong>cláusula</strong> específica marcada (compensação diária, domingo, intervalo etc.).</li>
</ul>
<p>Na escala mensal dinâmica, isso é conferido em cada data; no padrão fixo, na data de referência. Um acordo que começa no futuro não autoriza a jornada de hoje.</p>`;

const CAMPOS_ACT = `${fig("act-compensacao-diaria", "Identificação, vigência e compensação diária de uma CCT fictícia.")}
${legenda([
  "<strong>Identificação do ACT/CCT</strong>, por exemplo o nome e o período da convenção.",
  "<strong>Início da vigência.</strong>",
  "<strong>Fim da vigência.</strong>",
  "<strong>Cláusulas compatíveis com a EC 141.</strong>",
  "<strong>Autoriza compensação diária.</strong>",
  "<strong>Limite diário autorizado (h)</strong>, em horas decimais: 8,4 corresponde a 8h24; 9,5 a 9h30.",
])}`;

export const PAGINAS = {
  tipos: `
<p>A etapa <strong>2. Tipo de escala</strong> descreve o regime em que a empresa trabalha hoje e as regras negociadas que mudam os limites legais.</p>
${fig("tipo-de-escala", "Etapa Tipo de escala.")}
${legenda([
  "<strong>Tipo de escala:</strong> 6×1, 5×2, 12×36 ou Personalizada.",
  "Explicação do tipo escolhido.",
  "<strong>Referência legal usada na validação</strong> da prévia.",
  "<strong>Base para compensação de jornada (se aplicável):</strong> nenhuma, ACT/CCT, acordo individual ou banco de horas.",
  "<strong>Condições do ACT/CCT — quando preencher:</strong> o guia e os campos do instrumento coletivo.",
  "Aviso da referência legal: a fase em vigor e o que ela exige.",
])}

<h2>Qual tipo escolher</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Tipo</th><th>Quando usar</th><th>Converte para 5×2?</th></tr></thead>
  <tbody>
    <tr><td><strong>6×1</strong></td><td>Seis dias de trabalho e uma folga por semana. É o ponto de partida da conversão.</td><td>Sim</td></tr>
    <tr><td><strong>5×2</strong></td><td>Cinco dias de trabalho e dois de repouso. Se a empresa funciona seis dias, configure os seis dias e deixe a escala distribuir uma folga entre eles.</td><td>Já é 5×2: use para gerar escala avulsa</td></tr>
    <tr><td><strong>12×36</strong></td><td>Doze horas de trabalho por 36 de descanso. Regime especial (art. 59-A da CLT): exige ACT/CCT e a data de referência do ciclo, na etapa Jornada.</td><td>Não</td></tr>
    <tr><td><strong>Personalizada</strong></td><td>Escalas cíclicas ou com outros dias. Não é uma categoria legal: o sistema confere os limites gerais e sinaliza o que depende de instrumento coletivo, compensação ou regime especial.</td><td>Não</td></tr>
  </tbody>
</table>
<p>Para converter, mantenha <strong>6×1</strong>. Se a empresa tiver tipo diferente, a conversão avisa: <em>“Preencha a escala atual no modelo 6×1 antes de converter.”</em></p>

<h3>Equipe mista</h3>
<p>Quem tem <strong>horário individual em uso</strong> em outro modelo (outro número de dias na semana ou ciclo, como 12×36) é mantido na proposta com os mesmos dias, horários e ciclo, sem mudança automática; o restante da equipe é convertido. O resultado mostra o aviso <em>Fora do 6×1 — regime atual mantido</em>, agrupado por situação, e a validação legal continua conferindo esses regimes. Se ninguém estiver em 6×1, aparece: <em>“Nenhum colaborador está em 6×1 para converter…”</em>; desmarque <em>Usar este horário individual na geração e cobertura</em> de quem deve ser convertido (veja ${ver("colaboradores/manual", "Cadastro manual")}).</p>

<h2>Referência legal usada na validação</h2>
<p>Define qual fase da EC 141 vale para conferir a <strong>escala atual e a prévia avulsa</strong>:</p>
<ul>
  <li><strong>Automático — vigência nas datas da escala</strong> (recomendado): cada data segue a fase em vigor.</li>
  <li><strong>Simular</strong> uma fase (até 44h, 42h ou 40h): aplica a fase escolhida a todo o período. O aviso começa com <em>“SIMULAÇÃO: fase escolhida manualmente; não equivale à adequação nas datas da escala.”</em></li>
</ul>
<p>A fase da <strong>proposta 5×2</strong> é escolhida à parte, em <em>Referência da mudança</em>, na etapa Conversão e comparação (veja ${ver("periodo/mes-ano", "Escolher o mês e o ano")}).</p>

<h2>Base para compensação de jornada</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>Quando usar</th></tr></thead>
  <tbody>
    <tr><td><strong>Nenhuma compensação informada</strong></td><td>Não há ACT/CCT nem acordo. É o caso da 5×2 de 40h com até 8h por dia e da 5×2 de 42h com até 8h24 por dia entre 16/12/2026 e 15/12/2027.</td></tr>
    <tr><td><strong>ACT/CCT</strong></td><td>Há acordo ou convenção coletiva vigente. Preencha as condições (veja ${ver("instrumentos/compensacao-diaria", "ACT/CCT: compensação diária")}).</td></tr>
    <tr><td><strong>Acordo individual de compensação — hipótese em debate</strong></td><td>Acordo escrito com cada colaborador (veja ${ver("instrumentos/acordo-individual", "Acordo individual de compensação")}).</td></tr>
    <tr><td><strong>Banco de horas — hipótese a validar</strong></td><td>Registra a existência de banco de horas. Gera a pendência: <em>“Banco de horas não dispensa os limites gerais nem comprova compensação…”</em></td></tr>
  </tbody>
</table>
${fig("act-quando-preencher", "Guia “Condições do ACT/CCT — quando preencher”.")}
${legenda([
  "<strong>Facultativo:</strong> situações em que basta <em>Nenhuma compensação informada</em>.",
  "<strong>Necessário:</strong> situações que exigem ACT/CCT (ou acordo) e mudam a proposta.",
])}
${atencao("Escolher ACT/CCT ou banco de horas não autoriza excesso semanal. Os dados do instrumento são declarados por você: confira sempre o documento antes de usar a escala.")}`,

  "compensacao-diaria": `
<p>A <strong>compensação diária</strong> permite trabalhar mais horas em alguns dias para trabalhar menos em outros, até um limite diário previsto no ACT/CCT. É o que viabiliza, por exemplo, o sábado reduzido com os demais dias um pouco mais longos.</p>

<h2>Quando é necessária</h2>
<ul>
  <li><strong>Mais de 8h24 por dia</strong> na fase de 42h, ou <strong>mais de 8h por dia</strong> na fase de 40h.</li>
  <li><strong>42h antes de 16/12/2026</strong> com 8h24 por dia (ou acordo de compensação no mês, art. 59, § 6º, da CLT).</li>
</ul>
<p>Não é necessária na 5×2 de 40h com até 8h por dia, nem na 5×2 de 42h com até 8h24 por dia entre 16/12/2026 e 15/12/2027. Nesse período, a distribuição em até 8h24 dispensa ACT/CCT conforme a liminar informada nas ADIs 8041/8042, sujeita a referendo; essa hipótese pressupõe que não haja ACT/CCT celebrado até 15/12/2026.</p>
${fig("act-quando-preencher", "O guia indica quando a compensação diária é necessária.")}
${legenda(["Facultativo.", "Necessário."])}

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Em <strong>Base para compensação de jornada</strong>, escolha <strong>ACT/CCT</strong>.</li>
  <li>Abra <strong>Condições do ACT/CCT — quando preencher</strong>.</li>
  <li>Preencha a identificação e a vigência e marque <strong>Cláusulas compatíveis com a EC 141</strong>.</li>
  <li>Marque <strong>Autoriza compensação diária</strong> e informe o <strong>Limite diário autorizado</strong> previsto na cláusula.</li>
</ol>
${CAMPOS_ACT}
${VALIDADE}

<h2>O que muda na proposta</h2>
<p>Com a compensação válida, a proposta e a busca de ajustes podem estender os dias até o limite informado, sempre dentro do horário de funcionamento e da margem definida na etapa Jornada. Exemplo: parte da equipe trabalha no sábado reduzido e folga num dia útil; os demais dias sobem para fechar as 42h.</p>

<h2>Outras cláusulas do mesmo quadro</h2>
<ul>
  <li><strong>Compensação mensal dos repousos (§ 2º):</strong> repousos compensados dentro do mês.</li>
  <li><strong>Apurar compensação de horas prevista no ACT/CCT</strong>, com <em>Início</em> e <em>Fim da apuração</em> e o <em>Teto semanal autorizado na cláusula</em>.</li>
  <li><strong>Instrumento para o regime 12×36</strong> e o <em>Cômputo especial dos plantões 12×36</em> (intervalo computado e crédito noturno), quando a cláusula prevê.</li>
  <li><strong>Autoriza mais de 6h diárias em turnos ininterruptos de revezamento.</strong></li>
</ul>
${dica("Informe só as cláusulas que existem no documento. Para testar um cenário futuro, use uma simulação com as datas do cenário e salve em outro preenchimento (<em>Salvar uma cópia</em>): o cadastro do ACT/CCT é o mesmo para a prévia e para a proposta.")}`,

  "domingo-igual": `
<p>Algumas convenções coletivas trazem uma regra única para o <strong>repouso no domingo</strong>, igual para homens e mulheres, por exemplo um domingo por mês. O Reescala aplica essa regra no lugar das regras gerais, respeitando o limite do comércio.</p>

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Escolha <strong>ACT/CCT</strong> na base para compensação e preencha identificação, vigência e compatibilidade com a EC 141.</li>
  <li>Marque <strong>Repouso no domingo com a mesma regra para homens e mulheres</strong>.</li>
  <li>Em <strong>Domingo de repouso ao menos a cada (semanas)</strong>, informe de 2 a 5. Por exemplo, 4 = um domingo por mês.</li>
</ol>
${fig("act-domingo-intervalo", "Cláusulas de domingo e de intervalo reduzido.")}
${legenda([
  "<strong>Repouso no domingo com a mesma regra para homens e mulheres.</strong>",
  "<strong>Domingo de repouso ao menos a cada (semanas)</strong>, de 2 a 5.",
  "Intervalo intrajornada reduzido (veja o assunto seguinte).",
  "Intervalo mínimo previsto na convenção.",
])}
${CAMPOS_ACT}

<h2>Como a regra é aplicada</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Sem a cláusula</th><th>Com a cláusula vigente</th></tr></thead>
  <tbody>
    <tr><td>Empregadas: domingo de repouso a cada 2 semanas (art. 386 da CLT).</td><td>A mesma regra para todos, no intervalo da convenção.</td></tr>
    <tr><td>Demais: domingo de repouso preferencialmente a cada 4 semanas.</td><td>Substituída pelo intervalo da convenção.</td></tr>
    <tr><td>Comércio: a cada 3 semanas (Lei 10.101/2000).</td><td><strong>Continua valendo</strong>: a lei prevalece.</td></tr>
  </tbody>
</table>
<p>Com a cláusula em vigor, o sistema reparte os domingos de repouso dentro de cada função para manter a presença equilibrada (veja ${ver("folgas/equilibrio-domingos", "Equilíbrio dos domingos por função")}).</p>
${VALIDADE}`,

  "intervalo-reduzido": `
<p>A regra geral do art. 71 da CLT exige <strong>no mínimo 1 hora</strong> de intervalo para quem trabalha mais de 6 horas por dia. O ACT/CCT pode reduzir esse intervalo até <strong>30 minutos</strong> (art. 611-A, III, da CLT).</p>

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Escolha <strong>ACT/CCT</strong> e preencha identificação, vigência e compatibilidade com a EC 141.</li>
  <li>Marque <strong>Intervalo intrajornada reduzido (art. 611-A, III, da CLT)</strong>.</li>
  <li>Informe o <strong>Intervalo mínimo previsto na convenção (min)</strong>, de 30 a 59.</li>
</ol>
${fig("act-domingo-intervalo", "Cláusula de intervalo reduzido com mínimo de 30 minutos.")}
${legenda([
  "Repouso no domingo com a mesma regra para homens e mulheres.",
  "Domingo de repouso ao menos a cada (semanas).",
  "<strong>Intervalo intrajornada reduzido.</strong>",
  "<strong>Intervalo mínimo previsto na convenção (min).</strong>",
])}
${CAMPOS_ACT}

<h2>Como é validado</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Situação, em jornada acima de 6h</th><th>Resultado</th></tr></thead>
  <tbody>
    <tr><td>Intervalo de 1h ou mais.</td><td>Sem aviso.</td></tr>
    <tr><td>Intervalo menor que 1h, mas igual ou maior que o mínimo da convenção.</td><td>Pendência <em>“intervalo de … pela redução prevista no ACT/CCT (art. 611-A, III, da CLT; mínimo de 30 min). Confira a cláusula.”</em></td></tr>
    <tr><td>Intervalo abaixo do mínimo da convenção.</td><td>Erro: <em>“… abaixo do mínimo de N min previsto no ACT/CCT informado.”</em></td></tr>
    <tr><td>Intervalo menor que 1h sem a cláusula vigente.</td><td>Erro pela regra geral do art. 71 da CLT.</td></tr>
  </tbody>
</table>
<p>Para jornadas acima de 4h e até 6h, a regra continua sendo de 15 minutos de pausa.</p>

<h2>O que muda na proposta</h2>
<p>Com a cláusula vigente, a opção <em>Reduzir o almoço (mantém entrada e saída)</em> e a busca de ajustes podem diminuir o intervalo até o mínimo informado. Veja ${ver("proposta/carga-diaria", "Completar a carga diária")}.</p>
${VALIDADE}`,

  "acordo-individual": `
<p>O <strong>acordo individual de compensação</strong> é um acordo escrito com cada colaborador (art. 59, §§ 5º e 6º, da CLT). Parte dos especialistas defende que ele valerá para a EC 141, mas isso ainda não foi confirmado na lei, na regulamentação ou nos tribunais. Por isso o Reescala o trata como <strong>hipótese em debate</strong>.</p>

<h2>Como preencher</h2>
<ol class="ajuda-passos">
  <li>Em <strong>Base para compensação de jornada</strong>, escolha <strong>Acordo individual de compensação — hipótese em debate</strong>.</li>
  <li>Marque <strong>Permite compensação de jornada entre os dias da semana</strong>.</li>
  <li>Informe o <strong>Limite de horas por dia</strong>, de 8 a 10 horas (em quartos de hora: 9,5 = 9h30).</li>
</ol>
${fig("acordo-individual", "Acordo individual com compensação até 9h30 por dia.")}
${legenda([
  "<strong>Base para compensação de jornada:</strong> acordo individual.",
  "Explicação da hipótese.",
  "<strong>Permite compensação de jornada entre os dias da semana.</strong>",
  "<strong>Limite de horas por dia (8 a 10h).</strong>",
])}

<h2>O que muda</h2>
<ul>
  <li>Com a compensação permitida, a proposta e a busca de ajustes podem compensar horas entre os dias da semana, por exemplo trabalhar no sábado reduzido e estender os outros dias, até o limite informado.</li>
  <li>O limite nunca fica menor do que valeria sem o acordo (por exemplo, 8h24 na fase de 42h).</li>
  <li>Sem a permissão marcada, o limite diário continua o mesmo de quem não tem acordo.</li>
</ul>

<h2>Riscos e o que fazer</h2>
<p>Os pontos de atenção mostram a pendência: <em>“Compensação por acordo individual, até 9,5h por dia: hipótese defendida por parte dos especialistas para a EC 141… Formalize o acordo por escrito com cada colaborador e acompanhe a regulamentação; se não for admitido, as horas acima do limite sem ACT/CCT serão extras.”</em></p>
<ul class="ajuda-checklist">
  <li>Formalize o acordo por escrito com cada colaborador; os termos aditivos ajudam nisso (veja ${ver("documentos/termos-aditivos", "Termos aditivos")}).</li>
  <li>Acompanhe a regulamentação e as decisões sobre o tema.</li>
  <li>Compare com uma proposta sem acordo, em um preenchimento separado, para saber o impacto se a hipótese não for admitida.</li>
</ul>
${fig("tipo-de-escala", "A base para compensação fica na etapa Tipo de escala.")}
${legenda(["Tipo de escala.", "Explicação do tipo.", "Referência legal.", "<strong>Base para compensação de jornada.</strong>", "Condições do ACT/CCT.", "Aviso da referência legal."])}
${atencao("O acordo individual não substitui o ACT/CCT nos casos em que a lei exige instrumento coletivo, como 12×36, compensação de repousos e de horas entre semanas.")}`,

  feriados: `
<p>A etapa <strong>3. Feriados</strong> lista os feriados do mês da escala atual. Os nacionais são carregados automaticamente; os municipais e estaduais você acrescenta. A etapa só existe na escala mensal dinâmica.</p>
${fig("feriados", "Feriados de outubro de 2026, com um feriado local de exemplo.")}
${legenda([
  "<strong>Feriado não trabalhado na distribuição de folgas:</strong> a política para os feriados em que a empresa não funciona.",
  "<strong>Feriado nacional</strong> carregado automaticamente, com o dia da semana e o tipo.",
  "<strong>Trabalhar neste feriado:</strong> marque se a empresa funciona nessa data. Com vários feriados, use <em>Selecionar todos</em> e <em>Remover seleção</em>.",
  "<strong>✕ Remover</strong> o feriado deste mês.",
  "Orientações sobre o mês e a política escolhida.",
  "<strong>Dia</strong> e <strong>nome</strong> do novo feriado.",
  "<strong>+ Adicionar.</strong>",
])}

<h2>Feriados nacionais</h2>
<p>São carregados automaticamente: Confraternização Universal, Paixão de Cristo, Tiradentes, Dia do Trabalho, Independência do Brasil, Nossa Senhora Aparecida, Finados, Proclamação da República, Dia Nacional de Zumbi e da Consciência Negra e Natal. <strong>Carnaval e Corpus Christi não são adicionados</strong>: se a empresa os considera, acrescente-os como feriado local.</p>

<h2>Acrescentar um feriado municipal ou estadual</h2>
<ol class="ajuda-passos">
  <li>Informe o <strong>dia</strong> (do mês e ano escolhidos na etapa Configuração) e o <strong>nome</strong>.</li>
  <li>Clique em <strong>+ Adicionar</strong>. O feriado entra como <em>Local/municipal</em>.</li>
</ol>
<p>Se o dia for inválido ou o nome estiver vazio, aparece <em>“Informe um dia válido (1 a 31) e um nome.”</em>; se já houver feriado no dia, <em>“Já existe um feriado cadastrado neste dia.”</em> Os feriados e as marcações ficam guardados por mês: ao trocar o mês e voltar, continuam lá.</p>

<h2>Feriado trabalhado</h2>
<p>Marque <strong>Trabalhar neste feriado</strong> quando a empresa funciona na data. Quem trabalhar aparece na grade com o código <strong>FE</strong>; o colaborador ainda pode estar de folga nesse dia. Sem a marcação, ninguém é escalado.</p>

<h2>Política do feriado não trabalhado</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>O que acontece na semana do feriado</th></tr></thead>
  <tbody>
    <tr><td><strong>Contar entre as folgas — conferir fundamento aplicável</strong></td><td>O feriado ocupa uma das folgas da semana. Se a semana mantém a quantidade normal de dias de trabalho, ele é repouso, e a carga semanal é distribuída nos dias trabalhados.</td></tr>
    <tr><td><strong>Manter folgas e acrescentar o feriado</strong></td><td>As folgas normais são mantidas e o feriado é um dia a mais sem trabalho. As horas que seriam trabalhadas nele são abonadas.</td></tr>
  </tbody>
</table>
<p>Se dias fechados e feriados já ultrapassarem o total de folgas, todos são preservados e o relatório informa o motivo.</p>

<h2>Abono no resumo semanal</h2>
<p>Quando um feriado não trabalhado cai num dia que seria de trabalho, as horas previstas para esse dia aparecem como <strong>abono</strong> no resumo da semana e contam para o alvo.</p>
${fig("abono-feriado", "Resumo da semana: 36:40 trabalhadas + 07:20 abonadas = 44:00.")}
<p>No exemplo, a semana do dia 12/10 (Nossa Senhora Aparecida) soma 36h40 trabalhadas e 7h20 abonadas: total de 44h, igual ao alvo, com a indicação <em>“Abono de feriado: 12/10/2026 — Nossa Senhora Aparecida (07:20).”</em></p>

<h2>Feriados no mês da proposta</h2>
<p>A proposta 5×2 usa os feriados nacionais do mês dela e os feriados locais que você cadastrou para esse mês. Para incluir um feriado local no mês da proposta, escolha esse mês na etapa Configuração, cadastre o feriado e depois volte ao mês da escala atual: o feriado fica guardado.</p>
${dica("No padrão fixo não há etapa de feriados: o quadro vale para qualquer semana. Para aplicá-lo em datas reais, confira os feriados do mês à parte.")}`,
};
