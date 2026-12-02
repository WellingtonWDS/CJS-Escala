// Conteúdo do módulo "Legislação e pendências" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/legislacao/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const FASES = `<table class="ajuda-tabela">
  <thead><tr><th>Período</th><th>Limite semanal</th><th>Limite diário (regra geral)</th><th>Repousos por semana</th></tr></thead>
  <tbody>
    <tr><td>Até 15/12/2026</td><td>até 44h</td><td>8h</td><td>1</td></tr>
    <tr><td>16/12/2026 a 15/12/2027 (1ª fase)</td><td>42h</td><td>8h, ou até 8h24 em cinco dias sem ACT/CCT (liminar)</td><td>2</td></tr>
    <tr><td>A partir de 16/12/2027 (2ª fase)</td><td>40h</td><td>8h</td><td>2</td></tr>
  </tbody>
</table>`;

const ATENCAO = `${fig("pontos-atencao", "Pontos de atenção da escala atual, agrupados por assunto.")}
${legenda([
  "<strong>Conferências e orientações</strong>, com o total de ocorrências. Clique para abrir ou recolher.",
  "<strong>Nível</strong> do aviso e quantos colaboradores e ocorrências ele reúne.",
  "<strong>Mensagem</strong>, com a primeira data em que ocorre.",
  "<strong>O que fazer.</strong> Em <em>Ver colaboradores e todas as ocorrências</em>, a lista completa.",
])}`;

export const PAGINAS = {
  ec141: `
<p>A <strong>Emenda Constitucional nº 141</strong>, de 16 de outubro de 2026, publicada no DOU de 16/10/2026 (edição extra), altera os incisos XIII e XV do art. 7º da Constituição: <strong>até 8h diárias e 40h semanais</strong> como regra geral, admitidas compensação e redução por acordo ou convenção coletiva, e <strong>dois dias de repouso semanal remunerado</strong>, um preferencialmente aos domingos. A mudança vale para os contratos em vigor, sem redução salarial de qualquer espécie, inclusive dos pisos.</p>

<h2>As fases</h2>
${FASES}
<p>A escala 6×1 deixa de ser o modelo geral a partir da exigência do segundo repouso, em 16/12/2026, ressalvada a compensação excepcional dos repousos por acordo ou convenção coletiva.</p>

<h2>A etapa Emenda Constitucional</h2>
${fig("ec141", "Etapa 7. Emenda Constitucional.")}
${legenda([
  "Dados da emenda, com o link para o texto no Planalto, e o resumo das regras e das fases.",
  "<strong>Condições e exceções da EC 141</strong>: compensação do repouso, distribuição transitória de 42h, cláusulas coletivas, jornadas de até 40h, regimes específicos e contratos públicos.",
  "<strong>Analisar enquadramentos individuais (arts. 2º, 8º e 9º).</strong>",
  "Linha do tempo: 44h (base), 42h a partir de 16/12/2026 e 40h a partir de 16/12/2027.",
])}

<h2>Como o sistema aplica a fase</h2>
<ul>
  <li><strong>Automático:</strong> cada data segue a fase em vigor. Na escala fixa, vale a data de referência (veja ${ver("periodo/data-referencia", "Data de referência")}).</li>
  <li><strong>Semana que atravessa o dia 16:</strong> a programação usa o menor limite da semana, por cautela, e aponta a pendência <em>“a semana atravessa uma mudança de vigência. Programação conservadora pelo menor limite…”</em></li>
  <li><strong>Simular:</strong> aplica uma fase a todo o período, só para comparar cenários.</li>
  <li><strong>Contratos de até 40h</strong> não sofrem redução proporcional; recebem o segundo repouso. A meta de cada pessoa é o menor valor entre o contrato e o limite da fase.</li>
</ul>

<h2>Enquadramentos individuais</h2>
<p>Marque <strong>Analisar enquadramentos individuais</strong> para abrir, no cartão de cada colaborador, a seção <em>Enquadramento EC 141 e proteção salarial</em>:</p>
<ul>
  <li><strong>Art. 2º:</strong> remunerações e pisos, para apontar pendências de proteção salarial.</li>
  <li><strong>Art. 8º:</strong> exceção de duração e controle de jornada para quem tem diploma superior e remuneração de ao menos 2,5 vezes o teto do RGPS. Os dois repousos continuam obrigatórios, e a exceção não vale para empregados públicos.</li>
  <li><strong>Art. 9º:</strong> empregado alocado em contrato público com emprego direto de mão de obra, em que a redução da jornada depende do aditamento (limitado a 16/10/2027). O segundo repouso vale desde 16/12/2026.</li>
</ul>
<p>Sem ativar, todos seguem a regra geral. Ligar ou desligar a análise exige gerar as escalas de novo.</p>
${fig("ec141-condicoes", "Condições e exceções da EC 141.")}
${legenda(["<strong>Distribuição transitória de 42h</strong> (liminar).", "<strong>Cláusulas coletivas:</strong> prazo de 90 dias para renegociar contrapartidas."])}
${atencao("O Reescala aplica as regras modeladas aos dados informados. Ele não presta assessoria jurídica: confira o enquadramento de cada caso e a convenção da categoria.")}`,

  "stf-portaria": `
<p>Depois da EC 141, três atos mudaram a forma de aplicá-la. O Reescala incorpora o que afeta a montagem da escala.</p>

<h2>Liminar do STF (ADIs 8041 e 8042)</h2>
<p>Decisão cautelar de 12/11/2026, com eficácia imediata e <strong>sujeita a referendo</strong> do plenário.</p>
<h3>Distribuição transitória de 42h</h3>
<ul>
  <li>De <strong>16/12/2026 a 15/12/2027</strong>, na <strong>ausência de ACT/CCT celebrado até 15/12/2026</strong>, as 42h podem ser distribuídas em cinco dias de até <strong>8h24</strong>, sem horas extras pelos 24 minutos além da oitava hora.</li>
  <li>Continuam obrigatórios os intervalos, o descanso entre jornadas e os dois repousos semanais.</li>
  <li>A dispensa <strong>não</strong> se estende a jornadas maiores, banco de horas, 12×36, compensação de repousos nem à escala 6×1 atual.</li>
  <li>Para usar, mantenha <em>Nenhuma compensação informada</em> na etapa Tipo de escala. Não é preciso cadastrar um ACT/CCT fictício.</li>
  <li>Fora do período, a hipótese sem acordo volta ao limite geral de 8h.</li>
</ul>
${fig("transicao-42h", "Proposta para janeiro de 2027: 42h disponíveis sem ACT/CCT.")}
${legenda([
  "<strong>Mês da proposta 5×2.</strong>",
  "<strong>Referência da mudança.</strong>",
  "Orientação da fase de 42h, conforme o mês escolhido.",
])}
${fig("ec141-condicoes", "A distribuição transitória de 42h nas condições da EC 141.")}
${legenda(["<strong>Distribuição transitória de 42h</strong>, conforme a liminar.", "<strong>Cláusulas coletivas.</strong>"])}
<h3>Se a opção de 42h estiver bloqueada</h3>
<ul>
  <li><strong>Escala dinâmica:</strong> escolha um mês da proposta entre dezembro de 2026 e dezembro de 2027. Nos meses de fronteira, os dias fora da janela conservam o próprio limite.</li>
  <li><strong>Escala fixa:</strong> a data de referência precisa estar entre 16/12/2026 e 15/12/2027. Uma referência de 01/12/2026, por exemplo, ainda é anterior à transição.</li>
  <li>O motivo específico aparece logo abaixo do campo <em>Referência da mudança</em>.</li>
</ul>
<h3>Outros pontos da decisão</h3>
<ul>
  <li><strong>Cláusulas coletivas:</strong> prazo de 90 dias a partir de 16/12/2026 para renegociar contrapartidas; a falta de renegociação não autoriza retirada unilateral.</li>
  <li><strong>Neutralidade salarial</strong>, inclusive dos pisos. O sistema preserva as cargas contratuais e não calcula salários.</li>
  <li><strong>Prazos de 180 dias</strong> para atuação legislativa em regimes diferenciados e pequenas empresas, e para contratos administrativos. Não são dispensa automática dos limites.</li>
</ul>

<h2>Decreto nº 13.173/2026 e Portaria MTE nº 2.041/2026</h2>
<p>O Decreto (19/11/2026) e a Portaria (DOU de 23/11/2026) regulamentam a aplicação. A Portaria revoga a regra antiga de domingo a cada 7 semanas.</p>
<table class="ajuda-tabela">
  <thead><tr><th>Regra</th><th>Como o Reescala aplica</th></tr></thead>
  <tbody>
    <tr><td>Descanso de 11h somado às 24h de cada repouso (35h com um repouso; 59h com dois seguidos)</td><td>Erro de interjornada; a geração atrasa a entrada do dia seguinte ao repouso quando necessário, sem mudar a carga.</td></tr>
    <tr><td>Domingo: comércio a cada 3 semanas, empregadas a cada 2, demais a cada 4 (preferencialmente)</td><td>Rodízio dominical na geração e avisos na validação (veja ${ver("folgas/domingo-lei", "Domingo de repouso previsto em lei")}).</td></tr>
    <tr><td>Turnos ininterruptos de revezamento: 6h diárias, salvo ACT/CCT, com média mensal no limite</td><td>Erro acima de 6h sem a cláusula; com ela, pendência e conferência da média do mês.</td></tr>
    <tr><td>12×36: média semanal do mês acima do limite exige compensação ou horas extras</td><td>Pendência com ACT/CCT para 12×36; alerta sem ele.</td></tr>
    <tr><td>Férias não podem começar nos 2 dias antes de feriado ou repouso</td><td>Alerta de início de férias.</td></tr>
    <tr><td>Compensação de horas aferida no mês-calendário</td><td>Pendência quando o período de apuração não é um mês-calendário.</td></tr>
    <tr><td>Salário-hora: divisor 210 na fase de 42h e 200 a partir de 16/12/2027</td><td>Cláusula no termo aditivo.</td></tr>
  </tbody>
</table>
${dica("Remuneração do repouso, pagamento em dobro, saúde e segurança, fiscalização e eSocial são de folha de pagamento ou fiscalização e ficam fora da escala.")}`,

  pendencias: `
<p>O Reescala avisa de duas formas o que precisa de atenção: <strong>pendências de preenchimento</strong>, que impedem gerar a proposta, e <strong>pontos de atenção</strong>, que aparecem no resultado.</p>

<h2>Pendências de preenchimento</h2>
<p>São campos obrigatórios em branco ou inválidos. Depois que você passa por uma etapa, ela mostra um ponto vermelho na barra e um quadro <strong>Preenchimento obrigatório pendente</strong> logo abaixo do título.</p>
${fig("pendencias-etapa", "Pendência na etapa Jornada: nenhum dia de funcionamento selecionado.")}
${legenda([
  "<strong>Ponto vermelho</strong> na etapa com pendência. Passe o mouse para ler a lista.",
  "<strong>Preenchimento obrigatório pendente.</strong> Clique na mensagem para ir direto ao campo.",
])}
<p>Ao clicar em <strong>Gerar proposta 5×2 e comparar</strong> com pendências, a geração é interrompida e a lista completa aparece acima do botão:</p>
${fig("pendencias-bloqueio", "Geração interrompida por pendência.")}
${legenda(["<em>“Complete os campos abaixo antes de gerar a nova proposta.”</em>", "Cada pendência leva à etapa e ao campo correspondente."])}
<h3>Pendências mais comuns</h3>
<table class="ajuda-tabela">
  <thead><tr><th>Mensagem</th><th>Onde corrigir</th></tr></thead>
  <tbody>
    <tr><td>Cadastre ao menos um colaborador.</td><td>Configuração → Colaboradores</td></tr>
    <tr><td>Preencha o nome do colaborador.</td><td>Configuração → lista de colaboradores</td></tr>
    <tr><td>Informe um dia de início válido.</td><td>Configuração</td></tr>
    <tr><td>Informe a identificação do ACT/CCT selecionado. / Informe o início da vigência…</td><td>Tipo de escala → Condições do ACT/CCT</td></tr>
    <tr><td>Informe o limite diário do acordo individual (entre 8h e 10h).</td><td>Tipo de escala</td></tr>
    <tr><td>Selecione os dias de funcionamento da empresa.</td><td>Jornada → Dias operacionais</td></tr>
    <tr><td>Complete entrada, intervalo e saída da jornada.</td><td>Jornada</td></tr>
    <tr><td>Informe a data de referência do ciclo 12×36.</td><td>Jornada</td></tr>
    <tr><td>Cadastre ao menos uma faixa ou desative a cobertura operacional.</td><td>Cobertura</td></tr>
    <tr><td>Informe um mês e ano válidos para a proposta.</td><td>Conversão e comparação</td></tr>
  </tbody>
</table>

<h2>Pontos de atenção</h2>
<p>Depois de gerar a escala atual ou a proposta, o sistema confere as regras e agrupa as ocorrências por assunto. Na proposta, ficam na aba <strong>Pontos de atenção</strong>; na escala atual, abaixo da grade.</p>
${ATENCAO}
<table class="ajuda-tabela">
  <thead><tr><th>Nível</th><th>O que significa</th></tr></thead>
  <tbody>
    <tr><td><strong>Correção necessária</strong> (erro)</td><td>Incompatibilidade objetiva com as regras, como jornada acima do limite ou descanso curto. Corrija antes de usar a escala. Aparece em destaque, aberto, com o total de condições para corrigir.</td></tr>
    <tr><td><strong>Requer análise</strong> (alerta)</td><td>Depende do instrumento coletivo ou da situação, como domingo trabalhado no comércio sem autorização confirmada.</td></tr>
    <tr><td><strong>Conferência pendente</strong> (pendência)</td><td>Algo a conferir na documentação, como o intervalo reduzido pela convenção ou o trabalho noturno.</td></tr>
    <tr><td><strong>Informação</strong></td><td>Orientação sobre o resultado, como um ajuste feito pela geração.</td></tr>
  </tbody>
</table>
<p>No resumo da proposta, os indicadores <em>Incompatibilidades</em> e <em>Alertas e pendências</em> levam direto à aba.</p>
${atencao("A verificação considera as regras modeladas e os dados informados. A ausência de erros não substitui a conferência do caso concreto.")}
${dica(`Ao editar a grade, os pontos de atenção são recalculados a cada alteração. Veja ${ver("resultado/editar-grade", "Editar dias na grade")}.`)}`,

  descansos: `
<p>Além dos limites semanais, a escala precisa respeitar <strong>descansos</strong> e <strong>intervalos</strong>. Esta página resume o que o Reescala confere e o que ele faz quando algo não cabe.</p>

<h2>Limites de duração</h2>
<ul>
  <li><strong>Limite diário:</strong> 8h de trabalho efetivo, ou o limite do ACT/CCT ou do acordo individual; 8h24 em cinco dias na transição de 42h sem ACT/CCT; 12h no 12×36. Acima disso: erro <em>“… de trabalho efetivo no dia, acima de Xh.”</em></li>
  <li><strong>Limite semanal:</strong> o da fase em vigor (44h, 42h ou 40h). O excedente aparece como aviso e <strong>não é classificado automaticamente como hora extra</strong>: verifique o regime de compensação e o instrumento.</li>
  <li><strong>Sete dias seguidos</strong> de trabalho sem repouso: erro. A geração insere uma folga adicional para evitar a sequência e avisa.</li>
</ul>
${FASES}
${fig("ec141", "As fases da EC 141 na etapa Emenda Constitucional.")}
${legenda(["Dados da emenda e resumo das regras.", "Condições e exceções.", "Enquadramentos individuais.", "Linha do tempo das fases."])}

<h2>Repouso semanal</h2>
<ul>
  <li>Um repouso por semana até 15/12/2026; <strong>dois</strong> a partir de 16/12/2026. A validação compara os repousos de cada semana com a referência.</li>
  <li>Compensação dos repousos dentro do mês só com ACT/CCT (art. 7º, § 2º, da Constituição), sem homologação automática.</li>
  <li>Domingo de repouso, conforme a atividade e o sexo (veja ${ver("folgas/domingo-lei", "Domingo de repouso previsto em lei")}).</li>
</ul>

<h2>Descanso entre jornadas (interjornada)</h2>
<ul>
  <li>Pelo menos <strong>11h</strong> entre a saída de um dia e a entrada do seguinte.</li>
  <li>Depois de um repouso, as 11h somam-se às 24h de cada repouso: <strong>35h</strong> com um repouso, <strong>59h</strong> com dois seguidos.</li>
  <li>Quando necessário, a geração atrasa a entrada do dia seguinte ao repouso (até 6h e, na proposta, dentro do funcionamento), sem mudar a carga, e registra o ajuste. Se não couber, o erro permanece: <em>“descanso entre a saída anterior e a próxima entrada é de …”</em></li>
</ul>

<h2>Intervalo dentro da jornada (intrajornada)</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Trabalho no dia</th><th>Intervalo exigido</th></tr></thead>
  <tbody>
    <tr><td>Até 4h</td><td>Nenhum</td></tr>
    <tr><td>Acima de 4h até 6h</td><td>15 minutos</td></tr>
    <tr><td>Acima de 6h</td><td>1h (ou o mínimo do ACT/CCT, de 30 a 59 min)</td></tr>
  </tbody>
</table>
<ul>
  <li>Intervalo acima de <strong>2h</strong>: erro, salvo acordo escrito ou instrumento coletivo específico.</li>
  <li>Mais de <strong>6h contínuas</strong> antes ou depois do intervalo: alerta para rever o posicionamento da pausa.</li>
  <li>Intervalo reduzido pela convenção: veja ${ver("instrumentos/intervalo-reduzido", "ACT/CCT: intervalo intrajornada reduzido")}.</li>
</ul>

<h2>Onde ver</h2>
${ATENCAO}
${dica("Horas extras, adicional noturno e hora noturna reduzida não são calculados: o sistema aponta as situações para conferência, mas os efeitos financeiros ficam com a folha de pagamento.")}`,
};
