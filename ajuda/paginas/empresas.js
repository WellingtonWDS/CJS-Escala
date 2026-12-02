// Conteúdo do módulo "Empresas e usuários" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/empresas/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

export const PAGINAS = {
  cadastrar: `
<p>Cada cliente do escritório é cadastrado no Reescala como uma <strong>empresa</strong>, identificada pela razão social e pelo CNPJ. É dentro da empresa que ficam os preenchimentos (as escalas) e os diagnósticos. A tela <strong>Empresas</strong>, no menu lateral, é o ponto de partida.</p>

<h2>A tela Empresas</h2>
${fig("lista", "Tela Empresas vista por um gerente.")}
${legenda([
  "<strong>Uso do plano:</strong> quantas empresas o escritório já usou no ciclo e quando o ciclo renova. A linha fica em destaque quando o uso chega a 80% do limite.",
  "<strong>Marca do escritório:</strong> logomarca, nome e cores usados nos relatórios em PDF (veja abaixo).",
  "<strong>+ Nova empresa:</strong> abre o cadastro de uma empresa.",
  "<strong>Buscar empresa:</strong> filtra pela razão social (sem diferenciar acentos) ou pelos números do CNPJ.",
  "<strong>Cartões ou Lista:</strong> muda a visualização. A escolha fica guardada neste navegador para o seu usuário.",
  "<strong>Cartão da empresa:</strong> CNPJ, quantidade de preenchimentos e de colaboradores, data da última atualização e quem salvou por último. O selo <em>Escala gerada</em> indica que o último preenchimento salvo já tem a proposta gerada; <em>Aberta agora</em> indica a empresa aberta neste navegador.",
  "<strong>Empresa arquivada:</strong> aparece com o selo <em>Arquivada</em> e fica somente para consulta.",
])}
${fig("visao-lista", "Visualização em lista: as mesmas informações em linhas, útil quando há muitas empresas.")}
<p>Os botões <em>Marca do escritório</em> e <em>+ Nova empresa</em> só aparecem para quem pode cadastrar empresas (gerentes). O operador vê apenas as empresas liberadas para ele; se ainda não houver nenhuma, a tela mostra <em>“Nenhuma empresa disponível. Peça ao gerente do escritório para cadastrar a empresa ou liberar o seu acesso.”</em></p>

<h2>Cadastrar uma nova empresa</h2>
<ol class="ajuda-passos">
  <li>Na tela Empresas, clique em <strong>+ Nova empresa</strong>. Se ainda não houver nenhuma empresa, use <em>Cadastrar nova empresa</em> no centro da tela.</li>
  <li>Informe a <strong>razão social</strong> (até 160 caracteres) e o <strong>CNPJ</strong>. Pode digitar só os números; o sistema confere os dígitos verificadores.</li>
  <li>Confira o aviso de vagas do plano, logo abaixo dos campos.</li>
  <li>Clique em <strong>Cadastrar empresa</strong>. A empresa abre em seguida, pronta para o primeiro preenchimento.</li>
</ol>
${fig("nova-empresa", "Formulário de nova empresa.")}
${legenda([
  "<strong>Escritório</strong> ao qual a empresa pertence. Com um único escritório, ele já vem escolhido.",
  "<strong>Razão social.</strong>",
  "<strong>CNPJ</strong>, no formato 00.000.000/0000-00.",
  "<strong>Vagas livres no plano</strong> neste ciclo. Sem vaga, o aviso orienta arquivar uma empresa sem uso ou falar com a Fintria.",
  "<strong>Cadastrar empresa.</strong> <em>Cancelar</em> fecha o formulário sem salvar.",
])}
<p>A mensagem depois do cadastro indica o que aconteceu:</p>
<ul>
  <li><strong>Empresa cadastrada:</strong> a empresa foi criada.</li>
  <li><strong>Empresa já cadastrada:</strong> já existia uma empresa com esse CNPJ no escritório. Nada é duplicado; a empresa existente é aberta.</li>
  <li><strong>CNPJ vinculado à empresa existente:</strong> havia uma empresa antiga com a mesma razão social e sem CNPJ; o CNPJ foi gravado nela.</li>
</ul>
${atencao("Se aparecer <em>“Informe um CNPJ válido, incluindo os dígitos verificadores.”</em>, confira os dois últimos dígitos do CNPJ no cartão CNPJ da empresa.")}

<h2>Abrir uma empresa</h2>
<p>Clique no cartão da empresa. A página da empresa reúne tudo o que é dela:</p>
${fig("empresa-detalhe", "Página da empresa, vista por um gerente.")}
${legenda([
  "<strong>← Empresas:</strong> volta para a lista.",
  "Escritório, razão social, CNPJ e totais de preenchimentos e colaboradores.",
  `<strong>Preenchimentos</strong> salvos, com a revisão e a data. Clique em <em>Abrir</em> para trabalhar em um deles (veja ${ver("empresas/preenchimentos", "Preenchimentos e versões")}).`,
  "<strong>Novo preenchimento:</strong> começa uma escala em branco para esta empresa.",
  "<strong>Dados da empresa:</strong> razão social, CNPJ e escritório.",
  "<strong>Editar:</strong> altera a razão social e o CNPJ (gerentes).",
  "<strong>Arquivar empresa</strong> (gerentes).",
  `<strong>Diagnóstico:</strong> entrevista sobre a operação da empresa (gerentes; veja ${ver("empresas/diagnostico-empresa", "Diagnóstico da empresa")}).`,
])}
<p>Para o operador, a página mostra só os preenchimentos e os dados da empresa, sem os botões de edição, arquivamento e diagnóstico.</p>

<h2>Editar a razão social e o CNPJ</h2>
<p>Clique em <strong>Editar</strong> no quadro <em>Dados da empresa</em>, altere os campos e clique em <strong>Salvar alterações</strong>. Os preenchimentos e as permissões dos usuários são preservados.</p>
${fig("editar-empresa", "Edição dos dados de uma empresa já usada.")}
${legenda([
  "<strong>Razão social</strong>: pode ser corrigida a qualquer momento.",
  "<strong>CNPJ</strong>: fica bloqueado depois do primeiro uso.",
  "Aviso <em>“CNPJ travado após o primeiro uso. Somente o Admin pode alterá-lo.”</em>",
  "<strong>Salvar alterações.</strong>",
])}
<p>O CNPJ é <strong>travado após o primeiro uso</strong>, isto é, quando a empresa passa a ter um preenchimento salvo. Isso evita trocar um cliente por outro aproveitando a mesma vaga do plano. Se o CNPJ foi digitado errado, peça a correção ao administrador da plataforma (Fintria).</p>

<h2>Arquivar e reativar</h2>
<p>Arquive as empresas que o escritório não atende mais. Clique em <strong>Arquivar empresa</strong> e confirme:</p>
${fig("arquivar", "Confirmação do arquivamento.")}
<ul>
  <li>A empresa arquivada fica <strong>somente para visualização</strong>: ninguém pode alterar, gerar, salvar ou exportar os preenchimentos dela.</li>
  <li>No plano com limite de empresas, a vaga <strong>continua contando até o fim do ciclo</strong> e fica livre a partir da data de renovação.</li>
  <li>Para voltar a usar, abra a empresa e clique em <strong>Reativar empresa</strong>. Ela volta a ocupar uma vaga do plano.</li>
</ul>
${fig("empresa-arquivada", "Empresa arquivada.")}
${legenda([
  "Selo <em>Arquivada — somente visualização</em>.",
  "Os preenchimentos podem ser abertos com <strong>Consultar</strong>.",
  "<strong>Reativar empresa</strong> (gerentes).",
])}
<p>Ao consultar um preenchimento de empresa arquivada, uma faixa no alto da tela avisa <em>“Empresa arquivada — somente visualização.”</em> e o sistema não permite alterar, gerar, salvar nem exportar.</p>
${dica("Com a empresa aberta, o gerente também vê o uso do plano no painel <em>Salvar preenchimento</em>. Arquivar e reativar ficam sempre na página da empresa, na tela Empresas.")}

<h2>Trocar de empresa</h2>
<p>Há dois caminhos para trocar a empresa em que você está trabalhando:</p>
<ul>
  <li><strong>Menu Empresas:</strong> volte à lista e clique em outra empresa.</li>
  <li><strong>Cabeçalho:</strong> clique em <em>Empresa atual e Preenchimentos</em>, escolha a empresa e o preenchimento e clique em <em>Abrir preenchimento</em> (ou <em>Usar esta empresa</em>, para começar um novo).</li>
</ul>
${fig("trocar-empresa", "Escolha da empresa pelo cabeçalho.")}
${legenda([
  "Digite parte da razão social ou do CNPJ para filtrar.",
  "Clique na empresa desejada. Use as setas e <kbd>Enter</kbd> para escolher pelo teclado.",
])}
${atencao("Antes de trocar, o sistema pergunta se deseja continuar: as alterações ainda não salvas ficam apenas neste navegador. Para compartilhá-las com a equipe, cancele e use <em>Salvar preenchimento</em> primeiro. O nome da empresa aberta fica sempre no cabeçalho, em <em>Empresa aberta</em>.")}

<h2>Marca do escritório nos relatórios</h2>
<p>O gerente define, em <strong>Marca do escritório</strong>, a identidade usada no cabeçalho dos relatórios em PDF (escala, resumo para o empregador, diagnóstico).</p>
${fig("marca-escritorio", "Janela Marca do escritório.")}
<ul>
  <li><strong>Logomarca:</strong> PNG com fundo transparente (recomendado), JPG ou WebP, até <strong>2 MB</strong>. SVG e PDF não são aceitos. O ideal é uma logomarca horizontal, perto de 1200 × 400 px e com pelo menos 300 px de largura; a imagem é ajustada automaticamente.</li>
  <li><strong>Nome exibido</strong> no relatório (opcional).</li>
  <li><strong>Cor principal</strong> e <strong>cor de destaque</strong>, com a opção <em>Restaurar cores padrão</em>.</li>
</ul>
<p>Clique em <strong>Salvar marca</strong>. O rodapé dos relatórios indica que eles foram elaborados no Reescala.</p>`,

  preenchimentos: `
<p>Um <strong>preenchimento</strong> é um planejamento completo de uma empresa: período, equipe, horários, regras, a escala gerada e os ajustes feitos nela. Uma empresa pode ter vários, por exemplo um por mês ou um para cada alternativa estudada.</p>

<h2>A lista de preenchimentos</h2>
<p>Na tela <strong>Empresas</strong>, clique na empresa. O quadro <em>Preenchimentos</em> mostra os que foram salvos no servidor:</p>
${fig("preenchimentos", "Preenchimentos de uma empresa.")}
${legenda([
  "Nome do preenchimento, <strong>revisão</strong> e data da última atualização. <em>Aberto agora</em> indica o que está aberto neste navegador.",
  "<strong>Continuar</strong> volta para o preenchimento já aberto; nos demais o botão é <strong>Abrir</strong> (ou <em>Consultar</em>, em empresa arquivada).",
  "Outros preenchimentos da mesma empresa.",
  "<strong>Novo preenchimento:</strong> começa uma escala em branco nesta empresa.",
])}
<p>Todos os usuários com acesso à empresa veem a mesma lista.</p>

<h2>Salvar e dar nome</h2>
<p>Com o preenchimento aberto, clique em <strong>Salvar preenchimento</strong>, no canto inferior direito, para abrir o painel de salvamento:</p>
${fig("painel-salvar", "Painel de salvamento.")}
${legenda([
  "Empresa aberta e o escritório.",
  "<strong>Trocar empresa ou abrir preenchimento.</strong>",
  "<strong>Nome do preenchimento</strong> (até 160 caracteres). Um preenchimento novo recebe o nome <em>“Planejamento de escala — data e hora”</em>; troque por algo claro, como “Escala de janeiro”.",
  "<strong>Salvar preenchimento:</strong> grava as alterações no servidor.",
  "<strong>Salvar uma cópia:</strong> cria outro preenchimento com o conteúdo atual.",
])}
<p>A mensagem abaixo dos botões mostra a situação, por exemplo <em>“Alterações neste navegador. Use Salvar preenchimento para compartilhá-las com a equipe.”</em> Veja também ${ver("primeiros-passos/dados-salvos", "Onde os dados ficam salvos")}.</p>

<h2>Revisões</h2>
<p>Cada vez que um preenchimento é salvo, o número da <strong>revisão</strong> aumenta (revisão 1, 2, 3…). A revisão serve para evitar que uma pessoa apague o trabalho de outra:</p>
<ul>
  <li>Se outra pessoa salvou o mesmo preenchimento depois que você o abriu, o sistema não sobrescreve: aparece <em>“Outra pessoa alterou este preenchimento. Seus dados locais foram preservados. Abra a versão atual antes de salvar novamente.”</em></li>
  <li>Nesse caso, use <strong>Salvar uma cópia</strong> para guardar o seu trabalho em outro registro e compare as duas versões com calma.</li>
  <li>Se a conexão cair durante o envio, o botão muda para <strong>Concluir salvamento</strong>. Clique nele quando a conexão voltar: o sistema confirma o envio anterior sem criar duplicatas.</li>
</ul>
${dica("A lista mostra sempre a revisão mais recente. O sistema guarda internamente as versões anteriores (as 15 mais recentes de cada preenchimento) e o registro de quem salvou e quando, para auditoria, mas elas não podem ser reabertas pela tela. Quer preservar uma versão antes de mudar muita coisa? Use <em>Salvar uma cópia</em>.")}

<h2>Salvar uma cópia</h2>
<p>Use para simular alternativas sem mexer no original, como “Proposta com dois novos atendentes”.</p>
${fig("salvar-copia", "Nome da cópia, sugerido com o sufixo “— cópia”.")}
<ol class="ajuda-passos">
  <li>No painel de salvamento, clique em <strong>Salvar uma cópia</strong>.</li>
  <li>Confira ou altere o nome sugerido.</li>
  <li>Clique em <strong>Salvar cópia</strong>. A cópia passa a ser o preenchimento aberto; o original continua na lista, intacto.</li>
</ol>

<h2>Abrir outro preenchimento</h2>
<p>Pela lista da empresa (botão <em>Abrir</em>) ou pelo cabeçalho, em <strong>Empresa atual e Preenchimentos</strong>:</p>
${fig("escolher-preenchimento", "Escolha do preenchimento no cabeçalho.")}
${legenda([
  "<strong>Preenchimentos desta empresa</strong>, com a revisão. Escolha <em>Novo preenchimento</em> para começar do zero.",
  "<strong>Excluir preenchimento selecionado.</strong>",
])}
<p>Se houver alterações ainda não enviadas ao servidor, o sistema pede confirmação antes de abrir outro preenchimento.</p>

<h2>Excluir um preenchimento</h2>
<p>Selecione o preenchimento na janela <em>Empresa atual e Preenchimentos</em> e clique em <strong>Excluir preenchimento selecionado</strong>.</p>
${fig("excluir-preenchimento", "Confirmação da exclusão.")}
<ul>
  <li>O preenchimento é removido da lista <strong>para todos os usuários</strong> da empresa. Se estiver aberto, ele é fechado.</li>
  <li>Os demais preenchimentos não são alterados, e o histórico interno de auditoria é preservado.</li>
  <li>Se outra pessoa tiver salvo o preenchimento depois que você abriu a lista, a exclusão é recusada: atualize a lista e tente de novo.</li>
</ul>
${atencao("A exclusão não pode ser desfeita pela tela. Na dúvida, mantenha o preenchimento e apenas troque o nome (por exemplo, “Antigo — não usar”).")}

<h2>Boas práticas</h2>
<ul class="ajuda-checklist">
  <li>Use nomes com o mês e o objetivo: “Janeiro/2027 — proposta 42h”.</li>
  <li>Salve depois de cada etapa importante e sempre depois de gerar a proposta.</li>
  <li>Para trabalhar ao mesmo tempo que um colega, use preenchimentos diferentes.</li>
  <li>Antes de grandes mudanças, salve uma cópia.</li>
</ul>`,

  "diagnostico-empresa": `
<p>O <strong>diagnóstico</strong> é uma entrevista guiada sobre a operação da empresa: objetivo da mudança, horários de funcionamento, necessidade de pessoas por horário, situação da equipe, condições trabalhistas e prioridades. Ele organiza as informações antes de montar a escala e fica registrado na empresa, com revisões.</p>
${atencao("O diagnóstico <strong>não altera a escala</strong> nem os cadastros. Também não certifica a conformidade da operação nem substitui a conferência do ACT/CCT.")}

<h2>Onde fica</h2>
<p>Na página da empresa (menu <strong>Empresas</strong> → cartão da empresa), no quadro <strong>Diagnóstico</strong>. O quadro aparece para gerentes.</p>
${fig("diagnostico-cartao", "Quadro Diagnóstico na página da empresa.")}
${legenda([
  "Diagnóstico salvo: unidade analisada, situação (<em>Concluído</em> ou <em>Rascunho</em>), revisão, data e quem salvou.",
  "<strong>Abrir</strong> o diagnóstico.",
  "<strong>Novo diagnóstico:</strong> começa uma entrevista em branco. Uma empresa pode ter vários diagnósticos, por exemplo um para cada unidade ou estabelecimento.",
])}

<h2>Responder as perguntas</h2>
<p>São cerca de 33 perguntas em <strong>seis etapas</strong>, mais a <strong>Conferência</strong>. Responda o que já souber; o restante pode ficar pendente.</p>
${fig("diagnostico-editor", "Tela do diagnóstico.")}
${legenda([
  "Volta para a página da empresa. Se houver respostas não salvas, o sistema pergunta antes de sair.",
  "<strong>Exportar PDF</strong> do diagnóstico (com a marca do escritório) e <strong>Importar do preenchimento aberto</strong>.",
  "<strong>Etapas:</strong> Objetivo e responsáveis, Funcionamento, Necessidade por horário, Equipe e situação atual, Condições trabalhistas e Flexibilidade e prioridades. Cada uma mostra quantas perguntas foram respondidas e quantas estão pendentes; ✓ indica etapa completa.",
  "<strong>Progresso:</strong> respondidas, pendências e estimativas.",
  "<strong>Essencial:</strong> pergunta necessária para concluir o diagnóstico.",
  "<strong>Respondida</strong> ou <em>Sem resposta</em>.",
  "<strong>Situação da informação:</strong> <em>Confirmada</em>, <em>Estimativa</em> ou <em>Pendente</em>.",
  "<strong>+ Observação:</strong> complemento ou o que precisa ser confirmado (até 4.000 caracteres).",
])}
<p>O título da tela passa a ser o nome da unidade informado na pergunta 2 (por exemplo, “Loja Centro”).</p>

<h3>Confirmada, estimativa ou pendente</h3>
<ul>
  <li><strong>Confirmada:</strong> a informação foi verificada com a empresa.</li>
  <li><strong>Estimativa:</strong> valor aproximado, a conferir depois.</li>
  <li><strong>Pendente:</strong> ainda não se sabe. Ao escolher <em>“Não sei”</em> em uma resposta, a pergunta é marcada como pendente automaticamente.</li>
</ul>
${fig("diagnostico-pendente", "Pergunta marcada como pendente, com observação.")}
${legenda([
  "<strong>Pendente</strong> selecionado.",
  "Observação explicando o que falta confirmar.",
  "Barra de ações: situação (<em>Alterações não salvas</em>), <strong>Voltar</strong>, <strong>Avançar</strong> e <strong>Salvar rascunho</strong>.",
])}
${atencao("Na pergunta sobre restrições individuais, não registre diagnósticos de saúde ou detalhes pessoais. Informe apenas a restrição de disponibilidade necessária.")}

<h3>Importar do preenchimento aberto</h3>
<p>Se um preenchimento da mesma empresa estiver aberto, o botão <strong>Importar do preenchimento aberto</strong> copia para o diagnóstico os <strong>horários de funcionamento</strong>, as <strong>funções</strong> da equipe e, se ativada, a <strong>cobertura mínima</strong>. As respostas copiadas entram como <em>Estimativa</em>, com a observação “Copiado do preenchimento aberto; conferir com a empresa.” A escala e os cadastros não são alterados.</p>

<h2>Conferência e conclusão</h2>
<p>A última etapa, <strong>Conferência</strong>, resume todas as respostas e lista as pendências.</p>
${fig("diagnostico-conferencia", "Conferência do diagnóstico.")}
${legenda([
  "Etapa <strong>Conferência</strong> (resumo e conclusão).",
  "<strong>Pendências para conferir:</strong> clique em uma pergunta para ir direto até ela. Abaixo, o resumo de cada etapa, com a resposta e a situação de cada pergunta.",
])}
<p>Para concluir, clique em <strong>Concluir diagnóstico</strong>. Se ainda houver pendências, o botão se chama <strong>Concluir com pendências</strong>: o registro é concluído, mas as pendências continuam indicadas. Para concluir, toda pergunta essencial precisa estar respondida ou marcada como pendente, e o ACT/CCT precisa de identificação e vigência (ou a indicação de que não há instrumento, ou a marcação de pendente).</p>

<h2>Rascunho, revisões e versões</h2>
<p><strong>Salvar rascunho</strong> grava as respostas no servidor sem concluir. Cada gravação cria uma nova revisão.</p>
${fig("diagnostico-salvo", "Diagnóstico salvo.")}
${legenda([
  "Situação, revisão, quem salvou e quando.",
  "<strong>Versão:</strong> abre uma revisão anterior, somente para consulta. Use <em>Abrir versão atual</em> para voltar à mais recente.",
  "Confirmação da gravação.",
])}
<ul>
  <li>Um diagnóstico <strong>concluído</strong> abre em modo de consulta. Para alterá-lo, clique em <strong>Revisar diagnóstico</strong>; ao salvar, uma nova revisão é criada.</li>
  <li><strong>Exportar PDF</strong> gera o arquivo com o que está na tela, inclusive alterações ainda não salvas (o PDF avisa quando for o caso).</li>
  <li>Se a conexão falhar durante a gravação, as respostas continuam na tela e aparece <strong>Repetir gravação pendente</strong>.</li>
</ul>`,

  usuarios: `
<p>Cada pessoa do escritório tem o próprio usuário. O gerente convida a equipe, define o perfil de cada um e escolhe as empresas que o operador pode acessar. A tela fica no menu lateral, em <strong>Usuários</strong>, e aparece só para gerentes.</p>

<h2>Perfis</h2>
<table class="ajuda-tabela">
  <thead><tr><th>Perfil</th><th>O que pode fazer</th></tr></thead>
  <tbody>
    <tr><td><strong>Gerente</strong></td><td>Acessa <strong>todas as empresas</strong> do escritório; cadastra, edita, arquiva e reativa empresas; faz diagnósticos; define a marca do escritório; convida e gerencia os usuários. Também monta escalas.</td></tr>
    <tr><td><strong>Operador</strong></td><td>Monta, gera, salva e exporta escalas <strong>apenas nas empresas selecionadas</strong> para ele. Não cadastra empresas nem gerencia usuários.</td></tr>
    <tr><td><strong>Consulta (legado)</strong></td><td>Perfil antigo, mantido para cadastros existentes: pode abrir, mas não salvar preenchimentos. Não é oferecido para novos usuários.</td></tr>
  </tbody>
</table>
<p>O administrador da plataforma (Fintria) tem o perfil <strong>Admin</strong>, com acesso a todos os escritórios.</p>

<h2>A tela Usuários</h2>
${fig("usuarios", "Usuários do escritório.")}
${legenda([
  "<strong>Novo usuário:</strong> convida uma pessoa.",
  "<strong>Pesquisar usuários</strong> por nome ou e-mail.",
  "<strong>Atualizar lista</strong> com os dados mais recentes do servidor.",
  "<strong>Convite pendente:</strong> a pessoa ainda não criou a senha. <em>Convite expirado</em> indica que o link venceu.",
  "<strong>Ativo / Inativo:</strong> liga ou desliga o acesso da pessoa ao escritório.",
  "<strong>Editar</strong> nome, e-mail, perfil, empresas e acesso.",
  "Usuário <strong>inativo</strong>: não consegue entrar no escritório; os dados dele são preservados.",
])}
<p>Você não pode desativar o próprio acesso nem mudar o próprio perfil.</p>

<h2>Convidar um usuário</h2>
<ol class="ajuda-passos">
  <li>Clique em <strong>Novo usuário</strong>.</li>
  <li>Informe o <strong>nome completo</strong> e o <strong>e-mail de acesso</strong>.</li>
  <li>Escolha o <strong>perfil</strong>.</li>
  <li>Para operador, marque as <strong>empresas autorizadas</strong> (pelo menos uma).</li>
  <li>Clique em <strong>Enviar convite</strong>.</li>
</ol>
${fig("usuario-novo", "Convite de um novo operador.")}
${legenda([
  "<strong>Nome completo.</strong>",
  "<strong>E-mail de acesso.</strong>",
  "A pessoa recebe o convite neste e-mail e cria a própria senha. O link vale por <strong>7 dias</strong>.",
  "<strong>Perfil:</strong> Operador ou Gerente.",
  "Explicação do perfil escolhido.",
  "<strong>Empresas autorizadas:</strong> busque pela razão social ou pelo CNPJ, use <em>Selecionar todas</em> (marca só as empresas visíveis na busca) ou <em>Limpar seleção</em>. O contador mostra quantas estão marcadas. Para gerente, todas ficam marcadas automaticamente.",
  "<strong>Enviar convite.</strong>",
])}
<p>Depois do envio, a mensagem confirma: <em>“Convite enviado para … cria a própria senha pelo link (válido por 7 dias).”</em> A pessoa segue os passos de ${ver("primeiros-passos/acesso", "Primeiro acesso: criar a senha")}. Se o e-mail não puder ser enviado naquele momento, o usuário é cadastrado mesmo assim; abra-o e use <strong>Reenviar convite</strong>.</p>
${atencao("Sem o envio de e-mails configurado, não é possível convidar: a janela avisa e o botão não conclui o cadastro. Nesse caso, fale com o administrador da plataforma.")}

<h2>Editar um usuário</h2>
<p>Clique em <strong>Editar</strong> na linha do usuário.</p>
${fig("usuario-editar", "Edição de um operador.")}
${legenda([
  "<strong>Nome completo.</strong>",
  "<strong>E-mail de acesso.</strong> Alterar nome e e-mail atualiza o cadastro de acesso; a senha continua a mesma.",
  "<strong>Perfil.</strong> Ao mudar para Gerente, todas as empresas passam a ser autorizadas.",
  "<strong>Acesso ativo neste escritório.</strong>",
  "<strong>Empresas autorizadas</strong> (operador). Desmarcar todas retira o acesso às empresas do escritório.",
  "<strong>Salvar alterações.</strong> As permissões já valem nas próximas consultas ao servidor.",
])}
<p>Se a conta da pessoa estiver ligada a outros escritórios, nome e e-mail ficam bloqueados: <em>“Conta vinculada a outros escritórios. Somente o Admin pode alterar nome e e-mail.”</em></p>

<h2>Reenviar convite ou redefinir a senha</h2>
<p>No fim da janela de edição fica o quadro de acesso. O gerente nunca vê nem define a senha de ninguém: o sistema envia um link para a própria pessoa.</p>
${fig("usuario-acesso", "Quadro de acesso na edição do usuário.")}
<ul>
  <li><strong>Reenviar convite</strong>, para quem ainda não criou a senha. O novo convite cancela o anterior.</li>
  <li><strong>Enviar link para redefinir a senha</strong>, para quem já tem acesso. O link vale por <strong>24 horas</strong>, e a senha atual continua valendo até a troca.</li>
</ul>
${dica("A própria pessoa também pode pedir um link em <em>Esqueci minha senha</em>, na página de login.")}

<h2>Desativar e reativar o acesso</h2>
<p>Use a chave <strong>Ativo</strong> na lista (ou <em>Acesso ativo neste escritório</em>, na edição). O sistema pede confirmação:</p>
${fig("usuario-inativar", "Confirmação da inativação.")}
<ul>
  <li>A pessoa deixa de acessar o escritório. Os <strong>preenchimentos são preservados</strong>, assim como os vínculos que ela tenha com outros escritórios.</li>
  <li>Para devolver o acesso, ligue a chave de novo.</li>
  <li>Prefira desativar a excluir: o histórico de quem salvou cada preenchimento continua legível.</li>
</ul>

<h2>Boas práticas</h2>
<ul class="ajuda-checklist">
  <li>Cada pessoa com o próprio usuário: não compartilhe senhas.</li>
  <li>Libere para o operador só as empresas em que ele trabalha.</li>
  <li>Desative o acesso no mesmo dia em que alguém deixa o escritório.</li>
  <li>Revise de tempos em tempos os convites pendentes e expirados.</li>
</ul>`,
};
