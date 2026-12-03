// Plano da Central de Soluções: módulos e assuntos. Cada assunto já tem
// endereço próprio (#/modulo/assunto); o conteúdo detalhado, com prints e
// passo a passo, será escrito aos poucos. Enquanto `pronto` não for true, a
// página mostra "Em construção" com o resumo do que será abordado. Os assuntos
// prontos têm o texto em ajuda/paginas/<modulo>.js (objeto PAGINAS por assunto).
export const MODULOS = [
  {
    id: "primeiros-passos",
    titulo: "Primeiros passos",
    descricao: "Acesso, navegação e os conceitos básicos do Reescala.",
    assuntos: [
      ["o-que-e", "O que é o Reescala", "Para que serve, quem usa e o fluxo geral: da escala 6×1 atual à proposta 5×2.", true],
      ["acesso", "Acesso, login e senha", "Entrar no sistema, recuperar a senha, confirmar o e-mail e editar os dados da conta.", true],
      ["termos", "Termos de Uso e privacidade", "O aceite no primeiro acesso, novas versões e onde consultar os termos.", true],
      ["navegacao", "Menu lateral, etapas e tema", "Recolher o menu, navegar entre as etapas, tema claro/escuro e atalhos.", true],
      ["tutorial", "Tutorial guiado", "Como abrir, avançar, mover o cartão e encerrar o tutorial.", true],
      ["dados-salvos", "Onde os dados ficam salvos", "Navegador × servidor, rascunho automático e o que acontece ao atualizar a página (F5).", true],
    ],
  },
  {
    id: "empresas",
    titulo: "Empresas e usuários",
    descricao: "Organização do escritório: empresas atendidas, preenchimentos e permissões.",
    assuntos: [
      ["cadastrar", "Cadastrar e abrir uma empresa", "Criar a empresa, abrir o contexto de trabalho e trocar de empresa.", true],
      ["preenchimentos", "Preenchimentos e versões", "Salvar, abrir e organizar os preenchimentos de cada empresa.", true],
      ["preenchimento-cliente", "Preenchimento pelo cliente", "Enviar o preenchimento para o cliente completar e acompanhar a devolução."],
      ["diagnostico-empresa", "Diagnóstico da empresa", "Leitura geral da situação da empresa antes da conversão.", true],
      ["usuarios", "Usuários e permissões", "Gerente e operador, convidar, desativar e redefinir acessos.", true],
    ],
  },
  {
    id: "periodo",
    titulo: "Período e modelo de escala",
    descricao: "A primeira etapa: o mês analisado e a forma da escala.",
    assuntos: [
      ["dinamica-fixa", "Escala mensal dinâmica × padrão fixo", "Quando usar cada modelo e o que muda nas demais etapas.", true],
      ["mes-ano", "Escolher o mês e o ano", "O mês da escala atual e o mês da proposta 5×2.", true],
      ["data-referencia", "Data de referência (padrão fixo)", "Como a data define a fase legal e a vigência do ACT/CCT.", true],
    ],
  },
  {
    id: "colaboradores",
    titulo: "Colaboradores",
    descricao: "Cadastro e importação da equipe, com funções e restrições.",
    assuntos: [
      ["manual", "Cadastro manual", "Nome, função, carga contratual, sexo, admissão e jornada.", true],
      ["csv", "Importar pelo modelo CSV", "Baixar o modelo, preencher, conferir a prévia e importar.", true],
      ["dominio", "Importar da Domínio (Quadro de Horário)", "O relatório esperado (.xls ou .xlsx), a prévia e a conferência das pendências.", true],
      ["sci", "Importar da SCI (Horário de Trabalho)", "O relatório esperado, CNPJ, sexo por nome e pendências.", true],
      ["carga-sexo-admissao", "Carga contratual, sexo e admissão", "Por que cada campo importa: limites, domingos e proporcionalidade.", true],
      ["funcoes", "Funções e funções habilitadas", "Quem pode cobrir outras funções na proposta.", true],
      ["restricoes", "Restrições individuais", "Férias, afastamentos, folgas obrigatórias e horários permitidos.", true],
    ],
  },
  {
    id: "instrumentos",
    titulo: "Tipo de escala, ACT/CCT e feriados",
    descricao: "A escala de origem e as regras negociadas que alteram os limites legais.",
    assuntos: [
      ["tipos", "Tipos de escala (6×1, 12×36 e outros)", "Qual escolher e quais tipos podem ser convertidos.", true],
      ["compensacao-diaria", "ACT/CCT: compensação diária", "Limite diário com instrumento coletivo e vigência.", true],
      ["domingo-igual", "ACT/CCT: domingo igual para homens e mulheres", "Regra coletiva do domingo e a frequência em semanas.", true],
      ["intervalo-reduzido", "ACT/CCT: intervalo intrajornada reduzido", "Intervalo mínimo em minutos e como é validado.", true],
      ["acordo-individual", "Acordo individual de compensação", "Hipótese ainda em debate: limite diário, riscos e o termo aditivo.", true],
      ["feriados", "Feriados nacionais, locais e trabalhados", "Conferir, acrescentar e marcar feriados; abono no resumo semanal.", true],
    ],
  },
  {
    id: "jornada",
    titulo: "Jornada e funcionamento",
    descricao: "Horários da empresa e de cada pessoa, intervalos e exceções.",
    assuntos: [
      ["funcionamento", "Horário de funcionamento", "O limite da proposta e como ele é calculado por dia.", true],
      ["horarios-dia", "Horários por dia da semana", "Diferenças como o sábado reduzido e dias sem expediente.", true],
      ["turnos", "Dois turnos (A/B)", "Grupos de turno, alternância e o padrão fixo.", true],
      ["noturno", "Jornadas noturnas e após a meia-noite", "Saída no dia seguinte, descansos e trabalho noturno.", true],
      ["fora-horario", "Atividades fora do horário", "Abertura e fechamento por colaborador: minutos antes e depois.", true],
      ["janelas-almoco", "Janelas de início do almoço", "Uma ou mais janelas, operação 24h e a pausa mínima.", true],
    ],
  },
  {
    id: "folgas",
    titulo: "Folgas e domingos",
    descricao: "Como as folgas são distribuídas e quais regras são absolutas.",
    assuntos: [
      ["modelos", "Modelos de folga", "Rodízio, revezamento quinzenal do sábado e sábado e domingo fixos.", true],
      ["dias-permitidos", "Dias permitidos para a rotação", "Dias respeitados à risca na proposta e na busca de ajustes.", true],
      ["domingo-lei", "Domingo de repouso previsto em lei", "Comércio a cada 3 semanas, mulheres a cada 2, demais a cada 4.", true],
      ["equilibrio-domingos", "Equilíbrio dos domingos por função", "Como o sistema reparte os domingos dentro de cada função.", true],
      ["selecao-massa", "Selecionar todos / remover seleção", "Atalhos de seleção em dias, funções e feriados.", true],
    ],
  },
  {
    id: "cobertura",
    titulo: "Cobertura operacional",
    descricao: "O mínimo de pessoas por função e horário.",
    assuntos: [
      ["ativar", "Ativar a cobertura", "Quando vale a pena e o que muda na proposta.", true],
      ["minimos", "Mínimo por função, horário e dia", "Montar as faixas por função, horário e dias da semana.", true],
      ["leitura", "Ler a cobertura no resultado", "Faltas por faixa e a conclusão sobre a equipe.", true],
    ],
  },
  {
    id: "legislacao",
    titulo: "Legislação e pendências",
    descricao: "As regras aplicadas pelo sistema e como resolver os alertas.",
    assuntos: [
      ["ec141", "EC 141/2026: fases de 42h e 40h", "Datas, limites semanais e diários de cada fase.", true],
      ["stf-portaria", "Liminar do STF e Portaria MTE 2.041/2026", "O que está suspenso, o que vale e os prazos.", true],
      ["pendencias", "Pendências e pontos de atenção", "O que bloqueia a proposta e como corrigir cada alerta.", true],
      ["descansos", "Descansos, intervalos e limites", "Interjornada, intrajornada, DSR e hora extra.", true],
    ],
  },
  {
    id: "proposta",
    titulo: "Proposta 5×2",
    descricao: "As opções de geração e o que cada uma faz.",
    assuntos: [
      ["gerar", "Gerar a proposta e comparar", "Escolher mês e fase e ler o resumo da comparação.", true],
      ["distribuicao", "Distribuição das folgas", "Rodízio, quinzenal e sábado e domingo fixos na proposta.", true],
      ["folga-consecutiva", "Folga consecutiva periódica", "A cada 2 ou 3 meses e a tabela do ciclo.", true],
      ["carga-diaria", "Completar a carga diária", "Estender a jornada, reduzir o almoço ou manter o horário de hoje.", true],
      ["prioridade", "Prioridade: carga × cobertura", "Quando priorizar a carga semanal ou o funcionamento.", true],
      ["habilitados", "Remanejamento de habilitados", "Como pessoas habilitadas cobrem outras funções.", true],
    ],
  },
  {
    id: "resultado",
    titulo: "Resultado e ajustes",
    descricao: "Conferir, editar e melhorar a escala gerada.",
    assuntos: [
      ["abas", "Resumo e abas do resultado", "Escala, pontos de atenção, análise e diagnóstico.", true],
      ["editar-grade", "Editar dias na grade", "Trocar status e horários direto nos cards.", true],
      ["replicar", "Replicar horário", "Aplicar a mesma alteração em outras semanas e dias reduzidos.", true],
      ["busca-ajustes", "Buscar ajustes de cobertura", "O que a busca tenta, a barra de progresso e o painel de resultado.", true],
      ["marcas", "Marcas dos cards e legenda", "O significado de cada marca no canto do card.", true],
      ["analise", "Aba Análise", "Seções recolhíveis, folga consecutiva e indicadores.", true],
      ["contratacao", "Simular contratação", "Horas descobertas por função e a sugestão de pessoa e horário.", true],
    ],
  },
  {
    id: "documentos",
    titulo: "Documentos e exportação",
    descricao: "Relatórios para o escritório, o empregador e os colaboradores.",
    assuntos: [
      ["pdf-escala", "PDF da escala", "Conteúdo, quebras de página e impressão.", true],
      ["resumo-empregador", "Resumo para o empregador", "Decisão, capacidade, antes e depois, horários, carga e cobertura.", true],
      ["quadro", "Quadro de horário e ordenação", "Ordem alfabética ou por função.", true],
      ["termos-aditivos", "Termos aditivos", "Gerar, revisar e colher assinaturas.", true],
      ["csv", "Exportar CSV", "Levar a escala para planilhas e outros sistemas."],
    ],
  },
  {
    id: "duvidas",
    titulo: "Dúvidas frequentes",
    descricao: "Situações comuns e como resolvê-las.",
    assuntos: [
      ["busca-manual", "A busca não chegou à minha solução manual", "Por que acontece e como orientar o sistema.", true],
      ["equipe-insuficiente", "A equipe é insuficiente: e agora?", "Ajustes possíveis e a simulação de contratação.", true],
      ["domingo-fora", "Domingo fora dos dias permitidos", "A exceção do repouso dominical previsto em lei.", true],
      ["dados-perdidos", "Não encontro meus dados", "Recuperar o rascunho e conferir a empresa aberta.", true],
    ],
  },
];
