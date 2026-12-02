// Conteúdo do módulo "Colaboradores" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/colaboradores/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

const FORMAS = `${fig("formas-cadastro", "As quatro formas de cadastrar a equipe, na etapa Configuração.")}
${legenda([
  "<strong>Preencher colaboradores por planilha</strong> (modelo CSV).",
  "<strong>Preencher colaboradores manualmente</strong>, uma pessoa por vez.",
  "<strong>Importar planilha da Domínio</strong> — Quadro de Horário de Trabalho (.xls ou .xlsx).",
  "<strong>Importar relatório da SCI Sistemas</strong> — Horário de Trabalho (PDF).",
  "<strong>Colaboradores cadastrados/importados:</strong> a lista para conferir e editar, qualquer que seja a forma de cadastro.",
])}`;

const PREVIA_IMPORTADO = `<p>Na prévia, cada linha mostra código, nome, cargo, a sugestão de sexo pelo nome, admissão, CTPS, série, o padrão identificado (6×1, ciclo de plantões ou personalizado), as horas calculadas e a coluna <strong>Conferência necessária</strong>, com o que falta revisar.</p>`;

export const PAGINAS = {
  manual: `
<p>A equipe é cadastrada na etapa <strong>1. Configuração</strong>, logo abaixo do período. Informe a equipe como ela está <em>hoje</em>: o sistema monta a escala atual a partir desses dados e, depois, a proposta 5×2.</p>
${FORMAS}

<h2>Cadastrar uma pessoa</h2>
<ol class="ajuda-passos">
  <li>Abra <strong>Preencher colaboradores manualmente</strong>.</li>
  <li>Preencha <strong>Nome</strong>, <strong>Sexo</strong>, <strong>Cargo / função</strong> e <strong>Jornada contratual de referência (h/semana)</strong>.</li>
  <li>Clique em <strong>Cadastrar colaborador</strong>. A pessoa entra no fim da lista, e o formulário fica pronto para a próxima.</li>
</ol>
${fig("cadastro-manual", "Formulário de cadastro manual.")}
${legenda([
  "<strong>Nome</strong> (até 120 caracteres).",
  "<strong>Sexo:</strong> Feminino ou Masculino. É obrigatório no cadastro manual.",
  "<strong>Cargo / função</strong> (até 120 caracteres). É o nome usado para agrupar a equipe na cobertura e nos relatórios.",
  "<strong>Jornada contratual de referência</strong>, de 1 a 44 horas por semana, em múltiplos de 0,5. Vem preenchida com 44.",
  "<strong>Cadastrar colaborador.</strong>",
])}
<p>A mensagem <em>“Colaborador cadastrado. Confira seus dados na lista abaixo.”</em> confirma o cadastro. O limite é de <strong>500 colaboradores</strong> por preenchimento.</p>

<h2>Conferir e editar na lista</h2>
<p>Todas as pessoas aparecem em <strong>Colaboradores cadastrados/importados</strong>, numeradas. As alterações valem na hora, sem botão de salvar (lembre-se de salvar o preenchimento no servidor).</p>
${fig("cartao", "Cartão de um colaborador na lista.")}
${legenda([
  "<strong>Nome.</strong>",
  "<strong>Sexo:</strong> Não informado, Feminino ou Masculino.",
  "<strong>Cargo / função.</strong>",
  "<strong>Jornada contratual de referência</strong>, em horas por semana.",
  "<strong>✕ Remover:</strong> retira a pessoa do cadastro imediatamente, sem pedir confirmação.",
  "<strong>Definir horário individual por dia:</strong> horários próprios desta pessoa.",
  `<strong>Funções habilitadas para cobertura</strong> (opcional). Veja ${ver("colaboradores/funcoes", "Funções e funções habilitadas")}.`,
  `<strong>Restrições individuais</strong> (opcional). Veja ${ver("colaboradores/restricoes", "Restrições individuais")}.`,
])}
${atencao(`Remover não tem confirmação. Se removeu alguém por engano, cadastre de novo; ou, se o preenchimento estava salvo, reabra a versão do servidor antes de salvar (veja ${ver("empresas/preenchimentos", "Preenchimentos e versões")}).`)}

<h2>Horário individual por dia</h2>
<p>Por padrão, todos seguem o horário da empresa definido na etapa Jornada. Quando alguém tem horário próprio (entra mais cedo, trabalha meio período no sábado, folga sempre na quarta), clique em <strong>Definir horário individual por dia</strong>. A tabela começa com o horário da empresa nos dias de funcionamento e folga nos demais; ajuste o que for diferente.</p>
${fig("horario-individual", "Horário individual de 36h: seis dias de 08:00 às 15:00, com intervalo de 1h.")}
${legenda([
  "<strong>Usar este horário individual na geração e cobertura.</strong> Desmarque para voltar a usar o horário da empresa sem apagar a tabela.",
  "<strong>Manter a carga contratual informada, sem recalculá-la ao editar os horários.</strong> Marcado, preserva a carga do cartão; desmarcado, a carga passa a ser a soma dos horários.",
  "<strong>Padrão:</strong> <em>Dias da semana</em> ou <em>Ciclo de dias / plantões</em> (por exemplo, 12×36).",
  `<strong>Admissão considerada na escala.</strong> Veja ${ver("colaboradores/carga-sexo-admissao", "Carga contratual, sexo e admissão")}.`,
  "<strong>Copiar horários de outro colaborador</strong> e <em>Replicar horários</em>: substitui a tabela pelos horários de outra pessoa, depois de pedir confirmação.",
  "<strong>Horários:</strong> para cada dia, a <em>Situação</em> (Trabalho, Folga, Conferir e, no sábado, Compensado) e entrada, início e fim do intervalo e saída.",
])}
<ul>
  <li><strong>Meio período sem pausa:</strong> preencha só a entrada e a saída (ou a entrada e o início do intervalo, como horário final).</li>
  <li><strong>Saída depois da meia-noite:</strong> informe a saída normalmente (por exemplo, 22:00 às 06:00); o sistema entende que termina no dia seguinte.</li>
  <li><strong>Sábado compensado:</strong> os horários informados são a disponibilidade para eventual reposição, não trabalho fixo.</li>
  <li><strong>Ciclo:</strong> informe a <em>Data em que ocorre o 1º dia do ciclo deste colaborador</em>; o sistema não presume que todos estejam no mesmo grupo.</li>
</ul>
<p>Quando os horários não batem com a carga, aparece uma pendência abaixo da tabela, como <em>“Carga incoerente: os horários somam 81h/semana e a carga contratual mantida é 36h…”</em>. Corrija os horários ou a carga.</p>
${dica("O horário individual é usado na escala atual e serve de referência para a proposta 5×2, que mantém, sempre que possível, os horários de cada pessoa.")}`,

  csv: `
<p>Para equipes maiores, preencha uma planilha com o modelo do Reescala e importe de uma vez. O arquivo é lido apenas no navegador.</p>

<h2>Passo a passo</h2>
<ol class="ajuda-passos">
  <li>Abra <strong>Preencher colaboradores por planilha</strong> e clique em <strong>Baixar modelo CSV</strong> (arquivo <em>modelo-colaboradores.csv</em>).</li>
  <li>Abra o modelo no Excel ou no LibreOffice. Mantenha a primeira linha com os títulos e preencha uma pessoa por linha a partir da segunda.</li>
  <li>Salve como <strong>CSV</strong>, de preferência <em>CSV UTF-8</em>, para preservar os acentos.</li>
  <li>Em <strong>Planilha preenchida (.csv)</strong>, selecione o arquivo e escolha <strong>Como importar</strong>.</li>
  <li>Confira a prévia e clique em <strong>Confirmar importação</strong>.</li>
</ol>

<h2>As quatro colunas</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Coluna</th><th>O que preencher</th><th>Exemplo</th></tr></thead>
  <tbody>
    <tr><td><strong>Nome</strong></td><td>Obrigatório, até 120 caracteres.</td><td>Rita Exemplo</td></tr>
    <tr><td><strong>Sexo</strong></td><td>Feminino ou Masculino; F e M também são aceitos.</td><td>F</td></tr>
    <tr><td><strong>Cargo / função</strong></td><td>Obrigatório, até 120 caracteres.</td><td>Atendente</td></tr>
    <tr><td><strong>Horas semanais</strong></td><td>De 1 a 44, em múltiplos de 0,5. Use vírgula ou ponto.</td><td>42,5</td></tr>
  </tbody>
</table>
<p>O separador pode ser ponto e vírgula, vírgula ou tabulação; o sistema identifica sozinho. O arquivo pode ter até <strong>1 MB</strong> e <strong>500 colaboradores</strong>.</p>

<h2>Prévia e confirmação</h2>
${fig("csv-previa", "Planilha válida, pronta para importar.")}
${legenda([
  "<strong>Baixar modelo CSV.</strong>",
  "<strong>Planilha preenchida (.csv).</strong>",
  "<strong>Como importar:</strong> <em>Adicionar ao cadastro atual</em> ou <em>Substituir todos os colaboradores atuais</em>.",
  "<em>“Arquivo válido. Confira a prévia (até 20 pessoas) e o modo de importação antes de confirmar.”</em>",
  "Resumo: quantas pessoas estão no arquivo e com quantas o cadastro vai ficar.",
  "<strong>Prévia</strong> das primeiras 20 pessoas.",
  "<strong>Confirmar importação.</strong> <em>Cancelar importação</em> descarta o arquivo sem alterar nada.",
])}
<ul>
  <li><strong>Adicionar:</strong> os colaboradores atuais e seus dados são preservados. Nomes repetidos entram como pessoas distintas; não há atualização automática por nome.</li>
  <li><strong>Substituir:</strong> os colaboradores atuais são removidos, com seus horários individuais, funções habilitadas e restrições. As demais configurações e a cobertura são mantidas; revise as funções depois.</li>
</ul>
<p>Em qualquer caso, a escala já gerada precisa ser gerada de novo.</p>

<h2>Quando a planilha tem erros</h2>
<p>Se houver algum problema, nada é importado e o sistema lista os erros, linha por linha (até 30):</p>
${fig("csv-erros", "Planilha com erros.")}
${legenda([
  "<em>“Encontrado(s) 3 erro(s). Corrija a planilha e selecione o arquivo novamente. Nenhum cadastro foi alterado.”</em>",
  "Lista dos erros, com o número da linha da planilha.",
])}
<table class="ajuda-tabela">
  <thead><tr><th>Mensagem</th><th>Como corrigir</th></tr></thead>
  <tbody>
    <tr><td>Cabeçalho inválido. Use as quatro colunas do modelo…</td><td>Copie a primeira linha do modelo: Nome, Sexo, Cargo / função e Horas semanais.</td></tr>
    <tr><td>Linha N: esperadas quatro colunas…</td><td>Há colunas a mais ou a menos nessa linha, ou um separador dentro de um nome. Coloque o texto entre aspas ou remova o separador.</td></tr>
    <tr><td>Linha N: informe Feminino ou Masculino na coluna Sexo…</td><td>Use Feminino, Masculino, F ou M.</td></tr>
    <tr><td>Linha N: Cargo / função é obrigatório…</td><td>Preencha o cargo, com até 120 caracteres.</td></tr>
    <tr><td>Linha N: Horas semanais deve ser um número de 1 a 44…</td><td>Use números como 44, 40 ou 42,5. Horas extras não entram na carga contratual.</td></tr>
    <tr><td>Selecione um arquivo .csv…</td><td>No Excel ou LibreOffice, use <em>Salvar como</em> e escolha CSV.</td></tr>
  </tbody>
</table>
${dica("Se os acentos aparecerem trocados na prévia, salve a planilha de novo como <em>CSV UTF-8</em>.")}`,

  dominio: `
<p>Quem usa a folha da <strong>Domínio</strong> pode importar o relatório <strong>Quadro de Horário de Trabalho</strong>: o sistema traz cada colaborador com cargo, admissão, CTPS e os horários de cada dia, inclusive sábados reduzidos, jornadas noturnas e ciclos de plantão.</p>

<h2>O relatório esperado</h2>
<ul>
  <li>Relatório <strong>Quadro de Horário de Trabalho</strong>, exportado da Domínio em <strong>.xls ou .xlsx</strong>.</li>
  <li>Até <strong>5 MB</strong> e até 500 colaboradores.</li>
  <li><strong>Uma empresa por arquivo.</strong> Se o arquivo tiver empresas diferentes, a importação é recusada.</li>
  <li>A leitura acontece no navegador; o arquivo não é enviado a nenhum servidor.</li>
</ul>

${fig("dominio-secao", "Seção de importação da Domínio, antes de escolher o arquivo.")}
${legenda([
  "<strong>Importar planilha da Domínio — Quadro de Horário de Trabalho.</strong> As orientações logo abaixo do título resumem o que é lido e o que não consta no relatório.",
  "<strong>Quadro exportado (.xls ou .xlsx).</strong>",
  "<strong>Como importar.</strong>",
])}

<h2>Passo a passo</h2>
<ol class="ajuda-passos">
  <li>Abra <strong>Importar planilha da Domínio — Quadro de Horário de Trabalho</strong>.</li>
  <li>Em <strong>Quadro exportado</strong>, selecione o arquivo e escolha <strong>Como importar</strong>.</li>
  <li>Confira a empresa, as pessoas e as pendências na prévia.</li>
  <li>Clique em <strong>Confirmar importação da Domínio</strong> e confirme a empresa (veja abaixo).</li>
  <li>Revise as pendências de cada pessoa na lista de colaboradores.</li>
</ol>
${fig("dominio-previa", "Prévia de um Quadro de Horário de Trabalho fictício.")}
${legenda([
  "<strong>Quadro exportado (.xls ou .xlsx).</strong>",
  "<strong>Como importar:</strong> <em>Substituir os colaboradores atuais</em> ou <em>Adicionar ao cadastro da mesma empresa</em>.",
  "Orientação: dados incompletos são preservados para correção; nada é substituído por horários presumidos.",
  "<strong>Empresa do relatório:</strong> nome, código, CNPJ, empregador, endereço e páginas.",
  "Resumo do que vai acontecer.",
  "<strong>Prévia dos colaboradores e pendências.</strong>",
])}
${PREVIA_IMPORTADO}

<h2>O que é lido e o que falta</h2>
<ul>
  <li><strong>Lidos:</strong> código, nome, cargo, admissão, CTPS, série e os horários de cada dia (ou a sequência do ciclo).</li>
  <li><strong>Dias da semana que não constam</strong> no relatório são considerados folga.</li>
  <li><strong>“00:00–00:00”</strong> sem indicação de folga não é interpretado como folga nem como 24 horas: fica pendente para conferência.</li>
  <li><strong>Não constam no relatório:</strong> sexo, data inicial de ciclos, regras coletivas e cobertura mínima. A cobertura não é inventada.</li>
  <li>Os dias de funcionamento da empresa passam a incluir todos os dias trabalhados nos horários importados.</li>
</ul>

<h2>Confirmar a empresa</h2>
<p>Com a empresa no servidor, a confirmação abre a janela <strong>Empresa do relatório importado</strong>, que identifica a empresa pelo CNPJ do relatório, dentro do escritório:</p>
<ul>
  <li><strong>Empresa já cadastrada:</strong> é usada sem criar duplicidade (<em>Usar empresa e importar</em>).</li>
  <li><strong>Cadastro antigo com a mesma razão social e sem CNPJ:</strong> o CNPJ é vinculado a ele (<em>Vincular CNPJ e importar</em>).</li>
  <li><strong>Empresa nova:</strong> o gerente pode cadastrá-la na hora (<em>Cadastrar empresa e importar</em>); o operador precisa pedir o cadastro ao gerente.</li>
  <li>Se a empresa do relatório for <strong>outra</strong> que não a aberta, o preenchimento atual fica preservado e a importação abre um novo rascunho na empresa do relatório.</li>
  <li>Empresas arquivadas e o limite do plano também são avisados nessa janela.</li>
</ul>
<p>Ao final aparece: <em>“Quadro importado. Confira na lista de colaboradores cadastrados/importados sexo, dias não informados e datas de início dos ciclos…”</em> Salve o preenchimento para enviar os colaboradores ao servidor.</p>
${atencao("O relatório precisa ter um CNPJ válido para ser vinculado a uma empresa. Se aparecer <em>“O relatório não contém um CNPJ válido…”</em>, confira o arquivo exportado.")}

<h2>Pendências mais comuns</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Pendência</th><th>O que fazer</th></tr></thead>
  <tbody>
    <tr><td>Sexo não consta no relatório…</td><td>Escolha o sexo no cartão ou use <em>Preencher sexos por nome nos importados</em>.</td></tr>
    <tr><td>Dia N: entrada e saída ausentes ou iguais, sem indicação explícita de folga.</td><td>No horário individual, defina o dia como Trabalho (com horários) ou Folga.</td></tr>
    <tr><td>Dia N: jornada de Xh sem intervalo informado.</td><td>Informe o intervalo, se houver.</td></tr>
    <tr><td>Informe a data em que ocorre o 1º dia do ciclo…</td><td>Preencha a data inicial do ciclo de plantões da pessoa.</td></tr>
    <tr><td>Confira a data de admissão…</td><td>Corrija o campo <em>Admissão considerada na escala</em>.</td></tr>
    <tr><td>Carga incoerente…</td><td>Revise os horários e a carga contratual.</td></tr>
  </tbody>
</table>
<p>No cartão de quem foi importado, o horário individual se chama <em>Horário individual importado da Domínio — código</em> e traz, em <em>Valores originais do relatório</em>, as linhas exatamente como vieram do arquivo.</p>

<h2>Mensagens de erro</h2>
<ul>
  <li><em>“Não foi identificado um Quadro de Horário de Trabalho da Domínio com empresa e colaboradores.”</em> Confira se exportou o relatório certo.</li>
  <li><em>“O arquivo contém empresas diferentes. Importe uma empresa por vez.”</em></li>
  <li><em>“Há códigos da Domínio já cadastrados. Use substituir…”</em> Ao adicionar, as mesmas pessoas não podem entrar duas vezes.</li>
  <li><em>“O cadastro atual pertence a outra empresa. Use substituir…”</em></li>
</ul>`,

  sci: `
<p>Quem usa a folha da <strong>SCI Sistemas</strong> pode importar o relatório <strong>Horário de Trabalho</strong> em PDF. O resultado é o mesmo da importação da Domínio: cada pessoa entra com horário individual, e as pendências ficam indicadas para conferência.</p>

<h2>O relatório esperado</h2>
<ul>
  <li>Relatório <strong>Horário de Trabalho</strong>, exportado em <strong>PDF</strong> pela folha da SCI.</li>
  <li>Até <strong>5 MB</strong>, <strong>50 páginas</strong> e 500 colaboradores. Uma empresa por arquivo.</li>
  <li>São lidos código, nome, cargo, carteira de trabalho e série, os dias com entrada, intervalo e saída, os horários especiais (por exemplo, o sábado) e o descanso semanal.</li>
  <li>O PDF é lido no navegador, sem envio do arquivo.</li>
</ul>

${fig("sci-secao", "Seção de importação da SCI, com uma empresa aberta: o CNPJ já vem preenchido.")}
${legenda([
  "<strong>Importar relatório da SCI Sistemas — Horário de Trabalho (PDF).</strong>",
  "<strong>Relatório exportado (.pdf).</strong>",
  "<strong>CNPJ da empresa (obrigatório).</strong> Com a empresa aberta no servidor, fica bloqueado com o CNPJ dela: para importar outra empresa, troque a empresa atual.",
  "<strong>Como importar.</strong>",
])}

<h2>Passo a passo</h2>
<ol class="ajuda-passos">
  <li>Abra <strong>Importar relatório da SCI Sistemas — Horário de Trabalho (PDF)</strong>.</li>
  <li>Selecione o PDF em <strong>Relatório exportado (.pdf)</strong>.</li>
  <li>Informe o <strong>CNPJ da empresa</strong>, que o relatório da SCI não traz. Com uma empresa aberta, o campo já vem com o CNPJ dela e fica bloqueado.</li>
  <li>Escolha <strong>Como importar</strong>, confira a prévia e clique em <strong>Confirmar importação da SCI</strong>.</li>
</ol>
${fig("sci-previa", "Prévia de um relatório Horário de Trabalho fictício da SCI.")}
${legenda([
  "<strong>Relatório exportado (.pdf).</strong>",
  "<strong>CNPJ da empresa (obrigatório).</strong> Um CNPJ inválido mostra <em>“CNPJ inválido. Confira os 14 dígitos.”</em> e bloqueia a confirmação.",
  "<strong>Como importar:</strong> substituir ou adicionar.",
  "<strong>Empresa do relatório:</strong> nome, endereço, atividade, páginas e quem emitiu.",
  "<strong>Prévia</strong>, com a sugestão de sexo pelo nome e as horas calculadas.",
  "<strong>Confirmar importação da SCI.</strong>",
])}
${PREVIA_IMPORTADO}

<h2>O que conferir depois</h2>
<ul>
  <li><strong>Admissão:</strong> o relatório da SCI não traz a data de admissão; o campo fica em branco. Preencha quando a pessoa tiver sido admitida durante o mês da escala.</li>
  <li><strong>Sexo:</strong> preenchido pelo nome só quando a base indica pelo menos 99% de predominância; confira cada estimativa.</li>
  <li><strong>Dias não listados:</strong> considerados folga (<em>“Dia da semana não listado no relatório; considerado folga.”</em>).</li>
</ul>
<p>A confirmação da empresa segue as mesmas regras da Domínio: veja ${ver("colaboradores/dominio", "Confirmar a empresa")}.</p>

<h2>Mensagens de erro</h2>
<ul>
  <li><em>“Selecione o relatório Horário de Trabalho da SCI em PDF.”</em> O arquivo não é um PDF.</li>
  <li><em>“Não foi identificado um relatório Horário de Trabalho da SCI com empresa e funcionários…”</em> Exporte o relatório certo, em PDF, pela folha SCI.</li>
  <li><em>“O PDF excede 50 páginas.”</em> Exporte em partes, por setor ou grupo.</li>
  <li><em>“Página N: dias não reconhecidos…”</em> Confira a linha indicada no relatório.</li>
  <li><em>“Código N: cargo não informado.”</em> ou <em>“horário não encontrado no relatório.”</em> Complete o cadastro na folha e exporte de novo.</li>
</ul>`,

  "carga-sexo-admissao": `
<p>Três dados do cadastro mudam diretamente o resultado: a <strong>carga contratual</strong>, o <strong>sexo</strong> e a <strong>admissão</strong>. Vale conferir cada um antes de gerar a escala.</p>
${fig("cartao", "Os campos do cartão do colaborador.")}
${legenda([
  "Nome.",
  "<strong>Sexo.</strong>",
  "Cargo / função.",
  "<strong>Jornada contratual de referência.</strong>",
  "Remover.",
  "Horário individual (onde fica a <strong>admissão</strong>).",
  "Funções habilitadas.",
  "Restrições individuais.",
])}

<h2>Jornada contratual de referência</h2>
<p>É a carga semanal do contrato de trabalho, de 1 a 44 horas, em múltiplos de 0,5.</p>
<ul>
  <li>Na proposta 5×2, a meta semanal de cada pessoa é o <strong>menor valor</strong> entre a carga contratual e o limite da fase: com 44h de contrato, a meta é 42h na 1ª fase e 40h na 2ª; com 36h de contrato, a meta continua 36h.</li>
  <li>Acima de 44h aparece o erro <em>“Jornada contratual acima de 44h semanais: corrija a referência; horas extras não devem ser cadastradas como carga contratual.”</em></li>
  <li>Para quem foi importado, a carga é calculada pela soma dos horários e fica marcada como <em>calculada</em>. Se o contrato for outro, digite a carga certa; ela passa a ser mantida.</li>
</ul>

<h2>Sexo</h2>
<p>O sexo define a regra do <strong>domingo de repouso</strong>:</p>
<table class="ajuda-tabela">
  <thead><tr><th>Situação</th><th>Domingo de repouso ao menos a cada</th></tr></thead>
  <tbody>
    <tr><td>Comércio (qualquer pessoa)</td><td>3 semanas (Lei 10.101/2000)</td></tr>
    <tr><td>Empregadas</td><td>2 semanas (revezamento quinzenal, art. 386 da CLT)</td></tr>
    <tr><td>Demais casos</td><td>4 semanas (preferencial)</td></tr>
    <tr><td>ACT/CCT vigente com domingo igual para homens e mulheres</td><td>o intervalo da convenção (o limite do comércio continua valendo)</td></tr>
  </tbody>
</table>
<p>Com o sexo <strong>Não informado</strong>, a regra das empregadas não é aplicada, e a pendência <em>“Sexo não consta no relatório; informe para avaliar regras específicas de repouso aos domingos.”</em> aparece nos importados. Mais em ${ver("folgas/domingo-lei", "Domingo de repouso previsto em lei")}.</p>

<h3>Preencher sexos por nome</h3>
<p>Nas importações da Domínio e da SCI, o sexo pode ser sugerido pelo prenome, com base em uma base local de nomes (IBGE, Censo 2022). A sugestão só é feita quando o prenome tem pelo menos <strong>99% de predominância</strong> e mil registros na base; nomes ambíguos ficam <em>Não informado</em>. O cartão mostra <em>Preenchido automaticamente</em> e a prévia indica a porcentagem.</p>
${fig("lista", "Lista de colaboradores.")}
${legenda([
  "<strong>Preencher sexos por nome nos importados:</strong> aplica a sugestão também a quem já foi importado. Escolhas feitas manualmente são preservadas.",
  "Primeiro cartão da lista.",
])}
${atencao("A porcentagem descreve a base histórica de nomes, não a pessoa. Confira cada estimativa com o cadastro da folha.")}

<h2>Admissão</h2>
<p>A data de admissão fica no horário individual, no campo <strong>Admissão considerada na escala</strong> (nos importados da Domínio, vem do relatório).</p>
<ul>
  <li>Na escala mensal dinâmica, os dias antes da admissão aparecem como <strong>NC — anterior à admissão (não é folga)</strong>: a pessoa não é escalada e esses dias não contam como folga.</li>
  <li>No padrão fixo, a admissão não altera o padrão.</li>
  <li>Uma data inválida gera a pendência <em>“Confira a data de admissão, que está ausente ou inválida.”</em></li>
</ul>
${dica("Para quem foi cadastrado manualmente e foi admitido no meio do mês, clique em <em>Definir horário individual por dia</em> e preencha a admissão.")}`,

  funcoes: `
<p>O campo <strong>Cargo / função</strong> é a função principal de cada pessoa. Ele organiza a equipe na cobertura mínima, na análise da proposta e nos relatórios agrupados por função.</p>

${fig("cartao", "O campo Cargo / função (3) no cartão do colaborador.")}

<h2>Como os nomes das funções são comparados</h2>
<p>Maiúsculas, acentos e espaços extras não importam: “Atendente”, “ATENDENTE” e “atendente ” são a mesma função. Já “Atendente” e “Atendente de caixa” são funções diferentes. Padronize os nomes para que a cobertura some as pessoas certas.</p>
${dica("Ao importar da Domínio ou da SCI, os cargos vêm do relatório, às vezes longos (“MOTORISTA DE CAMINHAO/OPERADOR DE DESCARGA”). Se a operação trata cargos diferentes como a mesma função, unifique o nome no cartão de cada pessoa.")}

<h2>Funções habilitadas para cobertura</h2>
<p>Algumas pessoas conseguem cobrir outra função, como o caixa que também atende no balcão. Abra <strong>Funções habilitadas para cobertura</strong> no cartão e marque as funções adicionais.</p>
${fig("funcoes-habilitadas", "Atendente habilitada também como Padeiro.")}
${legenda([
  "<strong>Funções habilitadas para cobertura</strong> (opcional).",
  "<strong>Funções adicionais:</strong> a lista traz as funções dos demais colaboradores. A função principal já está habilitada.",
])}
<ul>
  <li>A lista só mostra funções que já existem no cadastro. Se aparecer <em>“Cadastre outros cargos nos colaboradores para disponibilizar funções adicionais.”</em>, ainda não há outra função cadastrada.</li>
  <li>Com várias funções, use <em>Selecionar todos</em> e <em>Remover seleção</em>.</li>
  <li>A pessoa pode ser realocada para uma função habilitada no dia, sem contar em duas funções ao mesmo tempo.</li>
</ul>

<h2>Onde as funções habilitadas são usadas</h2>
<ul>
  <li><strong>Proposta 5×2:</strong> o remanejamento de habilitados pode mover uma pessoa para outra função para fechar a cobertura. Veja ${ver("proposta/habilitados", "Remanejamento de habilitados")}.</li>
  <li><strong>Busca de ajustes de cobertura:</strong> considera as funções habilitadas nas sugestões.</li>
</ul>
${atencao("Habilitar é dizer que a pessoa <em>pode</em> exercer a função. Confira se o cargo, o salário e as atribuições do contrato permitem esse remanejamento.")}`,

  restricoes: `
<p>As <strong>restrições individuais</strong> registram o que vale só para uma pessoa: férias, afastamentos, dias em que não pode trabalhar, folgas fixas e janelas de horário. Elas valem na escala atual e na proposta 5×2, nas datas correspondentes.</p>

<h2>Onde informar</h2>
<p>No cartão do colaborador, abra <strong>Restrições individuais</strong>. O título mostra quantas condições estão cadastradas.</p>
${fig("restricoes", "Restrições de uma colaboradora: férias, folga às quartas e janela no sábado.")}
${legenda([
  "<strong>Restrições individuais</strong> · 3 condição(ões).",
  "<strong>Férias, afastamentos e bloqueios por período:</strong> escolha o tipo, as datas <em>De</em> e <em>Até</em> e clique em <em>Adicionar período</em>.",
  "Períodos cadastrados, com <em>Remover</em>.",
  "<strong>Dias da semana indisponíveis.</strong>",
  "<strong>Folgas obrigatórias toda semana.</strong>",
  "<strong>Horários permitidos:</strong> janelas cadastradas por dia, com <em>Remover</em>.",
  "<strong>Replicar estas restrições para outros colaboradores.</strong>",
])}

<h2>Os quatro tipos de restrição</h2>
<h3>Férias, afastamentos e bloqueios por período</h3>
<ul>
  <li>Tipos: <strong>Férias</strong>, <strong>Afastamento</strong>, <strong>Indisponibilidade</strong> e <strong>Folga obrigatória</strong>.</li>
  <li>As datas incluem o primeiro e o último dia. Um plantão iniciado na véspera que avance sobre o período também é bloqueado.</li>
  <li>Na grade, os dias aparecem como <strong>VA — Férias</strong>, <strong>AF — Afastamento</strong> ou <strong>I — Indisponível</strong>.</li>
  <li>Férias e afastamento retiram da meta só as horas que estavam previstas no período, sem compensação automática. Não há cálculo de remuneração.</li>
  <li>Férias e afastamento não podem se sobrepor: <em>“Férias e afastamento não podem ocupar o mesmo período. Revise as datas sobrepostas.”</em></li>
</ul>
${atencao("Não registre o motivo de saúde de um afastamento nem outros detalhes pessoais. Para a escala, basta o período.")}

<h3>Dias da semana indisponíveis</h3>
<p>A pessoa não é escalada nesses dias. A indisponibilidade não gera abono de horas: a carga semanal é distribuída nos demais dias.</p>

<h3>Folgas obrigatórias toda semana</h3>
<p>Dias de folga fixa, usados antes de distribuir as demais folgas. Se as condições exigirem mais dias sem trabalho do que o modelo permite, a escala aponta o conflito.</p>

<h3>Horários permitidos</h3>
<p>Uma janela por dia da semana (<em>A partir de</em> e <em>Até</em>). Cadastrar de novo o mesmo dia substitui a janela anterior. O trabalho fica limitado à interseção com o expediente, sem ampliar a saída nem mover o intervalo. Janela que termina depois da meia-noite aparece como <em>(saída no dia seguinte)</em>. Dias sem janela mantêm o horário configurado.</p>

<h2>Replicar para outros colaboradores</h2>
<p>Quando várias pessoas têm a mesma condição, por exemplo a mesma folga fixa ou férias coletivas, cadastre em uma e use <strong>Replicar estas restrições para outros colaboradores</strong>.</p>
${fig("replicar-restricoes", "Janela Replicar restrições.")}
<ol class="ajuda-passos">
  <li>Em <strong>O que copiar</strong>, escolha as partes: períodos, dias indisponíveis, folgas obrigatórias e horários permitidos.</li>
  <li>Em <strong>Como aplicar</strong>, escolha <em>Acrescentar às restrições que cada um já tem</em> ou <em>Substituir as partes escolhidas</em>.</li>
  <li>Em <strong>Para quem</strong>, marque as pessoas (há <em>Selecionar todos</em>) e clique em <strong>Replicar</strong>.</li>
</ol>
<p>Quem ficaria com restrições inválidas (por exemplo, férias sobre um afastamento) não é alterado, e a mensagem explica o motivo.</p>

<h2>No padrão fixo</h2>
<p>As restrições semanais (dias indisponíveis, folgas obrigatórias e horários permitidos) valem normalmente. Férias e afastamentos que alcançam a semana de referência deixam a pessoa ausente nesses dias da semana em todo o padrão; os demais períodos não alteram o padrão e aparecem como aviso nos pontos de atenção. Veja ${ver("periodo/data-referencia", "Data de referência (padrão fixo)")}.</p>`,
};
