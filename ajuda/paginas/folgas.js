// Conteúdo do módulo "Folgas e domingos" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/folgas/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const VISAO = `${fig("folgas", "Etapa Folgas de uma padaria em 6×1, marcada como comércio.")}
${legenda([
  "<strong>Modelo de folgas:</strong> Rotativas, Fixas ou Sábado e domingo — 5×2.",
  "Motivo de cada modelo indisponível e onde mudar.",
  "<strong>Dias permitidos para rotação</strong>, com <em>Selecionar todos</em> e <em>Remover seleção</em>.",
  "<strong>Distribuição entre colaboradores.</strong>",
  "Explicação do modelo escolhido.",
  "<strong>Repouso aos domingos:</strong> as regras e a marcação de comércio.",
])}`;

const REGRAS_DOMINGO = `<table class="ajuda-tabela">
  <thead><tr><th>Quem</th><th>Domingo de repouso ao menos a cada</th><th>Fundamento</th></tr></thead>
  <tbody>
    <tr><td>Comércio em geral (qualquer pessoa)</td><td><strong>3 semanas</strong> (obrigatório)</td><td>Lei nº 10.101/2000, art. 6º, e Portaria MTE nº 2.041/2026, art. 5º, § 4º</td></tr>
    <tr><td>Empregadas</td><td><strong>2 semanas</strong> (revezamento quinzenal)</td><td>Art. 386 da CLT e Portaria, art. 5º, § 3º</td></tr>
    <tr><td>Demais casos</td><td><strong>4 semanas</strong>, preferencialmente</td><td>Portaria, art. 5º, § 5º</td></tr>
    <tr><td>ACT/CCT vigente com domingo igual para homens e mulheres</td><td>O intervalo da convenção (2 a 5 semanas)</td><td>Substitui as regras das empregadas e a preferencial; a do comércio continua valendo</td></tr>
  </tbody>
</table>`;

export const PAGINAS = {
  modelos: `
<p>A etapa <strong>5. Folgas</strong> define como as folgas da escala atual são distribuídas. A proposta 5×2 tem opções próprias de folga, escolhidas na etapa Conversão e comparação; as duas partes estão explicadas aqui.</p>
${VISAO}

<h2>Modelos da escala atual</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Modelo</th><th>Como funciona</th><th>Disponível</th></tr></thead>
  <tbody>
    <tr><td><strong>Rotativas — personalizar dias</strong></td><td>As folgas alternam entre os dias permitidos, de semana em semana, e passam pelo domingo em rodízio.</td><td>Escala mensal dinâmica</td></tr>
    <tr><td><strong>Fixas — personalizar dias</strong></td><td>As folgas adicionais caem sempre nos primeiros dias permitidos marcados, até completar a quantidade da escala.</td><td>Sempre; é o modelo do padrão fixo</td></tr>
    <tr><td><strong>Sábado e domingo — 5×2</strong></td><td>Todos folgam aos sábados e domingos, em todas as semanas.</td><td>Tipo de escala 5×2</td></tr>
  </tbody>
</table>
<p>Quando um modelo não está disponível, o motivo aparece logo abaixo do campo, com a etapa onde a escolha é feita. Por exemplo: <em>“Sábado e domingo: disponível no tipo de escala 5×2 (atual: 6×1)…”</em></p>

<h3>Folgas fixas</h3>
${fig("folgas-fixas", "Modelo de folgas fixas.")}
${legenda([
  "<strong>Fixas — personalizar dias.</strong>",
  "O campo passa a se chamar <strong>Dias para folgas fixas adicionais</strong>.",
  "Explicação: dias não operacionais já contam como folga; as adicionais vão para os primeiros dias permitidos.",
])}
<p>Na proposta 5×2, a nova folga fica nos dias marcados quando eles bastam para as duas folgas; se não bastam (por exemplo, só o domingo marcado), pode ir para qualquer dia de funcionamento. Para garantir sábado e domingo, use o modelo pronto do 5×2.</p>

<h3>Distribuição entre colaboradores</h3>
<ul>
  <li><strong>Manter cobertura operacional:</strong> a validação aponta os dias de funcionamento em que ninguém estaria trabalhando.</li>
  <li><strong>Permitir folgas no mesmo dia:</strong> não faz essa conferência.</li>
</ul>
<p>Para exigir um número mínimo de pessoas por função e horário, use a etapa Cobertura (veja ${ver("cobertura/minimos", "Mínimo por função, horário e dia")}).</p>

<h2>Folgas da proposta 5×2</h2>
<p>Na etapa <strong>Conversão e comparação</strong>, o campo <strong>Folgas da proposta</strong> oferece:</p>
<table class="ajuda-tabela">
  <thead><tr><th>Opção</th><th>Como funciona</th></tr></thead>
  <tbody>
    <tr><td><strong>Distribuir para buscar cobertura — rodízio semanal</strong></td><td>Cada colaborador recebe o segundo repouso no dia que melhor ajuda a cobertura, repetido todas as semanas.</td></tr>
    <tr><td><strong>Revezamento quinzenal do sábado</strong></td><td>Semanas alternadas: em uma, trabalha de segunda a sexta; na outra, trabalha no sábado e folga em um dia útil. A equipe é dividida para cobrir todos os sábados.</td></tr>
    <tr><td><strong>Fixar sábado e domingo</strong></td><td>Todos folgam aos sábados e domingos.</td></tr>
  </tbody>
</table>
${fig("proposta-quinzenal", "Revezamento quinzenal do sábado na proposta.")}
${legenda([
  "<strong>Folgas da proposta.</strong>",
  "Explicação da opção escolhida.",
  `<strong>Folga consecutiva</strong>, opção complementar (veja ${ver("proposta/folga-consecutiva", "Folga consecutiva periódica")}).`,
])}
<h3>Quando o revezamento quinzenal não está disponível</h3>
<p>A opção fica bloqueada, com o motivo, quando:</p>
<ul>
  <li>a escala é do padrão fixo (o revezamento alterna duas semanas diferentes);</li>
  <li>a empresa não funciona de segunda a sábado, ou funciona aos domingos;</li>
  <li>o sábado não está entre os <em>dias permitidos para rotação</em>.</li>
</ul>
<p>A semana em que a pessoa trabalha no sábado reduzido fica abaixo do alvo, sem redução salarial. A alternância é equilibrada dentro de cada função: os sábados de cada função ficam com presença parecida.</p>`,

  "dias-permitidos": `
<p>Os <strong>dias permitidos para rotação</strong> dizem em quais dias da semana as folgas podem cair. A regra é seguida à risca, na escala atual, na proposta 5×2 e na busca de ajustes.</p>
${fig("dias-permitidos", "Folgas rotativas em todos os dias, menos segunda-feira.")}
${legenda([
  "<strong>Dias permitidos para rotação</strong> (com folgas fixas: <em>Dias para folgas fixas adicionais</em>).",
  "Clique em um dia para marcar ou desmarcar.",
  "<strong>Selecionar todos.</strong>",
  "<strong>Remover seleção.</strong>",
  "Como a regra funciona.",
])}

<h2>Como a regra funciona</h2>
<ul>
  <li><strong>Dias não operacionais</strong> (empresa fechada) e <strong>feriados não trabalhados</strong> já contam como folga.</li>
  <li>As folgas restantes alternam <strong>só entre os dias selecionados</strong>, inclusive na proposta 5×2 e na busca de ajustes, e também para quem tem horário importado.</li>
  <li>Para quem tem <strong>horário importado</strong>, a folga de hoje só continua na proposta 5×2 quando cai num dia selecionado, e mesmo assim como preferência: ela cede, por exemplo, ao domingo de repouso previsto em lei. Fora dos dias selecionados, esse dia passa a ser trabalhado, com o horário mais frequente da pessoa.</li>
  <li>Se os dias selecionados não bastarem para cobrir a operação, o horário fica descoberto: <strong>a folga não vai para outro dia</strong>.</li>
  <li><strong>Única exceção:</strong> o domingo de repouso previsto em lei (comércio a cada 3 semanas, empregadas a cada 2, demais a cada 4). Ele é garantido mesmo que o domingo não esteja marcado (veja ${ver("folgas/domingo-lei", "Domingo de repouso previsto em lei")}).</li>
</ul>

<h2>Qual opção usar para cada caso</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Situação</th><th>Onde configurar</th></tr></thead>
  <tbody>
    <tr><td>Ninguém folga na segunda, porque é o dia de maior movimento.</td><td>Desmarque a segunda nos dias permitidos.</td></tr>
    <tr><td>Todos folgam na segunda, porque a empresa fecha.</td><td>Desmarque a segunda nos <em>dias operacionais</em> da etapa Jornada.</td></tr>
    <tr><td>Uma pessoa sempre folga na quarta.</td><td><em>Folgas obrigatórias</em> nas restrições individuais (veja ${ver("colaboradores/restricoes", "Restrições individuais")}).</td></tr>
    <tr><td>Todos folgam sábado e domingo na proposta.</td><td><em>Fixar sábado e domingo</em> em Folgas da proposta.</td></tr>
  </tbody>
</table>
${VISAO}
${atencao("Quanto menos dias permitidos, menos opções a proposta tem para fechar a cobertura. Se a análise mostrar horários descobertos, confira se os dias permitidos não estão restritivos demais antes de concluir que falta gente.")}`,

  "domingo-lei": `
<p>A lei exige que o repouso semanal coincida com o <strong>domingo</strong> de tempos em tempos. O Reescala aplica a regra mais exigente que vale para cada pessoa, conforme a atividade da empresa, o sexo e o ACT/CCT.</p>
${REGRAS_DOMINGO}

<h2>Onde informar</h2>
${fig("domingos", "Repouso aos domingos, com a atividade marcada como comércio.")}
${legenda([
  "Resumo das regras: na escala dinâmica, as folgas rotativas passam pelo domingo em rodízio; na escala fixa, um domingo trabalhado se repete em todas as semanas e é apontado na validação.",
  "<strong>Atividade do comércio em geral (Lei nº 10.101/2000).</strong>",
  "<strong>Trabalho aos domingos autorizado pela legislação municipal e pela convenção coletiva</strong> (aparece quando a atividade é comércio).",
])}
<ul>
  <li>Marque <strong>comércio</strong> quando a empresa for do comércio em geral: o domingo a cada 3 semanas passa a valer para todos.</li>
  <li>No comércio, o trabalho aos domingos depende de lei municipal e da convenção coletiva. Sem a confirmação de autorização, cada domingo trabalhado gera o alerta <em>“Há domingo trabalhado em atividade marcada como comércio, sem a confirmação de autorização…”</em></li>
  <li>O <strong>sexo</strong> de cada pessoa define a regra das empregadas (veja ${ver("colaboradores/carga-sexo-admissao", "Carga contratual, sexo e admissão")}).</li>
  <li>A regra coletiva do domingo fica nas condições do ACT/CCT (veja ${ver("instrumentos/domingo-igual", "ACT/CCT: domingo igual para homens e mulheres")}).</li>
</ul>

<h2>Como o sistema aplica</h2>
<ul>
  <li>Na <strong>escala dinâmica</strong>, as folgas rotativas passam pelo domingo em rodízio, no intervalo exigido para cada pessoa.</li>
  <li>O domingo de repouso legal é garantido <strong>mesmo que o domingo não esteja entre os dias permitidos</strong>: é a única exceção a essa regra.</li>
  <li>Férias, afastamentos e dias anteriores à admissão interrompem a contagem de domingos seguidos.</li>
  <li>Na <strong>escala fixa</strong>, um domingo trabalhado se repete em todas as semanas; a validação aponta quando isso descumpre a regra.</li>
  <li>Se a empresa não funciona aos domingos, todos folgam no domingo e a regra já está cumprida.</li>
  <li>Quando restrições individuais e dias sem expediente já ocupam os dois repousos da semana (ex.: sábado indisponível e segunda fechada), não sobra folga para o domingo. O erro continua e explica o conflito: <em>“Conflito: nessas semanas, os 2 repousos do modelo 5×2 já ficam com a restrição individual (sábado) e o dia sem expediente (segunda)…”</em>. Para cumprir a lei, revise a restrição ou, na edição manual, dê um dia a mais de descanso na semana do domingo (com carga menor nessa semana).</li>
</ul>
${VISAO}
${dica(`Quando a escala descumpre a regra, a validação indica a pessoa e o domingo em que a sequência de domingos trabalhados ultrapassou o limite. Veja ${ver("legislacao/pendencias", "Pendências e pontos de atenção")}.`)}`,

  "equilibrio-domingos": `
<p>Cumprir o domingo de repouso de cada pessoa é só metade do problema: se todas as pessoas de uma função folgarem no mesmo domingo, a operação fica descoberta nesse dia e cheia nos outros. Por isso o Reescala <strong>reparte os domingos dentro de cada função</strong>.</p>

<h2>Como funciona</h2>
<ol class="ajuda-passos">
  <li>Para cada função, o sistema olha o ciclo de domingos de cada pessoa (2, 3 ou 4 semanas, conforme a regra que vale para ela).</li>
  <li>As pessoas de ciclo menor são posicionadas primeiro, por exemplo as empregadas, a cada 2 semanas.</li>
  <li>Cada pessoa recebe a semana do ciclo em que <strong>menos colegas da mesma função</strong> já folgam no domingo.</li>
</ol>
<p>O resultado: a presença aos domingos de cada função varia, no máximo, em uma pessoa de um domingo para outro, sempre cumprindo a regra legal de cada um. Antes, a posição na lista geral de colaboradores podia colocar, por exemplo, seis motoboys de folga no mesmo domingo.</p>
${fig("domingos", "As regras de domingo que definem o ciclo de cada pessoa.")}
${legenda(["Resumo das regras.", "Atividade do comércio.", "Autorização para o trabalho aos domingos."])}

<h2>Quando vale</h2>
<ul>
  <li>Em qualquer empresa que funcione aos domingos, na escala mensal dinâmica.</li>
  <li>Também com a regra coletiva de domingo do ACT/CCT, que usa o intervalo da convenção para todos.</li>
  <li>Quando faltam pessoas para cobrir o domingo, a lacuna continua aparecendo na cobertura: o equilíbrio não cria gente.</li>
</ul>

<h2>Equilíbrio no revezamento quinzenal</h2>
<p>Na proposta com <strong>Revezamento quinzenal do sábado</strong>, o mesmo princípio vale para os sábados: a semana do sábado e o dia útil de folga alternam dentro de cada função, para que os sábados de cada função fiquem com presença parecida.</p>
${fig("proposta-quinzenal", "Revezamento quinzenal do sábado na proposta.")}
${legenda(["Folgas da proposta.", "Explicação da opção.", "Folga consecutiva."])}
${dica("Para conferir o resultado, gere a escala e olhe a coluna do domingo na grade: em cada função, o número de pessoas trabalhando deve ser parecido em todos os domingos do mês.")}`,

  "selecao-massa": `
<p>Em vários lugares do Reescala há listas de dias ou opções para marcar. Os botões <strong>Selecionar todos</strong> e <strong>Remover seleção</strong> marcam ou desmarcam a lista inteira de uma vez.</p>
${fig("selecao-massa", "Seleção em massa nos dias operacionais da empresa.")}
${legenda([
  "Lista de dias (cada dia pode ser marcado ou desmarcado individualmente).",
  "<strong>Selecionar todos.</strong>",
  "<strong>Remover seleção.</strong>",
])}

<h2>Onde aparecem</h2>
<ul>
  <li><strong>Jornada:</strong> dias operacionais da empresa.</li>
  <li><strong>Folgas:</strong> dias permitidos para rotação (ou para folgas fixas adicionais).</li>
  <li><strong>Feriados:</strong> <em>Trabalhar neste feriado</em>, quando há mais de um feriado no mês.</li>
  <li><strong>Cobertura:</strong> dias de cada faixa de horário.</li>
  <li><strong>Colaboradores:</strong> funções habilitadas e a escolha de pessoas ao replicar restrições.</li>
  <li><strong>Resultado:</strong> dias no diálogo de replicar horário.</li>
  <li><strong>Diagnóstico:</strong> dias e perguntas de múltipla escolha.</li>
  <li><strong>Documentos:</strong> cláusulas do termo aditivo.</li>
  <li><strong>Usuários:</strong> <em>Selecionar todas</em> e <em>Limpar seleção</em> nas empresas autorizadas.</li>
</ul>

<h2>Como funciona</h2>
<ul>
  <li>Cada item passa pelo mesmo tratamento do clique individual: as regras e o salvamento são os mesmos.</li>
  <li>Itens desabilitados ou escondidos não são alterados. Em listas com busca, como as empresas autorizadas, só os itens visíveis são marcados.</li>
  <li>Se um item recusar a mudança por alguma regra própria, os demais continuam sendo alterados.</li>
</ul>
${fig("dias-permitidos", "Seleção em massa nos dias permitidos para rotação.")}
${legenda(["Dias permitidos para rotação.", "Dias.", "Selecionar todos.", "Remover seleção.", "Explicação."])}
${dica("Para marcar quase todos, use <em>Selecionar todos</em> e depois desmarque só o que não deve ficar marcado.")}`,
};
