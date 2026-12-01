// Conteúdo do módulo "Primeiros passos" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/primeiros-passos/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

export const PAGINAS = {
  "o-que-e": `
<p>O <strong>Reescala</strong> é a plataforma da Fintria para calcular, conferir e elaborar escalas de trabalho. Ele foi criado para escritórios de contabilidade e departamentos pessoais que precisam adequar as empresas atendidas à <strong>Emenda Constitucional nº 141/2026</strong>, que encerra a escala 6×1: a jornada semanal cai para <strong>42 horas a partir de 16/12/2026</strong> e para <strong>40 horas a partir de 16/12/2027</strong>.</p>
<p>Você informa como a empresa funciona hoje (escala 6×1, equipe, horários, folgas e cobertura) e o sistema monta uma <strong>proposta 5×2</strong> que respeita a lei, compara as duas escalas e gera os documentos para a mudança.</p>

<h2>Quem usa</h2>
<ul>
  <li><strong>Gerente do escritório:</strong> cadastra as empresas atendidas, convida e gerencia os usuários e também monta as escalas.</li>
  <li><strong>Operador:</strong> preenche e gera as escalas das empresas liberadas para ele.</li>
</ul>
<p>O papel aparece no menu lateral, logo abaixo do seu nome.</p>

<h2>Como o trabalho é organizado</h2>
<p>Cada <strong>empresa</strong> pode ter vários <strong>preenchimentos</strong>: um preenchimento é um planejamento completo (equipe, horários, regras e escala gerada), salvo com um nome, como “Escala de janeiro” ou “Simulação com dois novos atendentes”.</p>
${fig("visao-geral", "Tela de preenchimento com uma empresa aberta.")}
${legenda([
  "<strong>Empresa aberta:</strong> a empresa em que você está trabalhando agora.",
  "<strong>Barra de etapas:</strong> as oito etapas do preenchimento. Clique em qualquer uma para ir até ela.",
  "<strong>Conteúdo da etapa:</strong> os campos da etapa atual. No fim de cada etapa há botões para voltar e avançar.",
])}

<h2>O caminho, do início ao fim</h2>
<ol class="ajuda-passos">
  <li><strong>Abra a empresa.</strong> No menu <em>Empresas</em>, escolha a empresa e abra um preenchimento existente ou comece um novo.</li>
  <li><strong>Descreva a situação atual (etapas 1 a 7).</strong> Período e colaboradores, tipo de escala e ACT/CCT, feriados, jornada e funcionamento, folgas, cobertura mínima e as regras da Emenda Constitucional. Preencha tudo como a empresa funciona <em>hoje</em>.</li>
  <li><strong>Gere e compare (etapa 8).</strong> Em <em>Conversão e comparação</em>, escolha o mês da proposta e as opções e clique em <em>Gerar proposta 5×2 e comparar</em>. O sistema mostra a escala proposta, a cobertura, os pontos de atenção e a análise de horas.</li>
  <li><strong>Ajuste.</strong> Edite dias diretamente na grade, use a busca de ajustes de cobertura e, se faltar gente, simule contratações.</li>
  <li><strong>Exporte.</strong> Baixe os PDFs da escala, o resumo para o empregador, o quadro de horário e os termos aditivos.</li>
  <li><strong>Salve.</strong> Use <em>Salvar preenchimento</em> para guardar o trabalho no servidor e deixá-lo disponível para a equipe.</li>
</ol>
${fig("etapas", "As oito etapas do preenchimento. A etapa atual fica destacada em verde.")}

<h2>Palavras que você vai encontrar</h2>
<dl class="ajuda-glossario">
  <dt>Preenchimento</dt><dd>Um planejamento salvo de uma empresa. Uma empresa pode ter vários.</dd>
  <dt>Escala atual</dt><dd>A escala 6×1 que a empresa pratica hoje, montada a partir do que você informa.</dd>
  <dt>Proposta 5×2</dt><dd>A nova escala sugerida pelo sistema, com duas folgas por semana e a carga da fase legal.</dd>
  <dt>Fase</dt><dd>O limite semanal em vigor na data: 42h (a partir de 16/12/2026) ou 40h (a partir de 16/12/2027).</dd>
  <dt>Cobertura</dt><dd>O mínimo de pessoas por função e horário para a operação funcionar.</dd>
  <dt>ACT/CCT</dt><dd>Acordo ou convenção coletiva. Pode autorizar condições como compensação diária ou intervalo reduzido.</dd>
  <dt>Pendência</dt><dd>Algo que precisa ser corrigido ou confirmado antes de usar a escala. O sistema indica onde está.</dd>
</dl>

${atencao("O Reescala é uma ferramenta de apoio. Ele não presta assessoria jurídica nem contábil. Confira sempre as escalas e os documentos gerados com a convenção ou o acordo coletivo da categoria antes de entregar ou colher assinaturas.")}

<h2>Próximos passos</h2>
<ul>
  <li>${ver("primeiros-passos/acesso", "Acesso, login e senha")}</li>
  <li>${ver("primeiros-passos/navegacao", "Menu lateral, etapas e tema")}</li>
  <li>${ver("primeiros-passos/tutorial", "Tutorial guiado")}</li>
</ul>`,

  acesso: `
<p>Cada pessoa tem o próprio acesso ao Reescala, com e-mail e senha. O acesso é pessoal e intransferível: tudo o que é feito com a sua conta fica registrado em seu nome.</p>

<h2>Primeiro acesso: criar a senha</h2>
<p>Quando o gerente do escritório cadastra você, o Reescala envia um <strong>convite por e-mail</strong>. O link abre a página <em>Bem-vindo ao Reescala</em>, onde você cria a sua senha.</p>
${fig("convite-criar-senha", "Página aberta pelo link do convite.")}
${legenda([
  "Confirma o escritório para o qual você foi convidado.",
  "Digite a senha. Use <em>Mostrar</em> para conferir o que digitou.",
  "As regras ficam verdes à medida que são cumpridas: pelo menos 8 caracteres, uma letra e um número.",
  "Repita a mesma senha.",
  "Clique para criar a senha. Em seguida, entre com o seu e-mail e a nova senha.",
])}
${dica("Não recebeu o convite? Confira a caixa de spam. Se o link tiver expirado, peça ao gerente do escritório para enviar um novo convite.")}

<h2>Entrar no sistema</h2>
<ol class="ajuda-passos">
  <li>Acesse o endereço do Reescala. Se você não estiver conectado, a página de login abre automaticamente.</li>
  <li>Informe o e-mail e a senha e clique em <strong>Entrar</strong>.</li>
  <li>No primeiro acesso, leia e aceite os Termos de Uso (veja ${ver("primeiros-passos/termos", "Termos de Uso e privacidade")}).</li>
</ol>
${fig("login", "Página de login.")}
${legenda([
  "<strong>E-mail</strong> cadastrado pelo escritório.",
  "<strong>Senha</strong>.",
  "<strong>Entrar</strong>.",
  "<strong>Esqueci minha senha:</strong> envia um link para criar uma nova senha.",
  "<strong>Ainda não conhece o Reescala?</strong> Abre a página de apresentação do sistema.",
  "Links para a Fintria e os Termos de Uso, e a opção de <strong>tema escuro</strong>.",
])}
${atencao("Depois de várias tentativas com a senha errada, o acesso fica bloqueado por 15 minutos. Aguarde e tente de novo, ou use <em>Esqueci minha senha</em>.")}

<h2>Quanto tempo a sessão dura</h2>
<p>A sessão vale por até <strong>12 horas</strong>. Quando ela termina, o sistema volta para o login com o aviso <em>“Sua sessão expirou. Entre novamente.”</em> Depois de entrar, você volta para a mesma página em que estava.</p>
${fig("sessao-expirada", "Aviso de sessão expirada na página de login.")}
<ul>
  <li><strong>Sair</strong> (no fim do menu lateral) encerra a sessão em todas as abas abertas deste navegador.</li>
  <li>Se a conexão cair, o sistema avisa que não conseguiu verificar o acesso e tenta de novo. A sessão não é encerrada e os dados da tela são preservados.</li>
</ul>

<h2>Esqueci minha senha</h2>
<ol class="ajuda-passos">
  <li>Na página de login, clique em <strong>Esqueci minha senha</strong>.</li>
  <li>Informe o e-mail usado no Reescala e clique em <strong>Enviar link</strong>.</li>
  <li>Abra o e-mail recebido e clique no link. Ele vale por <strong>30 minutos</strong>.</li>
  <li>Crie a nova senha (mesmas regras do primeiro acesso) e clique em <strong>Salvar nova senha</strong>.</li>
</ol>
${fig("esqueci-senha", "Pedido de link para criar uma nova senha.")}
${legenda([
  "E-mail usado no Reescala.",
  "Confirmação do envio. Por segurança, a resposta é a mesma exista ou não uma conta com esse e-mail.",
  "Volta para o login.",
])}
${dica("Ao criar a nova senha, as sessões abertas com a senha anterior são encerradas e você recebe um e-mail de confirmação. Se não pediu a troca, avise o gerente do escritório.")}

<h2>Minha conta: nome, e-mail e senha</h2>
<p>Clique no <strong>seu nome</strong>, no alto do menu lateral (ícone ⚙), para abrir <em>Minha conta</em>.</p>
${fig("minha-conta", "Janela Minha conta.")}
${legenda([
  "<strong>Dados pessoais:</strong> altere o nome exibido e clique em <em>Salvar nome</em>.",
  "<strong>E-mail de acesso:</strong> clique em <em>Alterar e-mail</em>, informe o novo endereço e a senha atual. Enviamos um link ao novo endereço; até você confirmar (em 24 horas), o e-mail atual continua valendo para entrar.",
  "<strong>Alterar senha:</strong> informe a senha atual e a nova duas vezes. As sessões abertas em outros aparelhos são encerradas; você continua conectado no aparelho atual.",
])}`,

  termos: `
<p>Antes de usar o Reescala, cada usuário lê e aceita os <strong>Termos de Uso e a Política de Privacidade (LGPD)</strong>. O aceite é pedido no primeiro acesso e de novo sempre que uma nova versão for publicada.</p>

<h2>O aceite no primeiro acesso</h2>
${fig("aceite-termos", "Janela de aceite exibida no primeiro acesso.")}
${legenda([
  "<strong>Resumo</strong> dos pontos principais: ferramenta de apoio, responsabilidade do usuário, termos aditivos, limitação de responsabilidade, dados pessoais (LGPD) e registro do aceite.",
  "Abre o texto completo em uma nova aba, com a versão em vigor.",
  "Marque <strong>Li e aceito</strong> para liberar o botão de aceite.",
  "<strong>Aceitar e continuar</strong> registra o aceite e abre o sistema.",
  "<strong>Sair</strong> encerra a sessão sem aceitar.",
])}
<p>A janela não fecha sem uma das duas escolhas: para usar o sistema é preciso aceitar. Ficam registrados a versão aceita, a data e a hora e o navegador usado.</p>

<h2>Pontos importantes</h2>
<ul>
  <li><strong>Ferramenta de apoio:</strong> o Reescala apoia o cálculo e a elaboração de escalas, mas não presta assessoria jurídica nem contábil.</li>
  <li><strong>Conferência:</strong> o escritório confere os dados que cadastra e as escalas, os relatórios e os termos aditivos gerados, e os adequa à convenção coletiva e à situação de cada cliente antes de entregar ou colher assinaturas.</li>
  <li><strong>Termos aditivos</strong> são modelos de referência e precisam de revisão jurídica.</li>
  <li><strong>Dados pessoais:</strong> os dados dos colaboradores são tratados só para prestar o serviço, conforme as instruções do escritório.</li>
</ul>
${atencao("Não cadastre dados sensíveis, como o motivo de saúde de um afastamento. Para a escala, basta informar o período em que a pessoa estará ausente.")}

<h2>Onde consultar a qualquer momento</h2>
<p>Os termos ficam disponíveis, antes e depois do login, na página <a href="/termos" target="_blank" rel="noopener">/termos</a>. Há links no rodapé da página de login, no rodapé do sistema e na página de apresentação.</p>
${fig("termos-pagina", "Página pública dos Termos de Uso e Privacidade.")}
${legenda([
  "Data da versão em vigor.",
  "Índice: Termos de Uso e Privacidade (LGPD).",
  "Volta ao sistema.",
])}`,

  navegacao: `
<h2>Menu lateral</h2>
<p>O menu lateral fica à esquerda em todas as telas do sistema.</p>
<div class="ajuda-lado-a-lado">
  ${fig("menu-lateral", "Menu lateral de um gerente.")}
  ${legenda([
    "<strong>Recolher menu:</strong> deixa só os ícones, para ganhar espaço na tela.",
    "<strong>Seu nome</strong> e o seu papel (Gerente ou Operador). Clique no nome para abrir <em>Minha conta</em>.",
    "<strong>Empresas:</strong> lista das empresas atendidas e dos seus preenchimentos.",
    "<strong>Gerar escala:</strong> a tela de preenchimento da empresa aberta.",
    "<strong>Usuários:</strong> convidar e gerenciar a equipe (só para gerentes).",
    "<strong>Central de Soluções:</strong> esta documentação, em uma nova aba.",
    "<strong>Tema escuro:</strong> alterna entre tema claro e escuro.",
    "<strong>Sair:</strong> encerra a sessão.",
  ])}
</div>
${fig("menu-recolhido", "Menu recolhido: só os ícones. Passe o mouse sobre um ícone para ver o nome.")}
<p>O sistema lembra, neste navegador, se o menu estava recolhido ou aberto.</p>

<h2>Tela Empresas</h2>
<p>É a tela inicial. Cada cartão mostra uma empresa com o CNPJ, a quantidade de preenchimentos e de colaboradores, a data da última atualização e quem salvou por último.</p>
${fig("empresas", "Tela Empresas.")}
${legenda([
  "<strong>Buscar empresa</strong> pela razão social ou pelo CNPJ.",
  "<strong>Nova empresa:</strong> cadastra uma empresa (razão social e CNPJ). Ao lado, <em>Marca do escritório</em> define o logotipo usado nos relatórios em PDF.",
  "<strong>Cartão da empresa:</strong> clique para ver os preenchimentos e abrir um deles. Use <em>Cartões</em> ou <em>Lista</em> para mudar a visualização.",
])}

<h2>Cabeçalho</h2>
<ul>
  <li><strong>Empresa aberta:</strong> nome e CNPJ da empresa em que você está trabalhando.</li>
  <li><strong>Empresa atual e Preenchimentos:</strong> troca de empresa ou abre outro preenchimento (veja ${ver("primeiros-passos/dados-salvos", "Onde os dados ficam salvos")}).</li>
  <li><strong>Tutorial guiado:</strong> percorre as etapas explicando cada uma (veja ${ver("primeiros-passos/tutorial", "Tutorial guiado")}).</li>
</ul>

<h2>Etapas do preenchimento</h2>
<p>O preenchimento tem oito etapas: <strong>Configuração, Tipo de escala, Feriados, Jornada, Folgas, Cobertura, Emenda Constitucional</strong> e <strong>Conversão e comparação</strong>. A barra de etapas fica sempre visível no alto. Clique em qualquer etapa para ir direto a ela, ou use as setas do teclado com a barra em foco.</p>
${fig("etapas", "Barra de etapas. Abaixo dela, o texto “Etapa 1 de 8” indica onde você está.")}
<p>No fim de cada etapa, os botões levam à etapa anterior e à próxima:</p>
${fig("voltar-avancar", "Botões no fim da etapa Jornada.")}
${legenda(["<strong>Voltar</strong>, com o nome da etapa anterior.", "<strong>Avançar</strong>, com o nome da próxima etapa."])}
${dica("No modelo <em>padrão fixo</em> (escolhido na etapa Configuração), a etapa Feriados não aparece, porque o padrão se repete por dia da semana e não por data.")}
<p>Quando falta algo em uma etapa, um aviso de pendências aparece logo abaixo do título dela, e um ponto ao lado do nome na barra indica a etapa com pendência. O botão do aviso leva direto ao campo que precisa de atenção.</p>

<h2>Tema claro e escuro</h2>
<p>Use <strong>Tema escuro</strong> no menu lateral (ou no rodapé da página de login). A escolha fica guardada neste navegador.</p>
${fig("tema-escuro", "Sistema no tema escuro.")}

<h2>No celular</h2>
<p>Em telas pequenas, o menu fica no alto da página e o conteúdo se ajusta à largura. Para trabalhar com grades grandes, como a escala do mês, prefira um computador ou um tablet na horizontal.</p>
<div class="ajuda-figura-estreita">${fig("celular", "Tela Empresas no celular.")}</div>`,

  tutorial: `
<p>O <strong>tutorial guiado</strong> percorre o preenchimento destacando cada parte da tela e explicando o que informar. É uma boa forma de conhecer o sistema ou de relembrar uma etapa.</p>

<h2>Como abrir</h2>
<p>Clique em <strong>Tutorial guiado</strong>, no cabeçalho da tela de preenchimento.</p>
${fig("tutorial-botao", "Botão Tutorial guiado no cabeçalho.")}

<h2>O cartão do tutorial</h2>
${fig("tutorial-cartao", "Primeira etapa do tutorial.")}
${legenda([
  "<strong>Contador:</strong> em qual etapa do tutorial você está.",
  "<strong>Cabeçalho:</strong> arraste para mover o cartão, se ele estiver cobrindo algo que você quer ver. Com o cabeçalho em foco, as setas do teclado também movem o cartão.",
  "<strong>Fechar:</strong> encerra o tutorial a qualquer momento.",
  "<strong>Explicação</strong> da parte destacada.",
  "<strong>Anterior:</strong> volta uma etapa.",
  "<strong>Próxima:</strong> avança. Na última etapa, o botão vira <em>Concluir tutorial</em>.",
  "<strong>Destaque:</strong> a parte da tela explicada agora. O restante fica escurecido.",
])}

<h2>As etapas do tutorial</h2>
<table class="ajuda-tabela">
  <thead><tr><th>#</th><th>Etapa</th><th>O que é explicado</th></tr></thead>
  <tbody>
    <tr><td>1</td><td>Escolha o período e o modelo</td><td>Mês e ano da escala atual; escala mensal dinâmica ou padrão fixo.</td></tr>
    <tr><td>2</td><td>Cadastre os colaboradores</td><td>Cadastro manual, planilha CSV, Domínio ou SCI; carga, sexo, admissão, funções habilitadas e restrições.</td></tr>
    <tr><td>3</td><td>Tipo de escala e compensação</td><td>Escala 6×1 e condições do ACT/CCT ou do acordo individual.</td></tr>
    <tr><td>4</td><td>Confira os feriados</td><td>Feriados do período, feriados locais e quais serão trabalhados.</td></tr>
    <tr><td>5</td><td>Funcionamento e horários</td><td>Horário de funcionamento, horários por dia, turnos e jornadas noturnas.</td></tr>
    <tr><td>6</td><td>Atividades fora do horário</td><td>Minutos antes da abertura e depois do fechamento, por colaborador.</td></tr>
    <tr><td>7</td><td>Janelas de início do almoço</td><td>Entre que horários o almoço pode começar.</td></tr>
    <tr><td>8</td><td>Organize as folgas</td><td>Modelo de folgas, dias permitidos e o domingo de repouso previsto em lei.</td></tr>
    <tr><td>9</td><td>Cobertura operacional</td><td>Mínimo de pessoas por função, horário e dia.</td></tr>
    <tr><td>10</td><td>Regras da EC 141</td><td>Fases de 42h e 40h, decisões e prazos; pendências.</td></tr>
    <tr><td>11</td><td>Opções da proposta 5×2</td><td>Mês, fase, distribuição das folgas, folga consecutiva, carga diária e prioridade.</td></tr>
    <tr><td>12</td><td>Gere, ajuste e exporte</td><td>Gerar e comparar, buscar ajustes, editar a grade, simular contratações e baixar documentos.</td></tr>
  </tbody>
</table>
<p>No modelo <em>padrão fixo</em>, o tutorial tem 11 etapas: a de feriados é omitida e os textos se ajustam ao padrão semanal.</p>
${fig("tutorial-ultima-etapa", "Última etapa do tutorial, com o botão Concluir tutorial.")}

<h2>Atalhos de teclado</h2>
<ul>
  <li><kbd>Esc</kbd> encerra o tutorial.</li>
  <li><kbd>Tab</kbd> percorre os botões do cartão.</li>
  <li>Setas do teclado movem o cartão quando o cabeçalho está em foco.</li>
</ul>
${dica("O tutorial só mostra e explica: ele não altera nenhum dado nem a escala gerada. Ao encerrar, você volta para a etapa em que estava.")}`,

  "dados-salvos": `
<p>O Reescala guarda o seu trabalho em dois lugares: uma <strong>cópia automática neste navegador</strong> e os <strong>preenchimentos salvos no servidor</strong>, compartilhados com a equipe do escritório.</p>

<h2>Cópia automática no navegador</h2>
<p>Tudo o que você digita fica guardado neste navegador na hora, sem precisar clicar em nada. Se você atualizar a página (F5) ou fechar a aba, ao voltar a mesma empresa e o mesmo preenchimento continuam abertos, com as suas alterações.</p>
${atencao("A cópia automática fica <strong>só neste navegador e neste computador</strong>. Outras pessoas da equipe, e você mesmo em outro computador, só veem o que foi salvo no servidor com <em>Salvar preenchimento</em>.")}

<h2>Salvar no servidor</h2>
<p>O botão <strong>Salvar preenchimento</strong> fica no canto inferior direito da tela de preenchimento.</p>
${fig("botao-salvar", "Botão Salvar preenchimento no canto da tela.")}
<p>Ele abre o painel de salvamento:</p>
${fig("painel-salvar", "Painel de salvamento aberto.")}
${legenda([
  "<strong>Empresa atual</strong> e o escritório a que ela pertence.",
  "<strong>Trocar empresa ou abrir preenchimento:</strong> abre a janela de seleção.",
  "<strong>Nome do preenchimento:</strong> como ele aparece na lista da empresa (por exemplo, “Escala de janeiro”).",
  "<strong>Salvar preenchimento:</strong> envia as alterações ao servidor e cria uma nova revisão.",
  "<strong>Salvar uma cópia:</strong> cria outro preenchimento na mesma empresa e mantém o original intacto. Útil para simular alternativas.",
  "Recolhe o painel.",
])}
<p>Abaixo dos botões, uma mensagem mostra a situação: por exemplo, <em>“Alterações neste navegador. Use Salvar preenchimento para compartilhá-las com a equipe.”</em></p>
${dica("Se outra pessoa salvou o mesmo preenchimento depois que você o abriu, o sistema avisa e não sobrescreve o trabalho dela. Os seus dados continuam neste navegador: abra a versão atual ou use <em>Salvar uma cópia</em>.")}

<h2>Abrir ou trocar de preenchimento</h2>
<p>Há dois caminhos:</p>
<h3>Pelo cabeçalho</h3>
<p>Clique em <strong>Empresa atual e Preenchimentos</strong>.</p>
${fig("abrir-preenchimento", "Janela Empresa atual e Preenchimentos.")}
${legenda([
  "Escolha a <strong>empresa</strong>. Você pode buscar pela razão social ou pelo CNPJ.",
  "Escolha o <strong>preenchimento</strong> (com a revisão) ou comece um novo. O botão abaixo exclui o preenchimento selecionado, depois de pedir confirmação.",
  "<strong>Recuperação e importação de dados:</strong> recupera a cópia local anterior ou importa dados antigos deste navegador para a empresa aberta. Nada é enviado ao servidor automaticamente.",
  "<strong>Abrir preenchimento</strong> (ou <em>Usar esta empresa</em>, para começar um novo).",
])}
<h3>Pela tela Empresas</h3>
<p>No menu <strong>Empresas</strong>, clique no cartão da empresa. A lista mostra cada preenchimento com a revisão e a data da última atualização.</p>
${fig("empresa-preenchimentos", "Preenchimentos de uma empresa.")}
${legenda(["Preenchimentos salvos desta empresa.", "<strong>Abrir</strong> (ou <em>Continuar</em>, se ele já estiver aberto neste navegador)."])}

<h2>Perguntas comuns</h2>
<dl class="ajuda-glossario">
  <dt>Atualizei a página (F5). Perdi alguma coisa?</dt>
  <dd>Não. A empresa e o preenchimento continuam abertos com a cópia deste navegador. Se o navegador estiver sem espaço para a cópia, o sistema reabre a última versão salva no servidor; por isso, salve com frequência.</dd>
  <dt>Troquei de computador e não encontro as alterações.</dt>
  <dd>Somente o que foi salvo com <em>Salvar preenchimento</em> fica disponível em outros computadores. Volte ao computador anterior e salve.</dd>
  <dt>Duas pessoas podem trabalhar na mesma empresa?</dt>
  <dd>Sim. Cada uma vê os preenchimentos salvos da empresa. Para trabalhar ao mesmo tempo, use preenchimentos diferentes (por exemplo, com <em>Salvar uma cópia</em>).</dd>
  <dt>Vejo o botão “Limpar dados salvos”.</dt>
  <dd>Esse botão só aparece quando o sistema funciona sem servidor, guardando os dados apenas no navegador. Ele apaga o preenchimento deste navegador; use-o com cuidado.</dd>
</dl>

<h2>Boas práticas</h2>
<ul class="ajuda-checklist">
  <li>Dê nomes claros aos preenchimentos, com o mês ou o objetivo da simulação.</li>
  <li>Salve ao terminar cada etapa importante e sempre depois de gerar a proposta.</li>
  <li>Use <em>Salvar uma cópia</em> para comparar alternativas sem perder a versão original.</li>
  <li>Confira a <em>Empresa aberta</em> no cabeçalho antes de editar.</li>
</ul>`,
};
