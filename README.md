# Reescala

Para cadastrar um escritório/empresa com cinco colaboradores e preenchimento fictício pronto para testar, veja [Empresa DEMO](docs/empresa-demo.md) e [cenários de comércio, fazenda, entidade 24h e padaria](docs/cenarios-demo-segmentos.md).

Ferramenta para configurar, gerar e revisar escalas de trabalho e comparar a escala atual 6×1 com uma proposta 5×2. A interface e os cálculos usam HTML, CSS e módulos JavaScript nativos no navegador, sem bundler ou compilação do JavaScript da aplicação. A autenticação depende de código no servidor: middleware e função de login na Vercel. Por padrão, os cadastros e as escalas ficam no navegador. O modo individual com PostgreSQL e n8n é opcional e exige a configuração de homologação descrita adiante.

## Almoço definido na Jornada é respeitado — 10/12/2026

- **A carga não reduz o almoço definido:** com a duração do almoço informada na aba Jornada (geral ou por dia, ex.: 1h30 de segunda a quinta, 1h15 na sexta e 15 min no sábado), a proposta repartia a carga por igual entre os dias úteis e, para caber no funcionamento, encurtava o almoço (ex.: 1h26) e antecipava a saída da sexta (18h18). Agora cada dia é preenchido com o almoço definido (ex.: 3 × 9h + 9h15 + 5h45 = 42h, das 8h às 18h30); o almoço só é reduzido até 1h quando a opção escolhida é “reduzir o almoço” (`pausaMinimaDoDia`, `almocoDefinidoNaJornada`).
- **“Reduzir o almoço (mantém entrada e saída)” mantém a saída:** sem duração do almoço definida, a proposta punha 1h de almoço e antecipava a saída (ex.: 18h04 com a empresa até 18h30); com duração por dia, repartia a carga por igual e encurtava almoços sem necessidade. Agora cada dia parte do trabalho que cabe entre a entrada e a saída com o almoço cheio (o definido na Jornada, ou até 2h), sobe por igual só o que falta (reduzindo os almoços até 1h) e o almoço ocupa o tempo até a saída (`pausaMaximaDoDia`). Quando nem reduzindo o almoço a carga cabe na saída atual (ex.: horário importado até 18h com sábado até 14h), a saída avança o necessário, considerando o dia curto que a pessoa sempre trabalha.
- **Também no horário importado:** na proposta, a duração do almoço da Jornada (inclusive a do dia da semana) prevalece sobre o horário individual da Configuração (ex.: almoço de 2h no quadro), como já ocorre com as pausas. O regime preservado continua como no quadro.

## Pausas por dia e por colaborador — 09/12/2026

- **Dias e quem faz cada pausa** (aba Jornada): cada pausa da empresa tem os dias da semana em que acontece (ex.: sábado sem a pausa da tarde) e quem a faz (toda a equipe ou colaboradores marcados), em `dias` e `colaboradores` da pausa. No cartão do colaborador, “Seguir as da empresa” usa só as pausas marcadas para ele, e os horários próprios também têm dias (`pausasConfiguradas(config, colaborador, diaDaSemana)`; campos em `ui/pausas-campos.js`).
- **O almoço não engole pausas:** na proposta, o almoço podia cair encostado numa pausa (ex.: almoço das 14h às 15h com café às 15h) e a pausa sumia: uns ficavam com duas pausas, outros com uma, e no sábado o dia tinha 30 min descontados com só 15 min visíveis. Agora o almoço vai para o início permitido mais próximo que não cubra nem encoste em pausa, também no equilíbrio dos intervalos e no ajuste à grade de 15 min (`afastarAlmocoDasPausas`, `pausasPerdidasPeloAlmoco`).
- **Pausas fora da jornada até o fechamento:** a saída avançava o tempo das pausas mesmo além do fechamento (ex.: 18h30 numa loja que fecha às 18h, inclusive com “Reduzir o almoço (mantém entrada e saída)”). Agora a saída vai no máximo até o fechamento mais a margem de atividades fora do horário; o que não couber sai das horas do dia e aparece como carga a completar (`pausasAteFechamento` no dia).
- **A Jornada se sobrepõe à Configuração na proposta:** os horários próprios de pausa do cartão do colaborador retratam o horário de hoje (escala atual de 44h e carga calculada pelos horários). Na proposta 5×2, valem só as pausas da aba Jornada, com os dias e “Quem faz” marcados lá: sem pausa marcada para o sábado na Jornada, não há pausa no sábado da proposta. A Jornada avisa quem tem horários próprios (`pausasConfiguradas` com `aplicarProposta5x2`; `avisoPausasProprias` em `ui/pausas-campos.js`).
- **Pausas nos relatórios:** além do relatório individual (coluna Intervalo), do CSV e das notas dos PDFs, as pausas de cada pessoa agora aparecem nas células do quadro da escala (PDF), numa coluna do CSV da escala fixa e no horário do termo aditivo (coluna Intervalo), com a cláusula de horário dizendo se elas são ou não computadas na jornada.
- **Carga pelos horários:** com pausas que não contam como trabalho, a carga calculada pelos horários do colaborador (cartão com horário individual) desconta as pausas de cada dia em que ele as faz, sem precisar informar a carga à mão (`atualizarPerfilDominio`).

## Correção — 08/12/2026

- **Sábado com o mesmo horário dos outros dias:** com cobertura no sábado, a proposta dava ao sábado da empresa uma pausa de 15 min sempre que o horário estava sem almoço, e por isso quem trabalhava no sábado ficava com até 6h (ex.: 17h–23h15), enquanto nos outros dias o mesmo turno tinha 1h de intervalo e 6h30 (17h–00h30). A pausa curta agora só vale quando o sábado é o dia curto da semana: mais curto que os dias úteis, ou sem intervalo enquanto os dias úteis têm. Quando todos os dias têm o mesmo horário sem almoço, o sábado segue a regra dos outros dias (`sabadoMaisCurto` em `domain/revezamento-quinzenal.js`).

## Turnos escalonados, sábado com pausa, realocação de habilitados e importação — 07/12/2026

- **Sábado do horário importado sem intervalo:** o quadro da Domínio grava o dia sem intervalo como turno único (ex.: 08:00/12:00/12:00/12:00). A proposta tratava esse campo como intervalo existente, não acrescentava os 15 min de pausa e limitava o sábado a 4h; com a fase de 42h, quem trabalhava no sábado fechava a semana com 40h. Agora o sábado recebe a pausa e vai até 6h de trabalho dentro do funcionamento (`sabadoComIntervalo` em `domain/revezamento-quinzenal.js`). Se o horário da empresa no sábado tiver almoço (aba Jornada), quem trabalha no sábado usa esse intervalo.
- **Turno de cada colaborador** (aba Jornada, “Dois turnos”): cada pessoa pode ficar sempre no Turno A, sempre no Turno B ou alternar toda semana (padrão). Na proposta, o turno definido continua na busca de ajustes (`turnoFixo` do colaborador, `obterTurno` em `domain/jornada.js`).
- **Pausas além do almoço** (aba Jornada): pausas curtas no horário do relógio (ex.: 15 min de café às 9h30 e às 15h), de 5 a 30 min, para toda a equipe. Quem não faz as pausas é desmarcado em “Quem tem essas pausas”. Pausa dada pela empresa e não prevista em lei conta como tempo trabalhado (Súmula 118 do TST): não reduz as horas nem muda a saída. Ela tira a pessoa do posto nesses minutos, o que aparece na cobertura (lacunas, diagnóstico, folguista, busca de ajustes). Vale no dia em que cabe inteira no trabalho, fora do almoço. Aparece no card da grade, na coluna Intervalo dos PDFs, em nota no quadro e no PDF do empregador e numa coluna do CSV (`domain/pausas-extras.js`; `retirarPausas` em `segmentosTrabalho`). Na aba Configuração, o cartão de cada colaborador permite seguir as pausas da empresa, ter horários próprios (`c.pausasExtras`, que substituem os da empresa) ou não ter pausas. O seletor “Como as pausas contam” (`pausasContagem`) define se elas contam como trabalho (padrão) ou não: nesse caso a saída avança o tempo das pausas e, no funcionamento rígido da proposta, o almoço diminui antes, até o mínimo legal (`intervaloReduzido.pausasForaDaJornada`); a tela e os relatórios avisam que isso exige previsão em ACT/CCT ou acordo. O horário importado da escala atual fica como declarado.
- **Intervalo diferente em algum dia** (aba Jornada, em “Almoço: duração e janelas de início”): a duração do intervalo pode mudar por dia da semana (ex.: sábado com 15 min em vez de 1h). Vale na proposta 5×2. Abaixo de 1h (ou do intervalo reduzido do ACT/CCT) só no dia que hoje tem até 6h de trabalho: o dia fica com até 6h (art. 71 da CLT). Ex.: sábado das 7h30 às 14h com 1h de almoço (5h30 de trabalho) passa a 7h30–13h45 com 15 min (6h). No dia mais longo, o intervalo fica no mínimo legal (`duracaoAlmocoPorDia`; `jornadaComIntervaloDoDia` em `domain/politica-intervalo.js`).
- **Cobertura de outra função nos relatórios:** no PDF do quadro, as células continuam só com horário e intervalo. Quando alguém cobre outra função na semana (habilitação ou folguista), uma linha menor, com destaque sutil, aparece logo abaixo da pessoa: “Possível cobertura de outra função”, com a função e o horário em cada dia (ex.: “Caixa, 13:00 às 17:00”). Quem só tem a função principal não ganha a linha; o agrupamento por função já basta. No PDF do empregador a coluna passa a se chamar “Função no dia”. O CSV ganha a coluna “Função alocada no dia” sempre que alguém tem mais de uma função (`coberturaOutraFuncao` em `shared/funcoes-horarios.js`).
- **Folguistas não folgam juntos:** com mais de um folguista, em cada dia com lacuna nas funções deles ao menos um é convocado. Quem tem folga sobrando na semana é convocado direto; senão, troca por um dia da mesma semana em que o outro folguista já trabalha. A troca que gere erro legal é desfeita (`revezarFolgasDosFolguistas` em `domain/folguista.js`).
- **Remover uma contratação:** cada pessoa incluída na proposta tem o próprio botão “Remover”; “Remover todas” aparece com mais de uma.
- **Sai mais cedo, por colaborador** (aba Jornada, lista de turnos): opção para empresas que permitem. Na proposta 5×2, o almoço de quem está marcado fica no mínimo legal (1h, ou o reduzido do ACT/CCT) e o dia termina assim que a carga da semana é cumprida, em vez de manter o almoço longo até o fechamento. Ex.: loja das 7h30 às 18h com sábado e acordo de compensação até 10h: o Turno A entra às 7h30, sai às 17h34 e fecha as 42h. Sem acordo/ACT, o limite diário de 8h24 continua valendo. No Turno B, que fecha a empresa, vira entrada mais tarde (`saidaAntecipada` do colaborador; `atualizarHorarioEfetivo` em `domain/gerar-escala.js`).
- **Almoços na janela** (correção): com janela de almoço (ex.: 11h–14h), o primeiro almoço começa na abertura da janela (11:00) e os demais seguem na grade de 15 min (11:00, 12:00, 13:00…), sem horários como 11:10. Cada pessoa mantém o mesmo almoço em todos os dias do turno: o equilíbrio não troca mais o almoço de um dia só porque um colega está de folga (`equilibrarIntervalos` em `domain/equilibrio-intervalos.js`).
- **Turnos A/B dentro do funcionamento:** com horário importado, o Turno A ia da abertura até depois do fechamento (ex.: 07h30–18h30 com a loja até 18h) e o B passava do fechamento no sábado (08h–14h15 com a loja até 14h). Agora o Turno A não passa do fechamento. O Turno B que entra na primeira metade do funcionamento (entrada escalonada, ex.: 8h numa loja das 7h30 às 18h) fecha a empresa: sai no fechamento e entra antes do horário do B só quando a carga do dia pede (ex.: sábado 07h45–14h). O B que entra na segunda metade continua como segundo turno, que estende o funcionamento (`janelaPlanejada` em `domain/janelas-planejamento.js`; `atualizarHorarioEfetivo` em `domain/gerar-escala.js`).
- **Realocação de habilitados pela maior falta:** a proposta colocava o habilitado na primeira função da lista que reduzisse qualquer falta (ex.: três pessoas em Serviços com 5h de falta na semana enquanto o Caixa ficava com uma pessoa só nos dias de folga das titulares). Agora, em cada data, escolhe a realocação que mais reduz a falta do dia, sempre sem descobrir a função de origem (`realocarHabilitados`). A escolha das folgas também passa a estimar a cobertura que os habilitados poderão dar (`faltaEstimadaComHabilitados`), em vez de ignorá-los, e evita concentrar as folgas dos titulares no mesmo dia.
- **Importar preenchimento (somente Admin):** botão no cabeçalho, ao lado de “Exportar para o suporte”, carrega um arquivo JSON no formato exportado (`reescala-preenchimento`, inclusive um cenário ajustado pelo suporte) ou o estado puro salvo pelo sistema. Antes de substituir, mostra empresa, colaboradores, períodos, se há resultados e se os dados são reais ou anonimizados; resultados calculados com outra versão das regras são descartados e a proposta aparece como desatualizada. Depois de importar, salve para gravar no servidor (`lerPacoteImportacao` e `initImportarPreenchimento` em `ui/exportar-suporte.js`).

## Correções — 03/12/2026

- **Contratação sugerida para a noite (empresa 24 horas):** a noite descoberta (ex.: 22h às 6h) aparecia como dois pedaços em cada dia (madrugada e fim da noite) unidos num período do dia inteiro, e a saída passava de 24h e dava a volta no relógio: o horário sugerido virava “00:00 às 01:00” em todos os dias. Agora, onde o funcionamento passa da meia-noite, a madrugada continua a noite da véspera e a janela sugerida atravessa a meia-noite (ex.: 22:00 às 07:00, com 1h de intervalo); a madrugada do 1º dia do período fica com essa noite; e nenhuma janela passa de 23h45. Empresas que fecham à noite não mudam (`estimarContratacao` em `domain/estimar-contratacao.js`).
- **Datas nas mensagens da edição manual:** a recusa de uma troca de dias que deixaria seis dias trabalhados na semana mostrava o número interno da semana (ex.: “1806278400000: a distribuição sem ACT/CCT…”) e a pendência não ficava associada à semana. Agora mostra a segunda-feira da semana. Os alertas da troca de dias, da edição de um dia, da replicação de horário e do painel de revisão da edição exibem as datas em dd/mm/aaaa, como os pontos de atenção.
- **Folga atual de quem tem horário importado (proposta 5×2):** antes, o dia de folga de hoje era mantido sempre, mesmo fora dos dias permitidos para folga, e podia impedir o domingo de repouso legal. Agora ele só continua quando cai num dia permitido, e como preferência do plano (cede, por exemplo, ao domingo legal do comércio); fora dos permitidos, o dia passa a ser trabalhado com o horário mais frequente da pessoa (`folgasLiberadas` em `domain/perfil-dominio.js`, usado também pelo funcionamento do dia em `janelas-planejamento.js`).
- **Domingo do comércio sem saída:** quando restrições individuais e dias sem expediente já ocupam os dois repousos (ex.: sábado indisponível e segunda fechada), o erro `DOMINGO_COMERCIO` (e os demais avisos de domingo) explica o conflito e o que fazer: revisar a restrição ou dar um dia a mais de descanso na semana do domingo pela edição manual.
- **Feriado não conta como restrição:** o aviso “restrições inviáveis” contava o feriado não trabalhado como repouso exigido pela restrição e acusava inviável a semana com feriado (ex.: 01/01 numa sexta + sábado indisponível + domingo de folga).
- **Dia de até 4h corrido:** na proposta, dias de até 4h de trabalho não herdam mais o almoço do horário de referência (ex.: contrato de 20h: 06h–10h em vez de 06h–11h com 1h de pausa).
- **Sábado com pausa e turnos fora do expediente:** quando a proposta prevê 15 min de pausa no sábado (revezamento quinzenal ou cobertura no sábado), um horário individual sem intervalo era levado para o expediente da empresa. Para um turno da madrugada (ex.: 23h–04h com a loja aberta das 9h às 17h20) ou que passa do fechamento (ex.: 14h–19h com o horário padrão das 6h às 15h30), isso colocava a entrada de sábado na abertura, 5h a 7h depois da saída de sexta, abaixo das 11h de interjornada (art. 66 da CLT). Agora o expediente só serve de referência quando o turno individual cabe inteiro nele (ex.: 10h–14h); caso contrário, a pausa entra no próprio turno. Na empresa 24 horas, o horário da Jornada é só o turno padrão e nunca serve de referência (`sabadoComIntervalo` em `domain/revezamento-quinzenal.js`).
- **Intervalo no fim do dia encurtado:** na proposta, quando o dia ficava mais curto que o horário da empresa (ex.: contrato de 20h, 4h por dia, com o almoço da empresa às 10h e entrada às 6h), o intervalo terminava junto com a saída (06h–11h com pausa 10h–11h), sem trabalho depois dele, e todos os dias apareciam como “horário inválido”. Agora, quando a posição do almoço padrão não deixa trabalho antes e depois, a pausa vai para o meio do trabalho (06h–11h com pausa 08h–09h). A escala atual não muda (`calcularPausaEfetiva` em `domain/cobertura.js`).

## Função principal, restrições replicadas, relatórios e revezamento quinzenal — 02/12/2026

- **Afastamento e férias no padrão fixo:** antes, o padrão fixo descartava todos os períodos e escalava a pessoa afastada. Agora, férias, afastamentos e bloqueios que alcançam a semana de referência deixam a pessoa ausente nesses dias da semana em todo o padrão (fora da cobertura, inclusive na proposta); períodos fora dessa semana não alteram o padrão. Em ambos os casos há um aviso nos pontos de atenção (`PERIODO_PADRAO_FIXO`). Na escala dinâmica, na proposta, na busca de ajustes e nas edições manuais, o afastamento já era respeitado.
- **Exportar para o suporte (somente Admin):** botão no cabeçalho baixa o preenchimento aberto em JSON (`formato: reescala-preenchimento`, com o estado completo — o mesmo salvo pelo sistema — e um cabeçalho de contexto). Por padrão anonimiza (nomes → “Colaborador NN”, empresa → “Empresa Exemplo”, CNPJ zerado; remove CTPS, série, código, endereço e linhas originais da importação) sem alterar horários, funções, cargas, datas ou regras; opção de incluir a escala gerada e a proposta. O estado exportado pode ser carregado de volta para reproduzir o cenário (`ui/exportar-suporte.js`).
- **Regime fora do 6×1 mantido na proposta:** quem está com o horário individual em uso fora do 6×1 (outro número de dias na semana ou regime em ciclo, ex.: 12×36) não bloqueia mais a conversão: segue com os mesmos dias, horários e ciclo na proposta, sem mudança automática (nem pela busca de ajustes, equilíbrio de intervalos ou realocação de habilitados), e o restante da equipe é convertido. Um aviso agrupado por situação aparece no resultado e nas premissas do PDF do empregador; a validação legal continua conferindo esse regime na fase da EC 141. Se ninguém estiver em 6×1, a conversão explica que não há o que converter.
- **Empresa 24 horas** (aba Jornada, “A empresa funciona 24 horas”): o funcionamento vai de 0h a 24h, com turnos que podem passar da meia-noite, e os horários da Jornada passam a ser o turno padrão de quem não tem horário individual. Na Cobertura, início igual ao fim (ex.: 00:00 a 00:00) vale 24 horas. Entrada igual à saída sem a opção mostra um aviso (o dia ficaria sem duração).
- **Duração do almoço da empresa** (aba Jornada, quadro “Almoço: duração e janelas de início”): de 1h a 2h (30 e 45 min só com intervalo reduzido em ACT/CCT). Na proposta 5×2, vale para quem trabalha mais de 6h no dia e não usa o horário individual: substitui o intervalo do horário da empresa ou, se ele não tiver intervalo, o mínimo legal. “Estender a jornada (mantém o almoço)” preserva essa duração; “Reduzir o almoço” pode diminuir até o mínimo legal para completar a carga. Vazio: comportamento anterior. O PDF do empregador mostra o resultado da proposta no mesmo visual do site (cartão da decisão, indicadores, contratação em quadro tracejado).
- **Função principal primeiro:** a função é ocupada primeiro por quem a tem como principal; quem a tem como secundária (habilitado) só preenche o que faltar. Na proposta, um titular só é realocado se a própria função não ficar descoberta, e realocações que deixaram de ser necessárias são desfeitas. Na busca de ajustes, ao final, cada dia em função secundária volta à função de antes quando a falta total não aumenta, e trocas cruzadas (um caixa como repositor e um repositor como caixa no mesmo dia) viram troca de horários, conferida pelas regras legais.
- **Replicar restrições individuais:** no quadro de restrições de um colaborador, “Replicar estas restrições para outros colaboradores” escolhe as partes (períodos, dias indisponíveis, folgas obrigatórias, horários permitidos), o modo (acrescentar ou substituir) e as pessoas, com seleção em massa. Quem ficaria com restrições conflitantes não é alterado e aparece no resumo.
- **Relatórios da proposta:** o PDF do empregador abre com o resultado da proposta (decisão, horas-pessoa descobertas antes e depois, incompatibilidades, próximo passo, contratação incluída ou sugerida, horas descobertas por função com a sugestão, capacidade por função, antes e depois por colaborador e premissas). Pessoas a contratar aparecem em destaque laranja no empregador, no quadro e no PDF individual. Os textos do resultado são os mesmos da tela (`shared/resultado-proposta.js`).
- **Revezamento quinzenal equilibrado:** a semana do sábado e o dia útil de folga alternam dentro de cada função, e a escolha dos planos tem um critério de equilíbrio (depois de legalidade, carga e cobertura): diferença entre sábados por função e concentração das folgas úteis.

## Intervalos equilibrados por função — 01/12/2026

- **Almoços espalhados como o rodízio dos domingos:** a proposta 5×2 distribui os intervalos de cada função e dia para não deixar a operação descoberta (`domain/equilibrio-intervalos.js`, substitui a busca limitada anterior e a separação só para funções sem cobertura).
- **Critério, em ordem:** falta em relação ao mínimo cadastrado; concentração dessa falta; minutos com a função sem ninguém trabalhando; pausas simultâneas; menor deslocamento do horário original.
- **Lei primeiro:** só horários permitidos (janelas de almoço, intervalo mínimo legal ou do ACT/CCT, tempo de trabalho antes e depois, restrições individuais); entrada, saída, duração da pausa e horas não mudam; dias editados manualmente e ciclos importados são preservados.
- **Previsível para o colaborador:** cada pessoa recebe o mesmo almoço nos dias com o mesmo turno e dia da semana; na escala dinâmica, um ajuste por data só acontece quando reduz falta de cobertura ou evita a função vazia. No padrão fixo, o horário se repete no mesmo dia da semana.
- **Mais rápido e sem limite de tentativas:** cálculo incremental por função e dia (ex.: 40 caixas — antes 28 de 32 almoçavam às 12h; agora 8 por horário, com 44% menos falta de cobertura).

## Central de Soluções e tutorial atualizado — 01/12/2026

- **Central de Soluções (`/ajuda`)**: página pública de documentação, aberta pelo ícone **?** no menu lateral (nova aba). Índice lateral por módulo, busca sem acento, trilha, anterior/próximo e endereço próprio para cada assunto (`/ajuda#/modulo/assunto`). São 13 módulos e 67 assuntos planejados em `ajuda/conteudo.js`; todos já existem com o aviso **Em construção** até receberem o passo a passo com prints (marque o 4º item do assunto como `true` quando o conteúdo estiver pronto).
- **Módulo Primeiros passos completo** (6 assuntos): o que é o Reescala, acesso/login/senha, termos de uso, menu lateral/etapas/tema, tutorial guiado e onde os dados ficam salvos, com 22 prints anotados (destaques numerados). Os textos ficam em `ajuda/paginas/primeiros-passos.js` e os prints em `ajuda/img/primeiros-passos/`. Para refazer os prints depois de mudar a interface: `npm run capturas:ajuda` (servidor simulado no navegador, dados 100% fictícios).
- **Módulo Empresas e usuários** (4 de 5 assuntos): cadastrar, abrir, editar, arquivar e trocar de empresa (com CNPJ travado após o primeiro uso, plano e marca do escritório); preenchimentos e revisões (salvar, cópia, conflito, excluir); diagnóstico da empresa (etapas, confirmada/estimativa/pendente, importar do preenchimento, conferência, revisões e PDF); usuários e permissões (perfis, convite de 7 dias, empresas autorizadas, link de senha de 24 horas, inativação). São 24 prints em `ajuda/img/empresas/`, texto em `ajuda/paginas/empresas.js`. O assunto **Preenchimento pelo cliente** continua “Em construção”, porque a funcionalidade ainda não existe no sistema. O script de prints aceita o módulo como argumento: `npm run capturas:ajuda -- empresas` (sem argumento, gera todos).
- **Módulo Período e modelo de escala completo** (3 assuntos): escala mensal dinâmica × padrão fixo (o que muda em cada etapa e quando o padrão fixo não serve), mês, ano e dia de início da escala atual, semanas completas, mês que atravessa a mudança de fase e o mês da proposta 5×2, e a data de referência do padrão fixo (fase legal, vigência do ACT/CCT e a semana usada nas contas). São 6 prints em `ajuda/img/periodo/`, texto em `ajuda/paginas/periodo.js` (`npm run capturas:ajuda -- periodo`). O aviso da referência legal no padrão fixo passou a mostrar a data no formato dd/mm/aaaa.
- **Módulo Colaboradores completo** (7 assuntos): cadastro manual e edição na lista, horário individual por dia, importação pelo modelo CSV (colunas, limites e mensagens de erro), Domínio (Quadro de Horário de Trabalho .xls/.xlsx, prévia, confirmação da empresa pelo CNPJ e pendências), SCI (Horário de Trabalho em PDF, CNPJ obrigatório), carga contratual/sexo/admissão e seus efeitos, funções e funções habilitadas, e restrições individuais (períodos, dias, folgas, horários e replicação). São 14 prints em `ajuda/img/colaboradores/`, gerados com os arquivos fictícios de teste da Domínio e da SCI (`npm run capturas:ajuda -- colaboradores`).
- **Módulo Tipo de escala, ACT/CCT e feriados completo** (6 assuntos): tipos de escala e quais convertem (equipe mista mantida fora do 6×1), referência legal e base de compensação; ACT/CCT com os requisitos de validade (identificação, vigência, compatibilidade com a EC 141 e cláusula), compensação diária, domingo igual para homens e mulheres e intervalo reduzido (com a validação de cada caso); acordo individual (8 a 10h, riscos); feriados nacionais e locais, feriado trabalhado, política do feriado não trabalhado e abono no resumo semanal. São 7 prints em `ajuda/img/instrumentos/` (`npm run capturas:ajuda -- instrumentos`).
- **Módulo Jornada e funcionamento completo** (6 assuntos): horário de funcionamento como limite da proposta (cálculo do limite por dia com turno individual, margens e 24 horas), horário por dia da semana, dois turnos e turno ininterrupto, jornadas noturnas e após a meia-noite, atividades fora do horário por colaborador e almoço (duração e janelas de início). São 6 prints em `ajuda/img/jornada/` (`npm run capturas:ajuda -- jornada`).
- **Módulo Folgas e domingos completo** (5 assuntos): modelos de folga da escala atual (rotativas, fixas, sábado e domingo) e da proposta (rodízio, revezamento quinzenal do sábado com os bloqueios, sábado e domingo fixos), dias permitidos para a rotação e a exceção do domingo legal, regras do domingo de repouso (comércio, empregadas, demais, ACT/CCT e autorização municipal), equilíbrio dos domingos por função e seleção em massa. São 6 prints em `ajuda/img/folgas/` (`npm run capturas:ajuda -- folgas`).
- **Módulo Cobertura operacional completo** (3 assuntos): quando ativar e o que muda sem cobertura (referência estimada pela escala atual), cadastro das faixas com as regras de cálculo (dias, virada do dia, 24h, sobreposição pelo maior mínimo, funções habilitadas, intervalos e feriados) e a leitura no resultado (relatório da escala atual, conclusões da proposta, análise da equipe e o que fazer com as faltas). São 5 prints em `ajuda/img/cobertura/`, com o preenchimento fictício "equipe enxuta" para mostrar lacunas (`npm run capturas:ajuda -- cobertura`).
- **Módulo Legislação e pendências completo** (4 assuntos): EC 141 (fases, semana de transição, contratos de até 40h, enquadramentos individuais dos arts. 2º, 8º e 9º), liminar do STF nas ADIs 8041/8042 (42h em até 8h24 sem ACT/CCT e o que fazer quando a opção está bloqueada) e o Decreto 13.173/Portaria MTE 2.041 (tabela do que o sistema aplica), pendências de preenchimento (ponto na etapa, bloqueio da geração e tabela das mais comuns) e pontos de atenção por nível, além de descansos, intervalos e limites (diário, semanal, interjornada de 11h/35h/59h e intrajornada). São 6 prints em `ajuda/img/legislacao/` (`npm run capturas:ajuda -- legislacao`).
- **Módulo Proposta 5×2 completo** (6 assuntos): gerar e comparar (o que a proposta respeita, o resultado e a proposta desatualizada), distribuição das folgas (rodízio, revezamento quinzenal do sábado e sábado e domingo fixos), folga consecutiva periódica (regras, bloqueios e a tabela do ciclo), completar a carga diária, prioridade carga × cobertura e remanejamento de habilitados (regras e a marca “Função” na grade). São 8 prints em `ajuda/img/proposta/` (`npm run capturas:ajuda -- proposta`).
- **Módulo Resultado e ajustes completo** (7 assuntos): resumo e abas do resultado, edição de dias na grade (status T/F/FE/FC, horários, troca de dois dias, revisão da edição manual), replicar horário (alcance e encaixe em dias reduzidos), busca de ajustes de cobertura (resultados possíveis e o que ela respeita), marcas dos cards, aba Análise e simulação de contratação. São 11 prints em `ajuda/img/resultado/` (`npm run capturas:ajuda -- resultado`); a pessoa “A contratar” do print vem da simulação manual de 40h.
- **Módulo Documentos e exportação** (4 de 5 assuntos): os PDFs da proposta e da escala atual (cabeçalho, marca do escritório, rodapé, nomes dos arquivos), o PDF do empregador, o quadro da escala com a ordem alfabética ou por função e os termos aditivos (cláusulas, PDF/Word, prévia). São 10 imagens em `ajuda/img/documentos/`, incluindo páginas reais dos PDFs fictícios convertidas com o `pdftoppm` (`npm run capturas:ajuda -- documentos`). O assunto **Exportar CSV** continua “Em construção”: a exportação da escala em CSV não está disponível na tela.
- **Módulo Dúvidas frequentes completo** (4 assuntos): a busca não chegou à solução manual (limites, regras e "Entenda a busca"), equipe insuficiente (o que conferir antes de contratar e a simulação), domingo fora dos dias permitidos (exceção do domingo legal) e dados não encontrados (empresa aberta, cópia do navegador, recuperação e mensagens comuns). São 6 prints em `ajuda/img/duvidas/` (`npm run capturas:ajuda -- duvidas`).
- **Datas em dd/mm/aaaa nos pontos de atenção e na Análise da equipe:** as mensagens de validação (tela da escala atual e da proposta, PDF do empregador e PDFs individuais) e os textos da aba Análise da equipe (diagnóstico da equipe, por exemplo “Semana de 04/01/2027”, premissas, rateio e tabelas) exibem as datas como 28/12/2026 em vez de 2026-12-28 (`datasBR` em `shared/formatacao.js`). O agrupamento e as referências continuam usando a data interna; no padrão fixo, segue o nome do dia da semana.
- **Tutorial guiado com 12 etapas**: inclui as condições de ACT/CCT e o acordo individual, as atividades fora do horário por colaborador, as janelas de almoço, os dias de rotação absolutos com a exceção do domingo legal, as opções da proposta (folga consecutiva, completar a carga, prioridade) e uma etapa final com resultado, busca de ajustes, simulação de contratação e documentos. No padrão fixo são 11 etapas (sem Feriados).

## Termos de Uso e Privacidade (LGPD) — 01/12/2026

- **Página pública `/termos`** (consulta a qualquer momento, antes e depois do login): Termos de Uso (ferramenta de apoio, responsabilidade do usuário, termos aditivos como modelos de referência, limitação de responsabilidade ao valor pago nos últimos 12 meses, disponibilidade, propriedade intelectual, alterações e aceite registrado, foro) e Privacidade/LGPD (papéis de controlador e operador, dados tratados, finalidades e bases legais, minimização e dados sensíveis, segurança, fornecedores e transferência internacional, retenção, direitos dos titulares, incidentes e contato). Links no login, no rodapé do sistema e na página Sobre.
- **Aceite no primeiro acesso** (login individual): modal com o resumo, link para os termos completos e “Li e aceito”; sem aceitar, só é possível sair. O aceite fica registrado no banco com a versão, a data e a hora e o navegador (migração **023_termos_uso.sql**); uma nova versão (`TERMOS_VERSAO` em `ui/aceite-termos.js`) pede novo aceite. Antes da migração no banco, o sistema não bloqueia.

## ACT/CCT: domingo igual para homens e mulheres e intervalo reduzido; seleção em massa — 01/12/2026

- **Condições do ACT/CCT (aba Tipo de escala):**
  - **Repouso no domingo com a mesma regra para homens e mulheres** + **Domingo de repouso ao menos a cada (semanas)** (2 a 5; ex.: 4 = um por mês). Com o instrumento vigente, substitui o revezamento quinzenal das empregadas (art. 386) e o preferencial de 4 semanas; no **comércio**, o limite legal de 3 semanas (Lei 10.101/2000) continua prevalecendo.
  - **Intervalo intrajornada reduzido (art. 611-A, III, da CLT)** + **Intervalo mínimo previsto na convenção (min)** (30 a 59). Com o instrumento vigente, jornadas acima de 6h aceitam o intervalo da convenção (pendência `INTRAJORNADA_REDUZIDO` para conferir a cláusula); a proposta e a busca podem reduzir o almoço até esse mínimo. Função `intervaloMinimo` em `domain/ec141.js`.
- **Selecionar todos / Remover seleção** (`ui/selecao-em-massa.js`): dias operacionais, dias permitidos para folga, dias de uma faixa de cobertura, feriados trabalhados, funções habilitadas do colaborador, dias no diálogo de replicar horário, dias e opções múltiplas do diagnóstico e cláusulas do termo aditivo. Cada item passa pelo mesmo tratamento do clique individual (regras e salvamento iguais).

## Domingos de repouso diluídos em cada função — 01/12/2026

- **Problema:** o rodízio dominical legal (comércio a cada 3 semanas, empregadas a cada 2, demais a cada 4) usava a posição do colaborador na lista geral. Conforme a ordem do cadastro, as pessoas de uma mesma função caíam no mesmo domingo (ex.: 6 motoboys: um domingo com 1 trabalhando, outro com 6).
- **Correção** (`domain/descanso.js`): em qualquer empresa que funcione aos domingos, cada função tem seu rodízio equilibrado: cada pessoa recebe a semana do ciclo em que menos colegas da mesma função já folgam (primeiro as de ciclo menor). A presença dominical de cada função varia no máximo em uma pessoa de um domingo para outro, sempre cumprindo a regra legal de cada um. Quando faltam pessoas para cobrir o domingo, a lacuna continua aparecendo.

## Quebras de página por função nos relatórios PDF — 01/12/2026

- **Quadro da escala (agrupado por função):** uma função (título e colaboradores) não fica dividida entre páginas; se não couber no resto da página, vai inteira para a próxima, com o título da semana repetido como “(continuação)” e o cabeçalho da tabela. O título da semana fica sempre junto do primeiro grupo. Em ordem alfabética, cada colaborador fica inteiro na página.
- **PDF do empregador:** colaboradores agrupados por função (título com a quantidade) e, dentro dela, pelo nome. A função inteira vai para a próxima página quando não cabe; se ela for maior que uma página, cada colaborador fica com todas as suas linhas na mesma página.
- Implementação: `tabelaAgrupada` em `export/pdf.js` mede cada grupo antes de desenhar (página de medição com a mesma largura) e decide a quebra.

## Resultado da busca recolhível e campo de admissão — 01/12/2026

- **Buscar ajustes de cobertura:** todas as informações do resultado (resumo, indicadores, limites, explicação da busca, prévia das alterações e conferências) ficam numa seção recolhível, com um resumo das lacunas no título. Os botões de ação (buscar, cancelar, desfazer e **Aplicar ajustes sugeridos**) ficam fora dela. A seção vem aberta e a escolha de recolher é lembrada neste navegador. O registro da última busca aplicada também fica recolhível.
- **Admissão no cadastro do colaborador:** ao digitar a data, o navegador avisa a cada data parcial válida (ex.: ano 0002), e a lista era redesenhada, tirando o foco do campo. Agora as datas (admissão e início do ciclo) atualizam só os textos dependentes, sem redesenhar a lista.

## Atividades antes da abertura e depois do fechamento por colaborador — 01/12/2026

- Na aba Jornada, “Atividades antes da abertura ou depois do fechamento” virou um interruptor: **Há colaboradores com atividades antes da abertura ou depois do fechamento**. Ligado, mostra a lista dos colaboradores com **Antes da abertura (min)** e **Depois do fechamento (min)** (0 a 240, de 5 em 5). A proposta e a busca de ajustes usam esse tempo **só para essas pessoas**; os demais ficam no horário da empresa.
- Preenchimentos antigos com a margem geral passam automaticamente para o novo formato (a margem geral vira a de cada colaborador, que pode ser ajustada). Campos no colaborador: `margemAntes`, `margemDepois`; no estado: `atividadesForaHorario`. Função `margensForaHorario` em `domain/janelas-planejamento.js` (sem pessoa, por exemplo na conferência geral, vale a maior margem informada).
- DEMO da lanchonete: cada colaborador com 30 min depois do fechamento.

## Horário da empresa como limite e opção “manter o horário de hoje” — 01/12/2026

- **Turno de um colega não estende o dia dos demais:** o funcionamento usado para planejar cada pessoa é o horário da aba Jornada unido apenas ao turno importado **dela**. Antes, a união de todos os turnos importados valia para todos: se alguém trabalhava até 01h, os demais podiam ser estendidos até 01h mesmo com a empresa fechando às 00h. Atividades fora do horário continuam pela margem antes/depois (aba Jornada). O DEMO da padaria passou a declarar o funcionamento completo (06h às 20h30).
- **Dia acima de 4h sem intervalo declarado** (ex.: 19h–00h): a proposta prevê 15 min de pausa (dia de até 6h), inclusive para contratos de 44h, em vez de cortar o dia para 4h. A pausa de 1h inventada continua só para contratos abaixo de 44h; dias de até 4h sem pausa (ex.: sábado 08h–12h) não mudam.
- **Completar a carga diária › “Manter o horário de hoje (só ajustar as folgas)”:** mantém entrada e saída atuais e só cria o segundo repouso; não estende nem antecipa o dia para chegar a 42h. A carga semanal pode ficar abaixo do contrato, sem redução salarial — útil quando a equipe já trabalha menos que a carga contratada.

## Dias da rotação absolutos; domingo legal como única exceção — 01/12/2026

- **Lista absoluta:** na folga rotativa, as folgas só vão para os dias marcados em “Dias permitidos para rotação”, na geração, na proposta 5×2 e na busca de ajustes. Se não bastarem para cobrir a operação, o horário fica descoberto. A busca também não troca de dia uma folga que está fora da lista (ex.: o domingo de repouso legal). O revezamento quinzenal do sábado fica indisponível se o sábado não estiver na lista.
- **Única exceção — domingo previsto em lei:** quando a empresa funciona aos domingos, o rodízio dominical prevalece sobre a lista para todos: comércio a cada 3 semanas (Lei 10.101/2000), empregadas a cada 2 (art. 386 da CLT) e os demais a cada 4 (Portaria MTE 2.041/2026, art. 5º, § 5º). Antes, fora do comércio, o domingo só entrava se estivesse na lista. Outra proteção legal mantida: nunca sete dias seguidos de trabalho (folga de segurança, com alerta).
- **Folga fixa de todos (ex.: segunda):** marque a segunda como dia em que a empresa não funciona (aba Jornada); a outra folga roda nos dias marcados (ex.: terça a quinta). Para folga fixa de uma pessoa só, use a restrição individual do colaborador.

## Dias permitidos de folga respeitados na proposta e na busca — 01/12/2026

- **Problema:** para quem tem **horário importado** (perfil individual), a proposta 5×2 usava as folgas do perfil (ex.: só o domingo) em vez dos **Dias permitidos para rotação** da aba Folgas, e colocava a nova folga em qualquer dia (geralmente o sábado). Na **folga fixa**, os dias marcados também eram ignorados na proposta.
- **Correção** (`domain/conversao.js`, `domain/ajustes-cobertura.js`): os dias marcados na aba Folgas valem para todos, inclusive horários importados, na geração da proposta e na busca de ajustes (`diasFolgaProposta`). Na folga fixa, os dias marcados restringem a nova folga quando bastam para as folgas da 5×2; se não bastam (ex.: só o domingo, com a empresa fechada no domingo), a nova folga pode ir para qualquer dia de funcionamento. Exceções que continuam valendo: feriados não trabalhados e, no comércio, o domingo de repouso a cada 3 semanas (Lei 10.101/2000).

## Acordo individual de compensação e compensação semanal na busca de ajustes — 30/11/2026

- **Acordo individual de compensação** (Configuração inicial › Base para compensação): nova opção “Acordo individual de compensação — hipótese em debate”, com **Permite compensação de jornada entre os dias da semana** e **Limite de horas por dia** (8h a 10h). Com a permissão, o limite diário passa a ser o do acordo (nunca menor que o geral, ex.: 8h24 na fase de 42h); a proposta e a busca de ajustes podem compensar horas entre os dias. A validação registra a pendência `ACORDO_INDIVIDUAL` (hipótese defendida por parte dos especialistas, sem confirmação; formalizar por escrito), e o termo aditivo traz a cláusula de compensação por acordo individual. Não exige os dados do ACT/CCT. Funções em `domain/ec141.js`: `acordoIndividualValido`, `compensacaoDiariaAutorizada`.
- **Compensação semanal na busca de ajustes** (`compensacao_semanal`): para lacunas num dia de funcionamento reduzido (ex.: sábado 07:30–14:00), a pessoa da função passa a trabalhar nesse dia (pausa pela duração), folga num dia útil da mesma semana e as horas que sobram são distribuídas nos demais dias até o limite diário — a carga semanal não muda. O arranjo vale em todas as semanas do mês em que for possível. Combinado com outras operações, leva duas pessoas ao sábado com folgas em dias úteis diferentes (o caso do caixa que antes só se resolvia à mão). Sem ACT/CCT ou acordo, o limite continua 8h/8h24 e o movimento só ocorre se couber nele.
- O limite inferior da busca e a explicação do “sábado curto” passaram a considerar essa compensação, em vez de declarar o sábado inevitável.

## Replicar horário em semanas diferentes e no sábado reduzido — 30/11/2026

- O diálogo **Replicar este horário?** ganhou o alcance **Todos os dias de trabalho do mês (mesmo nas semanas com folga em outros dias)**, além de “dias da semana marcados, em todas as semanas” e “só nesta semana”. Antes, a replicação seguia apenas os dias da semana marcados e não alcançava os dias que só são trabalhados em algumas semanas (ex.: revezamento de folgas).
- **Dias com funcionamento reduzido** (ex.: sábado 08:00–12:00): o horário é encaixado no funcionamento desses dias, com a pausa pela duração (sem pausa até 4h, 15 min até 6h, 1h acima), e o diálogo mostra a prévia (ex.: “Sábado: 08:00–12:00 (sem intervalo)”). A opção pode ser desmarcada; nesse caso esses dias ficam de fora, com o motivo.
- Já vêm marcados os dias que tinham o mesmo horário, inclusive a versão reduzida dele no sábado; quando todos estão marcados, o alcance padrão é “todos os dias de trabalho do mês”. Ao final, o aviso lista os dias encaixados no funcionamento reduzido e os que não puderam receber o horário.

## Empresa aberta mantida ao recarregar a página — 30/11/2026

- **Problema:** o navegador guarda uma cópia local de cada preenchimento aberto (com escalas e proposta). Quando o espaço do navegador (cerca de 5 MB) acabava, abrir outra empresa não conseguia gravar a cópia e, por segurança, a empresa anterior continuava registrada; ao dar F5, voltava a empresa antiga (ex.: Lanchonete DEMO).
- **Correção** (`state/workspace.js`, `main.js`): sem espaço, o sistema descarta primeiro as cópias de recuperação e depois as cópias locais de outros preenchimentos já salvos no servidor (que são reabertos de lá). Nunca descarta a cópia em uso, envios pendentes nem preenchimentos novos ainda não salvos. A empresa escolhida fica sempre registrada; se ainda assim a cópia não couber, ao recarregar o preenchimento salvo é reaberto pelo servidor.

## Progresso da busca de ajustes no overlay de carregamento — 30/11/2026

- Durante “Buscar ajustes de cobertura”, o overlay de carregamento mostra a barra de progresso e a descrição (“N alternativas avaliadas · N ajustes encontrados · sequências de até N operações”), atualizadas em tempo real. Antes, a barra ficava no painel, escondida atrás do overlay. Qualquer operação que marque a área de progresso com `data-loading-progresso` aparece da mesma forma (`ui/loading.js`).

## Aba “Análise” organizada em seções recolhíveis — 30/11/2026

- A aba **Análise** da proposta mostra seções recolhidas, cada uma com um contador e um resumo de uma linha: **Rodízio da folga consecutiva** (no topo, com os botões “Gerar mês”), **Diagnóstico da equipe e contratação**, **Folgas e repousos**, **Ajustes e premissas da proposta**, **Distribuição da carga semanal** e **Tabelas detalhadas**. A borda e o contador ficam em laranja quando há algo a conferir (ex.: horários descobertos, janelas de almoço não preenchidas).
- **Expandir tudo / Recolher tudo** no topo; as seções abertas continuam abertas ao gerar outro mês. O indicador “Horas-pessoa descobertas” do resumo abre a análise já com o diagnóstico da equipe expandido. Na impressão, tudo aparece expandido.

## Contratação de folguista (coringa, contrato intermitente) — 04/12/2026

- **Onde:** Resultado da proposta › **Simular contratação** › bloco **Folguista (coringa, contrato intermitente)**. Marque as funções que ele pode cobrir (todas vêm marcadas) e a quantidade (até 5) e clique em **Incluir folguista na proposta**. Não há carga semanal: ele entra como “A contratar N — Folguista (intermitente, cobre X e Y; 77h convocadas em 21 dias no mês)”, em destaque laranja nos relatórios, fora da escala atual e dos termos aditivos.
- **Convocação** (`convocarFolguistas`, `domain/folguista.js`): contrato intermitente (art. 452-A da CLT). Depois que a proposta da equipe está pronta (folgas, horários, almoços), o folguista é convocado só onde a equipe deixa lacunas nas funções marcadas. Para cada dia, o turno é o trecho que cobre mais lacuna com menos tempo ocioso (convocação mínima de 2h; só convoca se cobrir ao menos 30 min). Limites: até 10h de trabalho no dia (o que passar de 8h é hora extra do art. 59, mostrada como informação na validação), o limite semanal da fase, os repousos da escala (no 5×2, no máximo 5 convocações por semana), intervalo legal (15 min acima de 4h; mínimo legal acima de 6h, na posição que menos atrapalha) e as demais regras da validação legal — um dia que gere erro legal deixa de ser convocado. Na semana com limite apertado, ficam os dias que mais cobrem. Os demais dias aparecem como **Não convocado**. Sem meta semanal: não há alerta de horas abaixo do alvo.
- **Funções no turno:** o horário é dividido entre as funções conforme o que falta em cada momento (ex.: 11:00–12:36 Caixa e 12:36–14:21 Atendente); trechos com menos de 30 min não viram troca de função.
- **Almoços coordenados** (`coordenarAlmocosParaFolguistas`): antes da convocação, em cada data, os almoços da equipe nas funções do folguista podem mudar (só para horários permitidos) quando isso permite que uma única convocação cubra mais lacunas com menos horas. Não se aplica ao padrão fixo.
- A busca de ajustes não altera as convocações. Funciona melhor com a **cobertura operacional cadastrada**; sem ela, não há lacunas para convocar.
- **PDF do empregador:** logo após o resultado da proposta, a seção “A contratar N — Folguista: convocações para cobrir a equipe” traz o resumo (convocações, horas, horas por função, aviso de antecedência de 3 dias) e a tabela com os dias agrupados (mesmo horário, funções e cobertura), o horário, a função em cada trecho e quem ele cobre (folga ou almoço de cada colaborador da função). Montada por `resumoFolguista` em `rel.folguistas`.

## Sugestão de contratação por função, com carga e horário — 30/11/2026

- **Resumo em “Simular contratação”:** tabela com as horas-pessoa descobertas por função no mês da proposta, a semana mais descoberta, quantas pessoas faltam ao mesmo tempo e a sugestão do sistema, com o botão **Incluir sugestão**. O painel abre sozinho quando há horas descobertas.
- **Como a sugestão é calculada** (`domain/estimar-contratacao.js`): a k-ésima pessoa cobre os minutos em que faltam ao menos k pessoas. Para cada dia da semana, o horário sugerido vai do primeiro ao último minuto descoberto, com turno mínimo de 4h, a pausa legal (15 min acima de 4h; 1h acima de 6h) e dentro do funcionamento. A carga contratual é o que cabe nesses horários em até cinco dias, em horas inteiras (arredondada para baixo), limitada à carga da fase. Ex.: almoço descoberto de segunda a sexta e o sábado inteiro → 1 pessoa de 21h (Seg a Sex 10:00–14:00; Sáb 08:00–14:00).
- A pessoa incluída pela sugestão trabalha nesses horários na proposta. A contratação sugerida automática (capacidade insuficiente) usa o mesmo cálculo, em vez da carga cheia da fase.

## Ordem do quadro da escala (PDF) — 30/11/2026

- Ao clicar em **Baixar quadro da escala (PDF)**, um modal pergunta a ordem dos colaboradores: **Ordem alfabética** (padrão) ou **Agrupado por função principal** (um bloco por cargo, com título e quantidade, em ordem alfabética dentro de cada função). A última escolha fica marcada na próxima vez. Módulos `ui/ordem-quadro.js` e `export/pdf-quadro.js`.

## Altura dos cards após a busca e simulação manual de contratação — 30/11/2026

- **Cards sem crescer após "Buscar ajustes de cobertura":** todos os cards do quadro têm a mesma altura (a do maior card). Os avisos “Ajuste de cobertura aplicado”, “Intervalo sugerido para cobertura” e “Intervalo ajustado ao expediente” ocupavam uma linha cada; um card com avisos aumentava todos. Agora viram símbolos no canto do card (↻, ⇄, ↓), com o texto completo ao passar o mouse e para leitor de tela, e uma legenda abaixo do quadro. A função do dia com alocação parcial mostra só o período em outra função (ex.: “Caixa 11:00–12:00”); a descrição completa fica no título.
- **Simular contratação:** além da sugestão automática (que só aparece quando falta capacidade), o resumo da proposta tem **Simular contratação**, sempre disponível: escolha a função, a carga semanal e a quantidade e clique em **Incluir na proposta**.

## Janelas de início do almoço na aba Jornada — 30/11/2026

- **Janelas cadastradas pela empresa:** a aba Jornada pede entre que horários o almoço (intervalo de 1h ou mais) pode começar, por exemplo 11:00 às 14:00. É possível adicionar mais de uma janela, para operação 24h ou turno noturno (ex.: 01:00 às 03:00), e a janela pode passar da meia-noite (23:00 às 02:00).
- **Onde vale:** a proposta 5×2, o rateio e a busca de ajustes de cobertura só posicionam o almoço dentro das janelas, sempre com ao menos 1h e no máximo 6h de trabalho antes e depois dele. Cada turno usa a janela que cabe nele; um turno em que nenhuma janela cabe usa a regra automática.
- **Sem janelas:** enquanto nada for preenchido, vale a regra automática anterior (almoço de 3h a 6h após a entrada). A aba Jornada mostra um aviso e a análise da proposta indica que as janelas não foram preenchidas. O preenchimento não bloqueia a geração.
- Os exemplos DEMO têm janelas preenchidas (escritório 11:00–14:00; lanchonete 19:00–23:00). Módulo `domain/politica-intervalo.js`.

## Almoços da mesma função, carga no almoço, prioridade de cobertura e ciclo da folga consecutiva — 30/11/2026

- **Almoços sem deixar a função vazia:** sem demanda cadastrada, a proposta escalona os almoços de quem tem a mesma função para que sempre fique alguém trabalhando (ex.: duas pessoas no caixa). O almoço pode começar de 3h a 6h depois da entrada (antes, até 5h), por exemplo entrada 07:30 e almoço às 13:00.
- **Completar a carga diária:** novo campo na proposta. *Estender a jornada* mantém o almoço e avança a saída (ou antecipa a entrada) até a carga do dia (ex.: 8h24). *Reduzir o almoço* mantém entrada e saída do horário atual e encurta o intervalo, até o mínimo de 1h; só estende a saída se nem assim couber.
- **Prioridade da proposta:** *Completar a carga semanal* (padrão) ou *Cobrir o funcionamento*. Com cobertura em primeiro lugar, a proposta escala, por exemplo, o sábado curto mesmo que a pessoa fique abaixo da carga semanal nessa semana (sem redução salarial), em vez de dar folga a todos no sábado e no domingo.
- **Habilitados na proposta:** quem é habilitado em outra função passa a cobrir as lacunas dela já na proposta, quando isso reduz o total de minutos descobertos. A análise lista as realocações e a grade mostra a função do dia. Módulo `domain/realocar-habilitados.js`.
- **Ciclo da folga consecutiva:** a nota da análise mostra uma tabela com os meses do ciclo (2 ou 3), quem tem a folga consecutiva em cada um e um botão **Gerar mês** para conferir a proposta de cada mês.

## Contratação na proposta, carga abaixo de 44h e exemplos em janeiro de 2027 — 28/11/2026

- **Contratação sugerida na proposta:** com capacidade insuficiente, o resumo da proposta sugere quantas pessoas contratar por função (pico de pessoas faltando ao mesmo tempo), com a carga da fase. **Incluir na proposta** gera a proposta de novo com “A contratar 1 — Função”, com horário e folgas na grade; **Remover contratações** volta ao quadro atual. As pessoas a contratar não entram na escala atual nem nos termos aditivos.
- **Carga abaixo de 44h mantida:** quem tem contrato menor (ex.: 22h) mantém a carga semanal em cinco dias. Se o horário atual não tem intervalo e o dia precisa passar de 4h, a proposta prevê 15 min (1h acima de 6h), como exige o art. 71 da CLT.
- **Exemplos DEMO em janeiro de 2027:** os cenários passam a usar janeiro de 2027 (fase de 42h). A Lanchonete ganhou 30 min de margem depois do fechamento para caber as 8h24.

## Padrão de horário, sábado, 42h antecipada, ACT/CCT e replicar horário — 28/11/2026

- **Busca de ajustes mantém o padrão:** na escala dinâmica, uma mudança de entrada, saída ou intervalo vale para todos os dias em que o colaborador tinha o mesmo horário no mês (na fixa, para o mesmo dia em todas as semanas). A busca não deixa horários diferentes de um dia para outro; em outro mês, a proposta pode ter outro horário. A cobertura alcançada pode ser um pouco menor que escalonando dia a dia, em troca de previsibilidade.
- **Sábado na proposta:** com cobertura cadastrada no sábado, o sábado sem intervalo e com mais de 4h15 recebe 15 min de pausa (até 6h de trabalho). Com ACT/CCT de compensação diária (até 10h), parte da equipe trabalha no sábado e folga num dia útil, e os demais dias sobem para fechar as 42h. Sem ACT/CCT, ninguém perde horas para trabalhar no sábado curto; a recomendação cita contratação, redução de carga sem redução salarial, ACT/CCT ou o revezamento quinzenal.
- **Margem de funcionamento (aba Jornada):** “Até quantos minutos antes da abertura / depois do fechamento”, para atividades fora do horário (pergunta do diagnóstico). A proposta pode usar esse tempo para completar a carga; a cobertura mínima continua no horário de atendimento.
- **42h antes de 16/12/2026:** “Simular fase de 42h” fica disponível também para meses antes da transição (ex.: início de dezembro ou novembro). Os dias anteriores a 16/12/2026 com mais de 8h viram pendência `ANTECIPACAO_42`: dependem de acordo de compensação no mês (art. 59, § 6º, da CLT) ou ACT/CCT.
- **ACT/CCT — quando preencher:** linha explicativa ao lado da base de compensação e quadro “Facultativo / Necessário” nas condições do ACT/CCT.
- **Replicar horário:** ao editar o horário de um dia na grade, o sistema pergunta se deve replicar para outros dias da semana (já marcando os que tinham o mesmo horário), só nesta semana ou em todas as semanas do mês. Folgas não mudam; dias que não aceitam o horário ficam de fora, com o motivo.

## Folga consecutiva periódica e turnos A/B com horário importado — 28/11/2026

**Folga consecutiva** (proposta): *Não prever*, *A cada 2 meses* ou *A cada 3 meses*. Com o domingo como folga fixa (empresa fechada aos domingos), em cada mês metade (ou um terço) de cada função recebe a segunda folga colada ao domingo — sábado ou segunda; no mês seguinte, outro grupo. No revezamento quinzenal, a semana de segunda a sexta já tem sábado e domingo; para o grupo do mês, a folga da semana com sábado fica na segunda. A nota da análise lista quem tem a folga consecutiva no mês. Indisponível com domingo aberto ou na escala fixa; ignorada com sábado e domingo fixos. Módulo `domain/folga-consecutiva.js`.

**Turnos A/B com horário importado** (correção): na proposta, quem tem horário individual importado (Domínio/SCI) passa a seguir os dois turnos da aba Jornada, alternando por semana — Turno A na entrada da empresa (ex.: 07:30) e Turno B na entrada declarada (ex.: 08:00). Antes todos ficavam no horário importado e o início do funcionamento ficava descoberto. Testes em `tests/folga-consecutiva.test.cjs`.

## Revezamento quinzenal do sábado na proposta — 28/11/2026

Em **Folgas da proposta**, além de *Distribuir para buscar cobertura — rodízio semanal* e *Fixar sábado e domingo*, há **Revezamento quinzenal do sábado**: em semanas alternadas, cada colaborador trabalha de segunda a sexta (folga no sábado) ou trabalha no sábado e folga em um dia útil. A busca escolhe o dia útil e a fase de cada um para cobrir todos os sábados. O sábado sem intervalo e com mais de 4h15 de funcionamento recebe 15 min de intervalo (art. 71, § 1º, da CLT), para usar o período aberto (até 6h de trabalho).

A semana com sábado reduzido fica abaixo do alvo semanal: isso aparece como **informação** (`REVEZAMENTO_QUINZENAL`), não como alerta de jornada, não conta como déficit na comparação nem na busca e não sugere redução de carga ou salário (art. 2º da EC 141). Compensar horas entre as duas semanas exige acordo de compensação ou ACT/CCT. Disponível na escala mensal dinâmica, com funcionamento de segunda a sábado e domingo fechado; fora disso a opção fica bloqueada com o motivo. Módulo `domain/revezamento-quinzenal.js`; testes `tests/revezamento-quinzenal.test.cjs` e `tests/browser-revezamento-quinzenal.cjs`.

## Quadro da escala em PDF e empresa aberta no cabeçalho — 27/11/2026

Ao lado do PDF do empregador (proposta e escala atual), o botão **Baixar quadro da escala (PDF)** gera um relatório simples só com a grade: uma tabela por semana (segunda a domingo), colaboradores nas linhas e, em cada dia, o horário com o intervalo ou a situação (folga, férias, feriado…). Na escala fixa, uma única tabela com o padrão semanal. Usa a marca do escritório como os demais PDFs. Módulo `export/pdf-quadro.js`; teste `tests/pdf-quadro.test.cjs`.

No computador, o cabeçalho mostra **Empresa aberta** com o nome da empresa, ao lado do botão de empresas e preenchimentos (oculto em telas estreitas).

## Etapa Conversão e comparação reorganizada — 27/11/2026

O resultado da proposta passou a ter três camadas, sem mudar as informações: (1) **resumo da decisão** compacto, com os indicadores (horas-pessoa descobertas, incompatibilidades, alertas) clicáveis; (2) **faixa de ações** sempre visível, com a busca de ajustes de cobertura (e desfazer) e os documentos (PDF do empregador, PDFs dos colaboradores, termo aditivo); (3) **abas**: *Escala proposta* (a grade, como antes), *Pontos de atenção* (incompatibilidades, conferências, “Confira a cobertura” e referência da 6×1, com contador), *Análise da equipe* (diagnóstico, rateio, domingos, tabelas) e *Conferência com o diagnóstico*. Textos longos ficaram em “Como funciona a busca” e “Sobre estes documentos”. As abas funcionam com teclado (setas, Home, End). Módulos: `ui/conversao-layout.js` e `assets/css/conversao.css`; teste `tests/browser-conversao-layout.cjs`.

## Conferência da proposta com o diagnóstico — 27/11/2026

Em **Conversão e comparação**, o painel **Conferência com o diagnóstico da empresa** carrega os diagnósticos da empresa aberta no servidor (o concluído mais recente primeiro; há seleção quando existem vários) e confere a proposta 5×2 com as respostas. Cada item mostra o nível — **divergência**, **alerta**, **conferir** ou **coerente** — e avisa quando a resposta é estimativa ou está pendente.

O que é conferido: trabalho em dia sem funcionamento, dia de funcionamento sem ninguém e trabalho fora do horário, considerando as atividades antes da abertura e depois do fechamento (q05/q06); mínimo de pessoas por função, dia e faixa, com a função ausente na equipe e a cobertura diferente da cadastrada (q11); alterações de entradas e saídas, intervalos, dias de folga e funções sem aceite da empresa, comparando com a escala atual (q27); ACT/CCT, vigência, 12×36, compensação diária e trabalho noturno (q24/q25); atividade de comércio (q23); multifunção, restrições e cargas (q17/q29/q26); mês da implantação e fase de 40h (q03); prioridade nº 1 (q32). Condições obrigatórias e preferências e respostas em texto livre (q28, q08, q14) aparecem como “conferir”. Disponível para Gerente e Admin, que consultam o diagnóstico. Não altera a escala nem o diagnóstico. Módulos: `diagnostico/conferencia.js` e `ui/conferencia-diagnostico.js`. Testes: `tests/conferencia-diagnostico.test.cjs` e `tests/browser-conferencia-diagnostico.cjs`. Sem migração SQL.

## Página de apresentação pública (/sobre) — 18/11/2026

`https://reescala.fintria.com.br/sobre` apresenta o sistema sem login: proposta de valor para a EC 141, como funciona em quatro passos, recursos, demonstrações com capturas fictícias, linha do tempo da transição, privacidade, público e contato pelo WhatsApp (33) 98857-1697, além do botão **Entrar**. Não cita sistemas contábeis específicos ("sistemas contábeis mais usados"). Tema claro/escuro compartilhado com o sistema e layout para celular.

Arquivos em `sobre/` (HTML, CSS próprio e imagens WebP), copiados pelo build para `dist/sobre`. O guard (`server/auth.js`) libera apenas `/sobre` e `/sobre/*`; aplicação, módulos e API continuam exigindo sessão. As capturas usam dados fictícios gerados a partir dos cenários DEMO. Testes: `tests/auth.test.cjs` (acesso) e `tests/browser-sobre.cjs`. Sem SQL, RPC, variável de ambiente ou alteração de DNS.

## Termo aditivo ao contrato de trabalho — 18/11/2026

Em **Conversão e comparação → Documentos da proposta 5×2**, o botão **Gerar termo aditivo** abre um modal com a lista de cláusulas. O usuário marca as que quer incluir e, no rodapé do modal, baixa os termos em **PDF** ou em **Word (.docx)**: um termo por colaborador, entregues em ZIP com um `LEIA-ME.txt`. A escolha fica guardada no navegador e a prévia na tela acompanha as cláusulas marcadas. O texto é preenchido com empresa, CNPJ, endereço, nome, cargo, CTPS/série (quando importados), o horário semanal da proposta (dias, entrada, intervalo, saída e horas) e as duas folgas. O **CPF do empregado** sempre fica em branco para preenchimento, na qualificação das partes e na assinatura. Todo o texto sai **justificado**; só o título é centralizado.

Cláusulas de adequação à EC 141 (preenchidas pela proposta): objeto, duração, horário e repouso semanal remunerado são **obrigatórias**; remuneração sem redução, com **salário em branco**; salário-hora (divisor); distribuição diária, quando a jornada passa de 8h, com **fundamento em branco** (preenchido apenas se houver ACT/CCT vigente cadastrado); segunda etapa de 40h a partir de 16/12/2027 (contratos acima de 40h). As duas últimas só entram para quem precisa. Cláusulas complementares (desmarcadas por padrão, texto fixo dos modelos de referência do escritório): colaboração com outras áreas (art. 456), compensação e prorrogação, horas extras, deveres, extinção e justa causa, transferência, viagens, eventos facultativos, atestados, responsabilidade por danos, celular, câmeras/LGPD, equipamentos corporativos, sigilo, uso de imagem e voz. Encerramento: disposições finais (marcada por padrão) e foro (local em branco). As cláusulas são numeradas na ordem do modal. Na escala dinâmica, o horário vem da semana mais frequente; se as folgas variam entre semanas, o termo remete à escala mensal.

É um **modelo de referência**, não um parecer jurídico: conferir com a assessoria jurídica e contábil e a convenção coletiva antes da assinatura. O Word é gerado diretamente pelo sistema (sem dependência nova). Módulos: `export/termo-aditivo.js`, `export/termo-aditivo-documentos.js` e `export/termo-aditivo-download.js`. Testes: `tests/termo-aditivo.test.cjs` e `tests/browser-termo-aditivo.cjs`. Sem migração SQL, RPC ou variável de ambiente.

## Importação do relatório da SCI Sistemas (PDF) — 18/11/2026

Em **Colaboradores**, a seção **Importar relatório da SCI Sistemas — Horário de Trabalho (PDF)** lê o relatório *Horário de Trabalho* exportado em PDF pela folha da SCI (SCI Visual Practice), até 5 MB e 50 páginas. A leitura ocorre no navegador com o pdf.js publicado localmente pelo build (`assets/vendor/pdf.min.mjs` e o worker), sem enviar o arquivo a serviços externos.

- São lidos escritório emissor, razão social, endereço, atividade (CNAE), código, nome, cargo, carteira de trabalho e série, a linha de dias com entrada/intervalo/saída (por exemplo, "Seg, Ter, Qua, Qui, Sex"), horários especiais (`*** SÁBADO : 08:00 as 12:00`) e o descanso semanal. Relatórios com várias páginas são reunidos.
- O relatório **não traz CNPJ nem data de admissão**. O **CNPJ é obrigatório** num campo próprio, validado antes de liberar a confirmação; no modo com servidor, a empresa é identificada por ele, como na Domínio. A admissão fica em branco.
- O resultado usa a mesma estrutura da importação Domínio: prévia com pendências, adicionar/substituir, horário individual por dia, sexo estimado pelo nome (≥ 99%) e identificação automática do modelo (por exemplo, 6×1 de segunda a sábado).
- PDFs que não sejam o Horário de Trabalho, arquivos que não sejam PDF, linhas de dias não reconhecidas e códigos repetidos com dados diferentes são recusados com explicação; horários inconsistentes ficam como pendência.

Módulos: `import/sci.js` (interpretação), `import/arquivo-sci.js` (leitura do PDF) e `ui/importar-dominio.js` (interface comum às duas fontes). Testes com PDF fictício gerado em memória: `tests/sci.test.cjs` e `tests/browser-sci.cjs`. Nova dependência fixada: `pdfjs-dist` 6.5.438. Sem migração SQL, RPC ou variável de ambiente.

## Feriados na escala dinâmica — 18/11/2026

Semanas com feriado deixavam de aplicar as 8h24 da fase de 42h: com a política padrão **Contar entre as folgas**, o feriado era abonado e, ao mesmo tempo, a outra folga era liberada para trabalho, resultando em cinco dias de cerca de 6h43. A escala fixa não tem feriados, por isso não apresentava o problema.

- O padrão de novos preenchimentos passa a ser **Manter folgas e acrescentar o feriado** (etapa Feriados): o feriado abona 8h24, as duas folgas continuam e os outros quatro dias ficam com 8h24. Preenchimentos salvos mantêm a opção escolhida.
- **Contar entre as folgas** foi corrigida: o feriado ocupa uma das folgas, sem abono, e a pessoa trabalha cinco dias de 8h24. Continua indicada para conferência de fundamento.

Regras **`ec141-2026-11-18-16`**: gere novamente resultados anteriores; os cadastros permanecem. Sem migração SQL, nova RPC ou variável de ambiente. Instaladores DEMO regenerados.

## Readequação por otimização global e funcionamento rígido — 18/11/2026

**Buscar ajustes de cobertura** passa a começar por uma **otimização global** (`domain/otimizador-cobertura.js`). Cada dia de cada colaborador é tratado como uma escolha entre opções válidas — entrada, início e duração do intervalo, função habilitada — e trabalho e folga podem ser trocados na mesma semana. Colegas podem trocar turnos entre si. A cobertura é calculada minuto a minuto de forma incremental, o que permite avaliar centenas de milhares de combinações em poucos segundos. A busca aceita pioras temporárias para sair de impasses e reinicia a partir da melhor solução enquanto houver tempo. Depois, as operações pontuais anteriores refinam o resultado. Toda proposta passa pelas validações completas antes da prévia; aplicar e desfazer funcionam como antes.

- **Prioridade:** menor lacuna total, mesmo com muitas mudanças. Uma lacuna menor pode mudar de horário, mas o total descoberto nunca aumenta. Entre soluções equivalentes, prefere horários próximos dos atuais.
- **Preservado:** horas de cada dia e da semana, quantidade de dias de trabalho, descansos, restrições, dias editados manualmente, folgas fixas e, no modelo fixo, a repetição semanal. Na escala dinâmica as folgas podem mudar de dia a cada semana; na fixa, são as mesmas em todas.
- **Comprovação:** a busca calcula um **limite inferior** da lacuna (pessoas disponíveis por minuto, horas do dia, almoços obrigatórios, início e fim do expediente, distribuindo os dias de trabalho da semana da melhor forma possível). Quando a sugestão atinge esse limite, aparece **Resultado ótimo comprovado**. A busca também termina assim que o atinge. Cada lacuna inevitável é explicada: demanda fora do funcionamento, falta de pessoas habilitadas, almoços obrigatórios ou início e fim do expediente.
- **Dias de funcionamento curto (ex.: sábado):** quando quem trabalha nesse dia não consegue completar o contrato (por exemplo, sábado das 08h às 12h com 42h semanais: máximo de 37h36), a busca e a comparação recomendam contratar colaborador(es) específico(s) para esse dia ou reduzir a carga contratual, **mantendo o salário** (art. 2º da EC 141).

**Funcionamento rígido (aba Jornada):** a proposta não estende mais a saída além do horário da empresa. Para completar a carga diária, o **intervalo é reduzido até 1h** (ex.: 08h–18h com 2h de almoço → 8h24 de trabalho com 1h36 de intervalo, saída às 18h). Se ainda não couber, a carga fica abaixo e aparece no rateio. Quando a saída já coincide com o fechamento, a entrada pode ser antecipada dentro do funcionamento. Turnos individuais cadastrados (por exemplo, quadro da Domínio) contam como horário em que a empresa está aberta. O cartão mostra **Intervalo reduzido para …** quando isso ocorre.

**Almoço:** o início fica entre 3h e 5h após a entrada para toda jornada acima de 6h (antes, só de 7h a 9h).

Regras **`ec141-2026-11-18-15`** (substituída por `ec141-2026-11-18-16`): gere novamente resultados anteriores; os cadastros permanecem. Sem migração SQL, nova RPC ou variável de ambiente.

## Busca única de ajustes e prévia recolhida — 18/11/2026

**Buscar ajustes de cobertura** reúne ajustes simples e sequências encadeadas, sem teto fixo de duas operações por tentativa. A busca tem janela de até **30 segundos**, cancelamento, limites de memória e até 12.000 avaliações; pode terminar antes se atender aos objetivos ou esgotar as alternativas mantidas. A explicação apresenta as propostas, seus horários e os motivos de descarte, sem cronômetro ou mensagens técnicas sobre o prazo. A escala só muda após conferir e aplicar uma prévia segura, respeitando funcionamento, jornada, descanso, habilitações e restrições. O botão separado de busca ampliada foi removido. [Funcionamento e limites](docs/explicacao-busca-cobertura.md).

**Escala atual / prévia avulsa** fica recolhida por padrão, incluindo botão de geração, exportações e quadro. A abertura depende do clique no título; gerar a proposta não expande essa área, e a recarga volta ao estado recolhido. A proposta 5×2 continua em destaque.

Validação: **622 testes unitários**, build e testes de navegador aprovados. Inclui sequências de três e cinco operações, prazo com relógio controlado, cancelamento, aplicação/desfazer, recarga, celular e prévia atual recolhida.

**Propostas concretas de redistribuição — 18/11/2026:** a busca verifica trocas completas entre dias mesmo quando uma configuração impede aplicá-las. No cenário com dois motoristas e dois vendedores e sábado descoberto, monta 20 propostas de rodízio e explica por que as folgas fixas bloqueiam cada uma, sem liberar essas folgas nem alterar a escala. A contagem vem de propostas distintas efetivamente verificadas; filtros prévios permanecem separados. Cronômetro e mensagens técnicas sobre o prazo foram removidos da interface. Validação atual: **625 testes unitários**, build e navegador aprovados.

## Explicação das tentativas de cobertura — 17/11/2026

Após **Buscar ajustes de cobertura**, abra **Entenda a busca: tentativas e impedimentos** para conferir as estratégias avaliadas, quantidades aceitas/descartadas, exemplos reais e a regra ou lacuna que impediu cada alternativa. A triagem separa bloqueios de configuração — como sábado/domingo fixos — de tentativas completas e mostra, quando aplicável, a conta do conflito entre sábado reduzido e referência contratual. O diagnóstico distingue falta de capacidade nas condições cadastradas de busca sem solução; não conclui contratação apenas porque não encontrou ajuste. Explicações acompanham o registro dos ajustes aplicados. Tema claro/escuro e celular; sem mudar regras de geração ou exigir SQL. [Funcionamento, limites e testes](docs/explicacao-busca-cobertura.md).

Validação: **613 testes unitários**, build e navegador aprovados, incluindo os dois modelos, Worker, temas/celular, exemplos reais, aplicação/desfazer, recarga e edição manual.

## Edição da escala e dias de funcionamento — 17/11/2026

Trocas por arraste, seleção de dois dias e edição manual bloqueiam trabalho em dias em que a empresa não funciona, conforme a aba Jornada. A regra vale nos quadros atual/proposta e nos modelos fixo/dinâmico; horários individuais importados não autorizam abrir um dia fechado. A tentativa mostra um aviso sem alterar os dias, o histórico ou os dados salvos. Continua possível corrigir um dia para folga e trocar trabalho entre dias abertos. Cadastros e escalas salvas são preservados; sem migração SQL ou variável nova.

Validação: **604 testes unitários**, build e regressões de navegador de bloqueio, trocas válidas, confirmação/desfazer e edição de horários aprovados nos dois modelos, incluindo persistência e formulário móvel.

**Limites de horário:** entrada e saída das alterações também precisam caber no funcionamento do dia, antes das conferências legais. Exemplo: sábado das **08h às 12h** rejeita tanto o turno de segunda das 08h às 18h quanto quatro horas das 09h às 13h. Regra compartilhada por arraste, edição manual, busca de cobertura e readequação após edição. Horários individuais e ACT/CCT não ampliam a abertura global. Respeita horário padrão/por dia, meio período legado e virada noturna quando prevista no funcionamento; o intervalo pode continuar sendo redistribuído dentro da abertura.

Validação ampliada: **608 testes unitários**, build e navegador nos modelos fixo/dinâmico, com bloqueio sem gravação parcial, troca válida/desfazer, horários reduzidos, noite e persistência. O rateio automático de 42h só amplia a saída se couber no funcionamento cadastrado.

## Transição de 42h sem ACT/CCT — 12/11/2026

**Orientação de 42h — 17/11/2026:** o seletor passa a explicar o bloqueio por referência/mês fora da transição ou por instrumento coletivo selecionado com condições insuficientes. No fixo, **01/12/2026** é anterior ao início; com referência **16/12/2026**, a opção é liberada sem ACT/CCT. A empresa sem instrumento mantém **Nenhuma compensação informada**. Instrução visível e acessível junto ao seletor; regra/versão de cálculo preservada. 601 testes unitários, build e navegador aprovados, com geração real de 42h sem ACT nesse caso. [Orientações](docs/transicao42-stf.md).

Implementada a distribuição 5×2 de **42h em cinco dias de até 8h24**, na ausência de ACT/CCT celebrado até **15/12/2026**, entre **16/12/2026 e 15/12/2027**, conforme o item I do dispositivo da liminar nas ADIs 8041/8042 (PDF de 12/11/2026 fornecido pelo cliente), sujeita a referendo. Opção de conversão, rateio, busca de ajustes, validações e orientações usam a mesma regra; fixo considera a referência jurídica, dinâmico considera cada data. Contratos menores, pausas, repousos e restrições continuam respeitados. ACT/CCT informado conserva sua própria vigência e teto; não é ignorado automaticamente se inválido. Regra anterior preservada em comentários e exceção centralizada para eventual reversão. Regras **`ec141-2026-11-12-14`**: gere novamente resultados antigos. Sem SQL, RPC, variável ou alteração do login. [Escopo, condições e fontes](docs/transicao42-stf.md).

Validação desta entrega: **581 testes unitários**, build e suíte completa de navegador aprovados. Após conferir o PDF, repetidos os testes unitários e o navegador específico de transição/fixo/dinâmico e layout móvel. Nenhuma migração de banco necessária.

## Andamento do projeto

Consulte [Estado do projeto](docs/estado-do-projeto.md) para uma visão consolidada das funcionalidades implementadas, limitações e últimas validações. O [plano das próximas funcionalidades](docs/planos/evolucao-escalas.md) registra a primeira entrega da escala fixa e os próximos recursos de quadro diário e exportações por público. O documento reflete o código atual; auditorias e relatórios datados em `docs/` são registros históricos.

O fluxo principal já inclui cadastro manual e por planilhas, importação Domínio, restrições individuais, habilitações por função, geração, conversão 6×1 → 5×2, comparação de cobertura, sugestões de ajustes com prévia/aplicação/desfazer, edição da grade, documentos PDF próprios, ZIP individual e impressão. O acesso oferece login individual por e-mail/senha integrado ao n8n e ao banco, com sessão de até 12 horas, menu por perfil, gestão de usuários e empresas e preenchimentos compartilhados por empresa autorizada. O modo compartilhado/local permanece disponível por configuração. Os detalhes de funcionamento e configuração estão nas seções abaixo.

## Domingo preferencial e enquadramentos individuais — 11/11/2026

**Domingo preferencial (art. 7º, XV):** na conversão 6×1 → 5×2, quando a empresa funciona aos domingos, a busca de folgas passa a preferir o domingo como um dos dois repousos. O critério vem depois dos três já existentes: incompatibilidades legais, carga contratual e lacunas da cobertura informada. Sem cobertura cadastrada, a preferência não esvazia o domingo: cada função mantém no domingo ao menos a presença da escala atual reduzida na proporção de 6 para 5 dias de trabalho. Folgas permitidas, folgas fixas atuais e restrições individuais continuam respeitadas; empresas fechadas aos domingos não mudam. A comparação mostra quantos colaboradores têm ao menos um domingo de repouso no período, antes e depois. Regras de revezamento dominical da categoria continuam sujeitas à conferência.

**Enquadramentos individuais (arts. 2º, 8º e 9º):** a etapa 7 ganha o controle **Analisar enquadramentos individuais**, desligado por padrão. Ativado, a ficha de cada colaborador mostra a seção **Enquadramento EC 141 e proteção salarial**, com remunerações e pisos (art. 2º), a exceção do art. 8º (diploma superior, remuneração de ao menos 2,5 vezes o teto do RGPS, sem liberalidade ou previsão coletiva mantendo a jornada, não aplicável a empregado público) e o empregado alocado em contrato público com aditamento (art. 9º). Na exceção do art. 8º, a proposta reparte o contrato pelos cinco dias de trabalho sem o limite de 8h diárias, mantendo os dois repousos e os intervalos. No art. 9º, só a redução da jornada aguarda o aditamento ou 16/10/2027; o segundo repouso vale desde 16/12/2026. Com a análise ativada, também são apontadas pendências de proteção salarial para quem não tiver remunerações e pisos informados.

Regras **`ec141-2026-11-11-13`**: gere novamente resultados anteriores; os cadastros permanecem. Sem migração SQL, nova RPC ou variável de ambiente.

## Diagnóstico em PDF — 25/11/2026

No diagnóstico da empresa, **Exportar PDF** gera o documento com a logomarca e as cores do escritório. Ele traz:
- o resumo (respondidas, pendências e estimativas);
- a lista de pendências;
- cada etapa com pergunta, resposta, situação e observação.

O PDF reflete a tela, inclusive alterações ainda não salvas, e as indica no cabeçalho. Sem migração SQL. [Marca do escritório](docs/marca-escritorio.md).

## Desempenho — 24/11/2026

Ganhos medidos:
- Lista de empresas e telas de gestão partem dos escritórios do usuário e usam um resumo dos rascunhos: de ~335 ms para ~1 ms por usuário com 3.200 empresas (migração **020_performance_listas.sql**).
- Login confere a senha no backend, sem n8n e sem bcrypt na VPS, com limite distribuído por segundo (migração **021_login_direto.sql**).
- Front-end empacotado e minificado, com cache longo: de 119 para 20 requisições na abertura.
- Base de nomes carregada só quando usada e fontes servidas pelo próprio site, sem Google Fonts.
- Histórico limitado às 15 versões mais recentes de cada preenchimento (migração **022_retencao_versoes.sql**).

[Detalhes](docs/desempenho.md).

## Portaria MTE nº 2.041/2026 e Decreto nº 13.173/2026 — 24/11/2026

Adequação às novas regras de repouso, domingos, 12×36, turnos ininterruptos, férias e salário-hora:
- descanso de 11h somado às 24h de cada repouso (35h/59h), com ajuste automático da entrada;
- rodízio dominical no comércio (3 semanas), para empregadas (2) e preferencial nas demais (4), substituindo a regra revogada de 7 semanas;
- média do mês-calendário na 12×36 e nos turnos ininterruptos (6h salvo ACT/CCT);
- início de férias antes de repouso;
- compensação no mês-calendário;
- cláusula do divisor 210/200 no termo aditivo.

Vale na escala dinâmica e na fixa. Regras **`ec141-2026-11-24-17`**: gere novamente os resultados anteriores. Sem migração SQL. [Detalhes](docs/portaria-2041.md).

## Minha conta: nome e e-mail — 23/11/2026

Em **Minha conta**, a pessoa edita o próprio nome e troca o e-mail de acesso confirmando pelo link enviado ao endereço novo (24 h; o endereço antigo é avisado). Migração **019_account_profile.sql**. **Gerar escala** fica bloqueado enquanto não houver empresa cadastrada: o Gerente é levado ao cadastro da primeira empresa; o Operador é orientado a pedir ao gerente. [Detalhes](docs/minha-conta.md).

## Avisos automáticos ao Gerente — 23/11/2026

E-mails ao Gerente quando o plano chega a 80% e a 100%, quando um Operador tenta uma troca de quadro e quando o ciclo renova. Fila no banco (migração **018_plan_notices.sql**), envio imediato e diário (fluxo n8n `cjs-avisos-diarios`). O aviso “Salve seus preenchimentos por empresa…” do rodapé aparece só em Gerar escala. [Detalhes](docs/avisos-gerente.md).

## Alterar minha senha — 23/11/2026

O nome do usuário no menu lateral abre **Minha conta → Alterar senha** (senha atual + nova). Outras sessões são encerradas e chega o e-mail de confirmação. Requer a migração **016_change_password.sql**. [Detalhes](docs/recuperacao-senha.md#alterar-minha-senha-logado).

## Convite de usuários por e-mail — 23/11/2026

O Gerente cadastra só nome, e-mail, perfil e empresas; a pessoa recebe um convite e cria a própria senha (link de 7 dias). Selo **Convite pendente** na lista, **Reenviar convite** e **Enviar link para redefinir a senha** (24 h) na edição do usuário. Requer a migração **014_user_invites.sql** e o código atualizado do nó **Montar e-mail** no n8n. [Detalhes](docs/convites.md).

## Esqueci minha senha — 23/11/2026

O login ganhou **Esqueci minha senha**: link de uso único (30 min) enviado por e-mail via n8n, página para criar a nova senha (8 a 72 caracteres, letras e números), encerramento das sessões abertas e e-mail de confirmação. Resposta neutra (não revela contas) e limites de tentativas. Requer a migração **013_password_reset.sql**, o fluxo [cjs-mail.template.json](integrations/n8n/cjs-mail.template.json) no n8n e a variável `N8N_MAIL_URL`. [Detalhes](docs/recuperacao-senha.md).

## Marca do escritório nos relatórios — 19/11/2026

Gerente/Admin enviam a logomarca (PNG, JPG ou WebP, até 2 MB, ideal 1200 × 400 px) e escolhem as cores da marca em **Empresas → Marca do escritório**, com prévia ao vivo. Os relatórios PDF trazem a logomarca em destaque no topo e as cores nos títulos, tabelas e folgas, com contraste conferido; o rodapé indica que foram elaborados no Reescala. Requer a migração **012_office_branding.sql**. [Orientações e ativação](docs/marca-escritorio.md).

## Diagnóstico no cartão da empresa — 19/11/2026

Menu lateral enxuto: Empresas, Gerar escala e Usuários. **Empresa atual e Preenchimentos** fica só no topo; com servidor, **Limpar dados salvos** não aparece. No cartão da empresa, **Dados da empresa** ficam em leitura (botão **Editar**) e, abaixo, o card **Diagnóstico** abre a entrevista já com a empresa definida. A página do diagnóstico foi redesenhada: seis etapas com progresso no menu lateral, respostas em botões, situação da informação compacta e observação recolhida. Sem migração; diagnósticos salvos continuam válidos. [Detalhes](docs/diagnostico-empresa.md).

## Tela inicial Empresas e Painel Admin ampliado — 19/11/2026

Com empresas no servidor, a página inicial passa a ser **Empresas**: cartões das empresas autorizadas com preenchimentos, colaboradores do mais recente, data e autor do último salvamento, selos (arquivada, aberta agora, escala gerada) e uso do plano para o Gerente. Busca por razão social/CNPJ e filtro por escritório. Sem cadastros, a tela oferece **Cadastrar nova empresa** (Gerente/Admin). Ao escolher uma empresa: lista de preenchimentos para abrir ou começar um novo (leva direto à geração de escalas), edição da razão social/CNPJ e arquivamento. Saíram do menu lateral **Escritórios**, **Empresas — cadastrar e editar** e **Prévia das festividades**: criar escritórios e a prévia sazonal ficam no **Painel Admin** (`/admin`).

**Ativação na VPS:** aplicar a migração **011_company_cards.sql** após a 010 (resumo dos cartões). Sem ela, os cartões aparecem sem os números. [Detalhes](docs/tela-empresas.md).

## Planos por escritório e painel Admin — 19/11/2026

Limite de empresas (CNPJ) por escritório no ciclo mensal, limite de colaboradores por empresa (padrão 50), troca de quadro confirmada somente pelo Gerente como vaga extra, empresas arquivadas somente para visualização, CNPJ travado após o primeiro uso e DEMO visível apenas para o Admin. Escritórios sem plano (CJS e DEMO) seguem sem limite. No modo individual, gerar, buscar ajustes, salvar e exportar exigem empresa do servidor. Novo **Painel Admin** em `/admin`, exclusivo do Admin global, com planos, uso, alertas, vagas extras e histórico.

**Ativação na VPS:** aplicar a migração **010_office_plans.sql** após 001–009. [Regras, painel e comandos](docs/planos-escritorio.md).

## Diagnóstico da empresa — 12/11/2026

Nova opção **Diagnóstico** para Gerentes/Admins: entrevista de 34 perguntas em oito etapas, por empresa/unidade, com informações confirmadas, estimativas e pendências; horários operacionais, mínimos por função/faixa, condições obrigatórias/preferências e prioridades ordenadas. Salvar rascunho, concluir com conferência, revisar e consultar versões anteriores com autor/data. Proteção contra conflito e repetição de envio; mesma empresa pode ter análises diferentes. Copiar dados do preenchimento aberto exige confirmação e os marca como estimativa, sem alterar o gerador.

**Correção visual do diagnóstico (12/11/2026):** a lista de empresas abre sobre o conteúdo, sem aumentar o campo Escritório nem deslocar as seções seguintes. Campos alinhados mesmo com razão social longa. As oito etapas ficam em duas linhas de quatro no desktop; até 900px, passam a quatro linhas de duas, com botões de altura uniforme. Hover da etapa selecionada e das ações principais mantém fundo escuro e texto legível. Build e teste de navegador dedicado aprovados em 1440, 768 e 390px, nos temas claro/escuro, incluindo busca, seleção e teclado.

**Ativação na VPS:** aplicar a migração **009_company_diagnostics.sql** após 001–008. A entrega usa a autenticação/API existentes, sem variável ou webhook novo. A gravação em produção depende dessa execução; não foi aplicada remotamente por este ambiente. [Operação, arquitetura, segurança e comando de ativação](docs/diagnostico-empresa.md).

Validação local: 571 testes unitários, build, suíte completa de navegador e integração PostgreSQL 17/PostgREST 14.15 com navegador aprovados. Inclui autorização por perfil/escritório, rascunho/conclusão, histórico, conflito, envio repetido sem duplicação, descarte confirmado, cópia sem alterar escala, funcionamento 24h e contraste móvel claro/escuro.

## Rolagem estável dos quadros — 04/11/2026

Corrigida a sincronização entre as barras horizontais superior/inferior: eventos do espelhamento anterior não devolvem uma posição antiga ao gesto atual. A normalização da altura dos cards deixa de repetir medições quando a largura permanece igual; mudanças de conteúdo/filtro, fontes, redimensionamento e impressão continuam atualizando o layout. Observadores e eventos são liberados ao recriar a grade.

Build e regressões de navegador aprovados: eventos defasados nas duas barras, gestos reais sem recuos/reescrita de alturas, cards uniformes, conteúdo variável, quadros fixo/dinâmico, filtro por função, preservação da posição após edição, celular/zoom e impressão. Sem alteração de escala, regras, SQL ou ambiente.

## Resumo de horários em Folgas — 04/11/2026

Corrigido o resumo que substituía entrada, intervalo e saída por **Por dia** sempre que a opção de horários diferenciados estava ativa. Agora mostra os horários efetivos da empresa; valores iguais aparecem uma vez e valores diferentes são agrupados pelos respectivos dias operacionais. Sábado contínuo usa a saída real e **Sem intervalo**, incluindo cadastros legados com campos zerados. Dias fechados não entram no resumo; jornadas noturnas indicam a virada do dia e 12×36 usa seu horário próprio.

Build e regressão específica de navegador aprovados: edição, toggle, recarga, fallback para jornada padrão, campos incompletos/sem dias, sábado reduzido, noite, 12×36 e contraste móvel claro/escuro. Alteração de apresentação, sem mudança de cálculo, versão de regras, banco ou ambiente.

## Rateio autorizado e funções por período — 04/11/2026

A proposta 5×2 usa os horários atuais/importados como **referência**, preservando a escala de origem. A duração histórica deixa de bloquear a nova jornada: com contrato de 44h e destino de 42h, dentro da transição sem ACT/CCT de 16/12/2026 a 15/12/2027 (ou com instrumento coletivo aplicável), cinco dias recebem **8h24 trabalhadas**. No exemplo 08h–18h com 2h de intervalo, a proposta preserva a pausa e apresenta **08h–18h24**; os novos horários devem ser conferidos na grade. Se houver limite individual explícito de saída às 18h, ele continua obrigatório e o saldo não é inventado. Contratos menores, créditos de feriado, férias, descanso e validade do ACT/CCT são respeitados. A referência/escala avulsa atual mantém seus horários; esta flexibilização pertence à proposta de conversão.

**Buscar ajustes de cobertura** também pode completar o saldo contratual de semanas inteiras, sem abrir outra lacuna, com prévia/aplicar/desfazer. A busca pode alocar funções habilitadas por período: por exemplo, atendimento 08h–11h, caixa 11h–12h e atendimento 13h–17h. Não duplica a pessoa e não conta o intervalo como cobertura. Os horários de cada atividade aparecem nos cards, na prévia, no filtro por função e nos documentos PDF; alocações são incluídas no preenchimento salvo e no transporte compactado.

O retorno diferencia cobertura já atendida de busca sem melhoria. Informa quantas alternativas foram avaliadas, descartes por nova lacuna/conferência de regras/recorrência e os saldos contratuais antes/depois quando houver rateio. Horários editados manualmente, ausências, folgas obrigatórias, 12×36 e ciclos diferenciados continuam protegidos. Busca limitada não comprova inviabilidade nem determina, sozinha, contratação.

Regras **`ec141-2026-11-04-12`**: gere novamente resultados anteriores; os cadastros permanecem. Sem migração SQL, nova RPC ou variável de ambiente. As alocações utilizam o JSON de resultados existente.

Validação: **556 testes unitários**, build e suíte completa de navegador aprovados. Após a conferência final de Turno B, disponibilidade expressa em outro turno, capacidade por função e datas fora do período, passaram novamente as regressões de rateio, ajustes, conversão, escala fixa e os 11 modelos DEMO. Testes novos cobrem ACT/CCT/limite diário, 08h24 com 2h de pausa, prévia/aplicar/desfazer, funções por período, ausência de dupla contagem, PDFs e transporte compactado.

## Avisos contínuos e referência jurídica — 04/11/2026

O diagnóstico reúne faixas consecutivas da mesma função e quantidade faltante em uma mensagem: **Aos sábados, das 08:00 às 14:00: falta 1 pessoa…**. Mudanças de causa ficam em **Ver causas por horário**, sem perder as verificações de capacidade. Quantidades diferentes, períodos cobertos e datas distintas não são unidos indevidamente. Corrigidas as preposições para sábados e domingos. Comparações salvas na versão de regras atual têm o diagnóstico atualizado ao abrir, preservando os horários gerados.

A escala fixa confere o ACT/CCT pela **Data de referência** da Configuração inicial, não pelo calendário interno usado para calcular o padrão. Quando essa referência fica fora da vigência, o aviso mostra as datas de referência e do instrumento e indica onde conferir. A validação continua necessária para justificar as autorizações coletivas; aplicar o padrão em datas futuras exige conferir a vigência novamente. Sem alteração de regra jurídica, SQL ou ambiente.

Validação: 543 testes unitários, build e suíte completa de navegador aprovados. As novas regressões verificam o agrupamento ao abrir comparações salvas e a mudança da referência jurídica do ACT/CCT.

## Quadros por função e readequação fixa — 04/11/2026

Os quadros **atual/avulso e proposto**, nos modelos dinâmico e fixo, oferecem **Filtrar por função**. As opções vêm do cargo cadastrado e das funções efetivamente alocadas na escala; acentos e diferenças de caixa não duplicam opções. O filtro mantém o contexto semanal completo dos colaboradores correspondentes e seus resumos. Não altera cadastros, escala, validações, cálculos, busca de ajustes ou PDFs exportados, que continuam considerando toda a equipe. A seleção acompanha as edições da grade enquanto ela estiver aberta; um novo contexto abre sem filtro.

Corrigido o caminho de renderização da escala fixa, que omitia o painel **Readequar escala · ajustes de cobertura**. Com Cobertura operacional ativa, **Buscar ajustes de cobertura** executa o Worker também no fixo, com prévia, aplicação e desfazer. Os horários sugeridos repetem-se nos mesmos dias da semana em todas as ocorrências; a prévia agrupa por colaborador/dia da semana. Jornada, descanso, restrições e edições manuais continuam protegidos. Sem cobertura ativa, o painel fixo permanece visível, explica a dependência e oferece **Configurar cobertura operacional**; a busca fica desabilitada até a ativação.

Removido o botão **Imprimir / PDF** da etapa Conversão e comparação. Os downloads próprios de PDF do empregador e ZIP dos colaboradores permanecem; impressão pelo navegador continua disponível por Ctrl+P. Nenhuma migração SQL ou variável nova.

Validação: **536 testes unitários**, build e suíte completa de navegador aprovados. Nova regressão exercita filtros dinâmico/fixo, normalização de funções, resumos, edição pelo índice correto, preservação dos dados, busca fixa real em Worker, prévia/aplicar/desfazer e recorrência. As verificações finais incluem a função efetivamente alocada nos cards fixos, nomes longos e o atalho quando a cobertura está desligada. Duas fixtures antigas receberam verificações determinísticas de data/geometria para não depender do mês de execução ou de frames diferentes do navegador.

## Revisão integral do tema escuro — 30/10/2026

O tema escuro passa a ter uma **paleta autoral por componente**, substituindo a conversão automática das cores do tema claro. O arquivo `assets/css/dark-palette.css` centraliza os tokens e as aplicações; `scripts/build-theme.mjs` apenas compila e restringe os seletores a `html[data-theme="dark"]` em tela. Edite a fonte, não `theme-dark.css`.

- Fundo, superfície de conteúdo, cartões elevados, campos rebaixados e modais têm níveis distintos. Divisórias decorativas são discretas; controles e grade mantêm bordas legíveis.
- Verde identifica ações principais. Ações secundárias têm fundo neutro e contorno; destrutivas usam vermelho. Hover, foco por teclado, seleção e desabilitado têm aplicações explícitas.
- Trabalho, folga, horas corretas, abaixo/acima do alvo e avisos mantêm cores semânticas e texto identificador. O foco e a seleção por arraste deixam de usar um verde pouco visível sobre os próprios cards verdes.
- Revisados login, oito etapas, navegação compacta, colaboradores/importação, usuários/empresas/escritórios, modais, seletor pesquisável, salvamento/FAB, tutorial e quadros fixo/dinâmico.

A auditoria de navegador verifica textos e valores, bordas funcionais (3:1), ausência de painéis claros residuais, hierarquia entre ações, estados de horas reais, hover/foco e campos de seleção. Controles nativos são diferenciados de superfícies pintadas pelo sistema. Capturas opcionais para revisão visual: variável local `REESCALA_THEME_SCREENSHOTS` apontando para uma pasta ao executar a suíte de navegador. Inclui desktop e celular. Tema claro, impressão, PDFs e regras de negócio são preservados; sem migração ou variável de produção nova.

Validação desta revisão: build e suíte completa de navegador aprovados; após os ajustes finais de contorno dos botões e estado desabilitado, regressões de tema/contraste e interface aprovadas novamente. Inspeção de sete capturas de desktop/celular. A auditoria inclui modais, lista de empresas, painel de salvamento, tutorial, estados reais do resumo semanal, bordas e superfícies claras residuais. Não houve alteração de cálculo ou persistência que exigisse repetir a integração de banco.

## Contraste das bordas no escuro — 30/10/2026

Bordas neutras e azuis mais claras no tema escuro, incluindo **Pré-visualizar escala atual / gerar escala avulsa**, **Imprimir / PDF**, contorno do quadro e divisões de células/cabeçalhos. O modo claro e a impressão mantêm suas cores. A auditoria de navegador passa a verificar também contraste de bordas de pelo menos **3:1 contra as superfícies adjacentes**, nas grades fixa e dinâmica, além dos textos. Build e regressão de tema/contraste aprovados.

## Identidade e temas claro/escuro — 30/10/2026

Slogan **“Jornadas em equilíbrio”** no cabeçalho, login e rodapé. Crédito **Desenvolvido pela Fintria**, com link para `https://fintria.com.br` em nova aba, no login e na aplicação; o texto de armazenamento continua separado e não sobrescreve o crédito. Removida a explicação da duração da sessão no formulário de login, sem mudar a autenticação.

**Calendário sazonal automático — 13/11/2026:** login e menu acompanham 20 festividades/datas comemorativas brasileiras. Natal até 25/12; de 26/12 a 06/01, Ano Novo com fogos no hover/toque. Carnaval tem máscara/confetes; Páscoa, datas cívicas, festas juninas/julinas e homenagens possuem temas próprios. Datas móveis calculadas automaticamente, fuso de São Paulo e atualização com a página aberta. SVGs locais, animações limitadas, movimento reduzido e impressão respeitados. [Períodos, prioridades e manutenção](docs/calendario-sazonal.md).

**Prévia exclusiva do Admin:** botão **Prévia das festividades** no menu lateral, com seletor dos 20 temas, amostras do login/menu, aparência clara/escura e replay dos efeitos. Escolhas isoladas no modal, sem alterar o calendário ou os dados reais. Gerentes e Operadores não têm essa opção. Verificado no navegador, inclusive celular, contraste, Escape e retorno do foco.

O controle **Tema escuro** fica junto de **Sair**, no final do menu individual, e no cabeçalho do modo compartilhado. Também está disponível no login. É um switch acessível por teclado, com estado anunciado; continua disponível com o menu recolhido e no celular. O modo inicial é claro; a escolha é gravada somente neste navegador (`reescala-theme`), aplicada antes dos estilos e sincronizada entre abas. Sem acesso ao armazenamento, a troca continua funcionando na página. As marcas do cabeçalho/login usam a logo branca no escuro.

O modo claro mantém as declarações de cores existentes. A camada escura é isolada em `@media screen` e `html[data-theme="dark"]`, com superfícies, campos, textos, bordas e estados semânticos próprios. Impressão e PDFs permanecem claros. `scripts/build-theme.mjs` compila `assets/css/dark-palette.css` para `assets/css/theme-dark.css`, isolando a paleta autoral por componente em tela; editar a fonte da paleta, não o arquivo gerado. A conversão automática por brilho/matiz foi substituída na revisão integral de 30/10. PostCSS é dependência de desenvolvimento explícita.

O teste de navegador de tema verifica contraste AA dos textos e valores visíveis nas oito etapas, cadastros, quadros dinâmico/fixo, resumos/avisos, confirmação e login; confere preferência após recarga, posição do switch, menu recolhido, celular, impressão, slogan e link. A auditoria é sobre os cenários renderizados; ícones, imagens e estados adicionais também exigem revisão visual quando forem alterados. Nenhuma migração SQL, regra de jornada ou variável nova.

Validação local: **536 testes unitários**, build, suíte completa de navegador, login com sessão/recuperação e integração PostgreSQL 17/PostgREST 14.15 com navegador aprovados. Após o ajuste final do rodapé global e da rolagem escura, regressões de tema/contraste e interface aprovadas novamente. O crédito fica visível também nas telas administrativas. Testes de integração do FAB verificam o estado expandido, evitando confundir a transição de saída com um botão disponível.

## Sessão e falhas temporárias de conexão — 30/10/2026

O cookie e a sessão têm limite de **12 horas**, sem renovação por atividade. No login individual, a validade também é limitada pela expiração assinada pelo n8n; o template emite `exp = iat + 43200`. Um token configurado com duração menor no workflow de produção resulta em sessão menor. O JWT interno de 60 segundos do PostgREST é emitido novamente a cada chamada e não é o prazo do login.

Corrigida a verificação periódica do navegador: antes, erros de rede, respostas 5xx e falhas ao ler a resposta eram tratados como expiração e redirecionavam para o login. Agora a interface fica bloqueada por um modal com nova tentativa, preservando cookie e dados; só volta a liberar após validação bem-sucedida. Isso também funciona durante a abertura inicial. Expiração, revogação/401 e mudança de usuário continuam encerrando o acesso. Logout explícito mantém o comportamento existente. Não estende uma sessão vencida nem altera permissões.

Validação local: build, 12 testes de autenticação e teste de navegador com cookie persistente, limite de 12h, 503, falha de rede na inicialização, recuperação, expiração na aba e logout aprovados.

## Geração 5×2, rateio e diagnóstico de cobertura — 30/10/2026

- **Rateio em minutos:** a proposta distribui o alvo contratual entre os dias efetivos, saturando dias curtos e respeitando janelas e limites legais. Com ACT/CCT válido e janela suficiente, **42h em cinco dias = 8h24 por dia**. Corrigidos estado legado que mantinha horas do quadro e divisão de cargas fracionadas. Contratos menores, feriados abonados e afastamentos não viram horas indevidas a recuperar.
- **Recomendação visível:** o painel mostra o rateio aplicado ou o saldo e o motivo que impedem completá-lo. Exemplo 08h–18h com duas horas de pausa comporta apenas 8h efetivas: sinaliza as 2h semanais faltantes e a referência de mais 24min/dia, sem encurtar a pausa ou ampliar a janela silenciosamente. Sem autorização diária suficiente, solicita revisão do ACT/CCT.
- **Sem cobertura operacional preenchida:** compara a presença efetiva da escala atual com a proposta, por função e horário, excluindo intervalos. Se um único auxiliar cobre 44h e passa para 42h/40h, informa a insuficiência para manter essa presença. A conclusão de reforço é **condicional à manutenção da operação atual**; não presume que a loja funcione durante o almoço nem inventa uma demanda confirmada. Para dirigir a busca automática a horários específicos, cadastre a cobertura operacional.
- **Prioridade da conversão:** corrige incompatibilidades, busca completar a carga semanal possível e então reduz lacunas. Não prefere uma semana de 36h apenas para cobrir o sábado quando existe uma distribuição válida de 40h; a cobertura restante fica explícita.
- **Buscar ajustes:** testa mudanças conjuntas de turno e intervalo e realocações coordenadas de duas pessoas habilitadas. Prioriza faixas com maior impacto. No fixo, alterações repetem-se em todas as ocorrências do dia da semana, inclusive contexto de descanso. Mantém aplicação separada, desfazer, horas/dias, restrições, edições manuais e proteção contra novas lacunas e incompatibilidades.
- **Avisos para decisão:** resumo executivo antes da grade, com lacunas, incompatibilidades e próximo passo. Diagnóstico distingue insuficiência de capacidade de distribuição inadequada. Rateio, provas, horários e colaboradores têm blocos próprios; detalhes extensos ficam recolhidos. Validações das grades fixa e dinâmica são agrupadas por assunto e severidade, com todas as ocorrências acessíveis. Layout responsivo, sem confundir pico simultâneo com quantidade exata de contratações.

Regras atualizadas para **`ec141-2026-10-30-11`**: gere novamente propostas anteriores. Os preenchimentos permanecem disponíveis. Sem migração SQL, alteração de RPC, permissões ou variáveis. A busca continua limitada; não é uma prova de solução ótima nem certificação jurídica.

Validação local: **536 testes unitários** (26 novos), build e suíte completa de navegador aprovados. Inclui os 11 modelos DEMO, casos de rateio 8h24, contratos menores, feriados/férias, janelas curtas, ACT ausente/vencido, pausas/noturnos, ajustes combinados, recorrência fixa, aplicação/desfazer, preservação da origem e novos resumos em desktop/celular. Sem alteração de schema/API; a integração de banco não precisou ser repetida nesta entrega.

## Animação do painel de salvamento — 29/10/2026

O botão flutuante **Salvar preenchimento** e seu painel passam a abrir e recolher com transições suaves de movimento e opacidade. O botão de minimizar agora é um **X**, com identificação acessível e dica ao passar o mouse. Ao abrir, o foco vai para o painel; ao recolher, retorna ao botão flutuante. Os campos recolhidos ficam fora da navegação por teclado. A preferência do dispositivo por movimento reduzido desativa essas transições. O fluxo de salvamento permanece igual.

Validação: build e teste de navegador do painel, incluindo abertura/recolhimento, salvamento, cópia, cancelamento e layout móvel aprovados.

## Abrir preenchimentos com o navegador sem espaço — 29/10/2026

A abertura de um preenchimento do servidor não depende mais de conseguir gravar a cópia local. Se o armazenamento do navegador estiver cheio, os dados são abertos **na memória da aba**, sem recarregar a página, preservando mês, colaboradores, escala atual e proposta. O painel informa que a cópia local está indisponível e o salvamento remoto continua disponível.

O erro `Storage.setItem ... exceeded the quota` era da gravação dessa cópia no computador atual, não de acesso ao preenchimento no outro computador. A correção anterior cobria a gravação remota, mas a abertura ainda usava a ativação local obrigatória seguida de reload. Agora o fallback mantém a aplicação no mesmo documento e não modifica a seleção durável quando a cópia falha. Não limpa outros preenchimentos nem envios pendentes; a recuperação anterior fica preservada.

**Nesse modo, salve alterações no servidor antes de fechar a aba. Se recarregar, selecione novamente o preenchimento salvo pelo servidor.** Dados já confirmados no servidor continuam disponíveis. Sem migração SQL ou alteração das regras de cálculo.

Validação local: **510 testes unitários**, build, suíte completa de navegador e integração PostgreSQL 17/PostgREST 14.15 com navegador aprovados. O teste específico bloqueia a gravação local, abre um snapshot remoto com mês e escalas, preserva o cache anterior e salva no servidor; verifica também a troca para um preenchimento sem escala, limpando grades, rascunho manual e prévias de importação anteriores.

## Salvamento compacto e ajustes de escala — 29/10/2026

- **Salvar preenchimento:** botão flutuante verde no canto inferior direito. O painel começa recolhido; abre pelo botão e possui um **X para recolher**. O salvamento continua explícito, com confirmação do servidor, cópia e recuperação preservadas.
- **Replicar horários:** na ficha com horários individuais por dia, selecione outro colaborador com padrão semanal e confirme **Replicar horários**. Copia os dias/situações e horários completos, sem copiar identificação, admissão, função ou restrições. A carga segue a opção existente de manter/recalcular contrato. Os dados são independentes após a cópia; gere novamente a escala.
- **Simular 42h em 5×2:** sem ACT/CCT, a opção é liberada no período transitório de 16/12/2026 a 15/12/2027, com limite de 8h24 por dia. No fixo, vale a referência jurídica; no dinâmico, cada data tem seu teto, inclusive nos meses de fronteira. A alternativa coletiva exige instrumento identificado, compatível, vigente no destino, com compensação diária e teto suficiente. Fora das duas hipóteses, a opção fica desabilitada e uma seleção inválida passa para 40h. A referência automática por datas e a análise da escala atual continuam disponíveis; não altera a vigência legal da EC 141.
- **Trocar dias:** arraste um card sobre outro dia do **mesmo colaborador**, ou use **Trocar dois dias** por clique/teclado/toque. A troca leva entrada, intervalo e saída com o trabalho; no fixo, repete os dias da semana. Exibe confirmação e efeito total nas lacunas de cobertura antes de aplicar. Restrições e novos erros legais impedem a troca sem aplicar metade dela. Há **Desfazer última troca**, protegido contra alterações posteriores. Ausências/dias especiais usam a edição própria; não há troca de identidade ou redistribuição automática entre pessoas por arraste.

A grade e os resumos, cobertura, comparação e documentos passam a usar o resultado alterado; editar a proposta preserva sua origem. Salve o preenchimento para compartilhar as alterações. Não exige migração SQL nem novas variáveis.

Validação local desta entrega: **508 testes unitários**, build, suíte completa de navegador e integração PostgreSQL 17/PostgREST 14.15 com navegador aprovados. Inclui FAB/minimização, cópia de horários, bloqueio de 42h, arraste/seleção, cancelamento/confirmar, desfazer, restrições, padrão fixo e preservação da origem.

## Resultados salvos com o preenchimento — 29/10/2026

**Salvar preenchimento** guarda no servidor os dados preenchidos, a escala atual, a proposta 5×2 e os ajustes presentes no estado. Não há salvamento remoto automático ao gerar: aguarde a confirmação **Salvo no servidor** na barra da empresa. Gerar uma nova versão depois dessa confirmação exige salvar novamente.

O aviso de falha da cópia automática refere-se ao navegador e é distinto do salvamento remoto. No modo individual, os resultados agora usam uma representação compactada sem perda no cache, recuperação, envio pendente e transporte ao servidor. Dados antigos sem compactação continuam legíveis. Um cenário de 30 pessoas passou de cerca de 4,3 MB para 630 KB, preservando os resultados completos. Não altera cálculo, regras ou permissões; o limite de 1 MiB por JSONB salvo permanece.

Se a quota local estiver esgotada, ainda é possível salvar no servidor. Uma falha de rede nesse caso mantém a operação pendente somente na memória da aba e pede para mantê-la aberta; a repetição usa a mesma chave para evitar duplicidade. Após sucesso remoto, a interface confirma o servidor e informa se a cópia local continuou indisponível. O aviso da geração é atualizado quando a versão atual é confirmada no servidor.

O seletor também preserva a lista quando a rolagem nativa transfere o foco para o próprio modal ou seu contêiner, e quando o evento do scrollbar é redirecionado ao ancestral. Clique/foco em outro controle continua fechando a seleção. A altura fixa do modal foi mantida.

Validação: **504 testes unitários**, build e suíte completa de navegador; integração local PostgreSQL 17/PostgREST 14.15 com navegador, incluindo salvar/reabrir resultados completos de 30 pessoas e compartilhamento autorizado. Testes específicos de quota local, repetição de envio, dados compactados/antigos, recuperação e isolamento. Não exige migração SQL ou variável nova; requer atualização da aplicação.

## Ajustes de seleção, comparação e intervalos — 29/10/2026

O seletor de empresas mantém a lista aberta ao clicar/arrastar sua barra de rolagem, inclusive quando o navegador tira o foco da busca sem indicar outro campo. Clique ou foco em outro controle continua fechando a lista. O modal Empresa atual e Preenchimentos tem altura fixa de 85% da área visível, com rolagem interna, sem crescer ao abrir a seleção. Comparações ganham textos em blocos, colunas mais espaçosas e rolagem horizontal em telas menores.

Os botões de CSV da etapa Conversão e comparação foram removidos; use PDF completo ou ZIP dos PDFs individuais. O serializador CSV permanece apenas como módulo interno, com regressões próprias; descrições históricas de download CSV abaixo referem-se ao fluxo anterior.

**Art. 71 da CLT:** até 4h não exige pausa; acima de 4h até 6h exige 15min; acima de 6h exige pelo menos 1h. Intervalo acima de 2h é sinalizado como incompatível com a regra geral: o sistema não presume acordo escrito ou instrumento específico autorizando exceção. A duração já era verificada; foram acrescentados teto e aviso preventivo para blocos contínuos acima de 6h. Esse aviso solicita conferência do regime/categoria, sem transformar o horário de almoço em uma exigência fixa da lei.

Nas **novas sugestões automáticas**, jornadas próximas de 8h (de **7h a 9h efetivas**) têm início da pausa entre **3h e 5h após a entrada**. Exemplo: 08h–18h com 2h de almoço permite iniciar entre **11h e 13h**. A faixa vale também ao sugerir troca de turno/entrada e em jornadas noturnas. Preserva duração da pausa, entrada/saída, horas e limites individuais; se não houver ajuste de cobertura viável nessa faixa, a lacuna permanece para revisão. Para jornadas fora dessa faixa de duração, mantém-se a política anterior de início até quatro horas após a entrada. São critérios de distribuição do produto, não horários de almoço fixados pelo art. 71. Horários atuais declarados continuam preservados para diagnóstico. Regras atualizadas para `ec141-2026-10-29-10`: gere novamente resultados anteriores; cadastros são mantidos. Sem alteração de banco ou variáveis.

A faixa também é aplicada à geração da proposta sem demanda operacional cadastrada. Validação desta atualização: **501 testes unitários**, build e testes de navegador de ajustes de cobertura, conversão, escala fixa e cobertura aprovados.

Validação da entrega anterior: **498 testes unitários**, build e suíte completa de navegador aprovados, incluindo limites de 4h/6h, pausas de 15/60/120/135min e sugestões diurnas/noturnas. Teste de navegador dedicado ao seletor, rolagem, altura fixa e remoção do CSV.

## Exportação de documentos PDF — 29/10/2026

**PDF do empregador mais enxuto — 17/11/2026:** quadro de horários com dias iguais agrupados por colaborador, tabela semanal única com abonos/créditos e cores, cobertura por faixas consolidadas e pontos de atenção sem repetir o mesmo texto para cada pessoa/data. Mantém nomes completos, horários/intervalos, funções e referências dos alertas. No DEMO de cinco colaboradores, mensal **22 → 3 páginas** e fixo **7 → 2**. PDFs individuais do ZIP continuam detalhados. [Formato, limites e validação](docs/pdf-empregador.md).

Na etapa de geração, tanto a escala atual quanto a proposta oferecem **Baixar PDF do empregador** e **Baixar PDFs dos colaboradores (ZIP)**. Documentos próprios em A4 paisagem, com logo Reescala, identificação da empresa/período, horários, intervalos, folgas, função, resumo semanal e pendências. O PDF do empregador inclui a síntese de toda a equipe e da cobertura; cada arquivo individual contém somente o respectivo colaborador. Homônimos são diferenciados nos nomes dos arquivos. Funciona nos modos dinâmico e fixo, incluindo ajustes aplicados.

A geração acontece no navegador, sem envio dos dados a conversores externos e sem imprimir/capturar a tela. PDF gerado não significa aprovação: rascunho e incompatibilidades continuam identificados. Gere novamente uma proposta desatualizada antes de exportar. Dependências jsPDF, AutoTable e fflate são publicadas localmente pelo build; a exportação não exige banco, RPC ou variáveis novas. A impressão pelo navegador permanece disponível; CSV é apenas um serializador interno.

Validação da entrega: **496 testes unitários aprovados**, build, suíte completa de navegador e testes de domínio/documentos e downloads reais de PDF/ZIP no navegador nos dois modos e nas duas origens, com logo, nomes únicos e isolamento individual. O quadro diário dedicado permanece planejado. [Escopo e critérios](docs/planos/evolucao-escalas.md).

## Entregas de 28/10/2026

| Referência | Alteração entregue |
| --- | --- |
| `221ebd9` | Escolha entre escala mensal dinâmica e fixa, referência jurídica própria, cobertura/comparação semanal, CSV fixo e navegação sem Feriados no padrão recorrente. |
| `f4e1bba` | Edição de status e horários completos nos dois quadros, intervalo opcional, alterações recorrentes/desfazer no fixo e resumo semanal com formatação e cores compartilhadas. |
| `e22bdca` | Revisão da geração/conversão 5×2: folgas por disponibilidade individual, busca mesmo sem cobertura, fechamento semanal, ACT/CCT por data e restrições/pausas consideradas antes de distribuir horas. |

Versão atual das regras: **`ec141-2026-10-29-10`**, conforme o texto da EC 141 adotado pelo projeto. **Gere novamente as escalas anteriores** para aplicar as correções; os cadastros e preenchimentos são preservados. As entregas não exigem migração SQL nem novas variáveis de ambiente. Quadro diário continua planejado; os arquivos separados em PDF foram entregues em 29/10/2026.

## Escala mensal dinâmica ou fixa — 28/10/2026

Na primeira etapa, **Como deseja organizar a escala?** oferece dois modos:

- **Mensal dinâmica:** mês/ano, feriados e exceções individuais por data, preservando o fluxo existente.
- **Mensal fixa:** um padrão de segunda a domingo que se repete em qualquer mês, com horários, intervalos e folgas fixos. A etapa Feriados é omitida da navegação e do tutorial. A cobertura e a comparação consideram uma semana, incluindo plantões que cruzam a meia-noite.

No fixo, informe a **data de referência jurídica** para verificar a fase automática e a vigência do ACT/CCT. A conversão também permite simular explicitamente 42h ou 40h (padrão inicial: 40h). O mês do modo dinâmico não influencia o quadro fixo. Trocar de modo preserva mês/ano, feriados e preferências mensais; resultados dependentes são invalidados e precisam ser gerados novamente.

As restrições semanais continuam válidas. Férias/afastamentos por período e admissão não são aplicados ao padrão; seus cadastros são preservados. Compensações com apuração por datas e ciclos alternados, como 12×36, exigem o modo dinâmico nesta entrega. Trabalho fixo em todos os domingos no comércio ou para colaboradoras é sinalizado como incompatível com a necessidade de revezamento; confira a regra da categoria.

A proposta fixa busca folgas e redistribui intervalos, sempre repetindo a mesma alteração em cada dia da semana correspondente. Clique no card para editar o status e os horários: na dinâmica, muda somente a data; na fixa, muda o mesmo dia da semana em todo o padrão, com opção de desfazer a última edição. A busca de ajustes avulsos continua no dinâmico. Há grade semanal com rolagem, resumo por pessoa, diagnóstico e CSV fixo com sete dias por colaborador e intervalos completos. Impressão/PDF continua pelo navegador. O quadro diário dedicado permanece planejado; documentos PDF por público estão disponíveis desde 29/10/2026.

A referência jurídica não é validade permanente: reavaliar ao mudar a legislação ou vencer o instrumento coletivo. O padrão sem feriados não autoriza automaticamente trabalho em feriados quando aplicado a datas reais. Detalhes e critérios: [evolução das escalas](docs/planos/evolucao-escalas.md).

## Precisão da conversão — 28/10/2026

A revisão corrigiu situações que geravam déficit evitável ou aplicavam limites de maneira imprecisa:

- A busca de folgas funciona também sem cobertura cadastrada e usa os dias disponíveis de cada colaborador. Com sábado de 4h, pode escolher essa folga para fechar 40h nos cinco dias de 8h, em vez de manter uma semana de 36h.
- Na revisão de 30/10, a escolha passa a priorizar erros objetivos, déficit semanal e, depois, lacunas de cobertura. Há até duas rodadas, com orçamento de 120 a 2.400 avaliações dividido por pessoa; a comparação avisa quando a pesquisa foi parcial.
- O limite diário do ACT/CCT é aplicado por data. Uma autorização que vence no meio do mês não é presumida válida depois do vencimento.
- As janelas individuais e o turno são considerados antes da distribuição, permitindo repartir o saldo nos outros dias disponíveis. A capacidade também respeita a pausa declarada: até 4h sem pausa e até 6h com pausa de pelo menos 15min e inferior a 1h, conforme as regras gerais modeladas.

A origem, os contratos e as restrições individuais explícitas são preservados. Na revisão de 04/11, horários atuais deixam de ser um teto da proposta; o limite diário e a vigência do ACT/CCT continuam obrigatórios. A busca é limitada, sem garantia de ótimo global; déficit não significa automaticamente necessidade de contratação. [Achados, correções, testes e limites](docs/auditorias/precisao-5x2-2026-10-28.md).

## Edição dos horários na grade — 28/10/2026

Os resumos semanais dos dois modos compartilham a mesma formatação: nome, horas trabalhadas/computadas, alvo, contrato e folgas; **verde** para HORAS OK, **amarelo** para ABAIXO, **vermelho** para ACIMA e neutro para semana parcial. Créditos e abonos continuam separados quando aplicáveis.

Ao clicar no card, escolha o status. Para trabalho, o modal seguinte pede **entrada, início do intervalo, fim do intervalo e saída**, preenchidos com os horários efetivos. Entrada/saída são obrigatórias; sem intervalo, os dois campos da pausa ficam vazios. Pausa incompleta ou fora da jornada impede salvar o formulário. Horários noturnos indicam a saída no dia seguinte. A duração é calculada a partir dos horários.

Na dinâmica, muda somente a data. Na fixa, a edição é repetida em todas as ocorrências do mesmo dia da semana, incluindo contextos de validação. Restrições individuais continuam protegidas; jornada, descanso, cobertura, comparação e CSV são recalculados. Excessos legais ou falta de repousos permanecem como erros de rascunho antes da grade; não há compensação presumida. O fixo tem revisão da alteração e desfazer da última edição, com proteção contra mudanças posteriores. A readequação automática por busca continua no fluxo dinâmico.

O CSV dinâmico passa a incluir início/fim de intervalo também quando há edição manual de horários. A edição da proposta preserva a origem. Essa entrega de edição não exigiu migração SQL nem alterou a versão das regras; a revisão posterior do motor atualizou a versão para `ec141-2026-10-28-8`.

## Atualizações consolidadas em 27/10/2026

- Identidade **Reescala**, logos oficiais no login/cabeçalho/menu/carregamento/escala/impressão e favicon, com limites de tamanho também no HTML.
- Modal **Empresa atual e Preenchimentos** com 85% da largura da tela no desktop e uma coluna com margens reduzidas no celular; barra de salvamento, cópias e exclusão de preenchimentos preservadas.
- Horários individuais, meio período sem quatro campos obrigatórios, sábado compensado/reposição do saldo, conferência contratual e sugestões de redistribuição de intervalos para cobertura.
- Explicações longas dos colaboradores em ícones **?**, tutorial arrastável e etapa 7 somente informativa, sem o antigo comparativo de três referências.
- Geração da escala atual e da proposta em Worker local, overlay imediato, bloqueio de cliques duplicados e descarte de resultados se o preenchimento mudar. Resumo da busca de cobertura primeiro em modal e depois abaixo do botão.
- Instaladores do DEMO original e de quatro empresas por segmento com onze modelos de cobertura, readequação e contratação; dados existentes e edições são preservados. Instalação remota depende do comando administrativo dos guias.
- Domínio informado pelo proprietário: **https://reescala.fintria.com.br**, com hospedagem ainda na Vercel. `APP_ORIGIN` deve acompanhar o domínio; alterar a variável exige novo deploy.

Última validação funcional em **28/10/2026**, após a revisão do motor: **493 testes unitários**, build e suíte completa de navegador aprovados localmente. A revisão acrescentou nove testes, incluindo uma matriz de 24 combinações de modos, fases e disponibilidade de sábado. Uma simulação local com 100 colaboradores, sem cobertura cadastrada, terminou sem erros objetivos nem déficit semanal e sinalizou pesquisa parcial; a suficiência operacional permaneceu não avaliada. A integração PostgreSQL 17/PostgREST 14.15 com navegador passou na entrega do modo fixo; não foi repetida nas alterações posteriores de edição e cálculo, sem mudança de API ou schema. Isso não confirma execução de migrações, instaladores DEMO ou correções de configuração na VPS/Vercel. Esta atualização documental não representa nova execução das suítes.

A entrega do modo fixo inclui **16 testes de domínio/persistência**, com oito cenários setoriais compatíveis e três ciclos explicitamente rejeitados, além do teste de navegador dedicado (`tests/browser-escala-fixa.cjs`). Cobre invariância de mês/feriados, 44→40h, fase de 42h/ACT, vigências, folgas e restrições recorrentes, noites/interjornada, cobertura/intervalos, diagnóstico, CSV, salvamento/reabertura, etapas, tutorial, impressão e celular.

## Próximos passos — planejados

| Ordem | Funcionalidade | Escopo solicitado |
| --- | --- | --- |
| 2 | Quadro diário detalhado | Visualizar colaboradores, funções, jornadas, intervalos, folgas e cobertura ao longo de uma data ou dia do padrão fixo. |


O quadro diário **ainda não está implementado**. PDFs para empregador e colaboradores foram entregues em 29/10/2026. Os modos dinâmico e fixo, seus CSVs e a impressão/PDF estão disponíveis. Escopo, critérios de aceite e limites: [próximas funcionalidades](docs/planos/evolucao-escalas.md).

## Conversão da escala atual 6×1 para uma proposta 5×2

1. Escolha o modo. Preencha colaboradores, jornadas, funcionamento e folgas **como estão atualmente no 6×1**; no dinâmico, também o período e os feriados; no fixo, a referência jurídica. Para avaliar suficiência, ative a cobertura e informe a demanda por função, horário e dia.
2. Em **Conversão e comparação**, no dinâmico escolha o mês de destino; em ambos, escolha a vigência automática ou uma simulação explícita de 42h/40h e a distribuição de folgas. Clique em **Gerar proposta 5×2 e comparar**.
3. Confira a comparação, os horários descobertos e a nova grade. Ambas as propostas podem ser ajustadas nos cards: por data no dinâmico ou por dia da semana em todo o padrão fixo. Ambos têm exportação própria. A prévia avulsa e a exportação da escala atual continuam disponíveis separadamente.

A origem e a proposta são configurações e resultados distintos. A conversão não troca o modelo, período ou cadastro da origem. O snapshot original preserva uma grade já gerada, incluindo seus ajustes manuais; sem grade anterior, a referência usa os horários atuais informados, sem reduzir a duração para limites futuros. Para comparar períodos de comprimentos diferentes, o relatório projeta o padrão original 6×1 também no mês de destino. Ajustes pontuais datados da grade original não são transpostos automaticamente para outras datas.

Os dias de funcionamento são preservados: uma loja aberta de segunda a sábado continua aberta aos sábados. A geração inicial da proposta distribui até cinco dias de trabalho e preserva contratos e funções de referência. Horários atuais/importados orientam a proposta, mas não impõem um teto à nova duração. Sugestões adicionais de mudança de horário, turno ou função são buscadas em uma etapa própria, com prévia antes de aplicar. Respeita dias permitidos e folgas fixas atuais; sábado e domingo fixos são uma escolha explícita no destino. Pode sugerir novas saídas para ratear a carga, sem presumir ACT/CCT. Sem ACT/CCT, a distribuição transitória de 42h em cinco dias permite até 8h24 entre 16/12/2026 e 15/12/2027. Fora dessa exceção, mantém até 8h diárias sem outra base aplicável; restrições individuais permanecem obrigatórias.

A busca de folgas é determinística, com até duas rodadas e orçamento proporcional ao quadro (120 a 2.400 avaliações), dividido por pessoa; prioriza incompatibilidades, déficit semanal e lacunas, nessa ordem. Não é uma prova de otimização global. Os diagnósticos distinguem:

- **Suficiente:** a proposta cobre as demandas informadas, sem incompatibilidades objetivas ou déficit do alvo de horas. Pendências documentais continuam indicadas separadamente.
- **Insuficiente:** há lacunas e uma insuficiência demonstrável de capacidade por função, por horas ou dias-pessoa. A comparação explica os limites e os períodos descobertos.
- **Ajustes necessários:** persistem lacunas de distribuição/disponibilidade ou déficit de jornada, sem prova de que contratar seja obrigatório.
- **Incompatível:** a cobertura foi atendida, mas a proposta ainda contém erros de jornada/repouso.
- **Não avaliada:** não há demanda nem referência de presença válida no período, ou existem avisos que impedem a conclusão. Sem demanda cadastrada, a conversão usa a presença atual como referência condicional, identificada na interface.

O pico de faltantes é ausência simultânea, não uma estimativa exata de contratações. Demandas sobrepostas continuam usando o maior mínimo, com intervalos descontados e trabalho noturno tratado pelo motor existente. Feriados nacionais são recalculados para o destino; feriados locais permanecem nas datas cadastradas e devem ser revisados para o novo período.

O formulário de ACT/CCT é compartilhado pela prévia e pela proposta. Para retratar a empresa, informe o instrumento real; hipóteses futuras devem ser testadas em modo de simulação e não representam um acordo firmado. Identificação, vigência e cláusulas precisam corresponder ao cenário. Um cadastro não representa dois instrumentos distintos simultâneos; nesse caso, faça simulações separadas. A referência automática preserva o instrumento aplicável à origem e suas condições, sem usar um acordo integralmente futuro ou expirado para autorizar a jornada atual. A proposta usa o cadastro selecionado para seu cenário e confere as datas.

A referência atual 6×1 criada automaticamente pela conversão conserva seu contexto de **44h**, inclusive na grade, resumo semanal, CSV, diagnóstico e busca de ajustes. Uma fase futura selecionada nos controles não deve recalcular essa referência como 42h ou exigir dois repousos. A proposta mantém sua própria fase. A prévia avulsa gerada explicitamente continua usando a referência legal escolhida; excessos reais e intervalos ausentes continuam sendo apontados. O contexto permanece após recarregar e é substituído ao gerar uma nova prévia avulsa.

Exemplo de conferência do preenchimento: 08h–18h com intervalo 11h–13h representa **8h efetivas**, ou 40h de segunda a sexta; mais 4h no sábado fecha 44h. A janela operacional da empresa não substitui os horários individuais importados ativos. Informar 08h, início de intervalo 18h e os dois últimos campos zerados representa turno contínuo de 10h, não um intervalo de almoço.

Mudanças na origem ou no destino suspendem a conclusão anterior e bloqueiam sua exportação até gerar uma nova proposta. Ajustes na grade proposta recalculam a comparação sem alterar a referência original. A conversão fica no armazenamento local, sujeita ao espaço disponível no navegador; se o salvamento falhar, a interface avisa para exportar antes de sair. Módulos: `domain/conversao.js` e `ui/conversao.js`. Regressões: `tests/conversao.test.cjs` e `tests/browser-conversao.cjs`.

## Desenvolvimento

Requer Node.js 22 ou superior.

O leitor Excel é `@e965/xlsx` 0.20.3, fixado no lockfile. O build publica apenas `xlsx.mjs` e sua licença em `assets/vendor/`; o servidor de desenvolvimento atende o mesmo caminho. O módulo é carregado localmente quando o usuário seleciona um relatório da Domínio, sem enviar a planilha a um serviço externo.

```sh
npm ci
npm run dev
```

O servidor local usa a porta 3000. Para outra porta, use `PORT=3001 npm run dev`. Abra a aplicação por HTTP: módulos JavaScript não devem ser executados abrindo o HTML diretamente pelo sistema de arquivos.

## Organização

```text
index.html                      Estrutura e conteúdo da aplicação
login.html                      Página de entrada
middleware.js                   Proteção de páginas e recursos na Vercel
api/index.js                    Função única da Vercel (rewrite de /api/*); rotas em server/routes.js
server/auth.js                  Senha, assinatura e validação das sessões
assets/css/styles.css           Estilos próprios e impressão
assets/js/
  main.js                       Verificação de sessão e inicialização
  session.js                    Controle da expiração na interface
  login.js                      Envio do formulário de login
  app.js                        Montagem da aplicação e coordenação dos módulos
  config/                       Regras de jornada e constantes
  domain/                       Datas, feriados, cálculo e validação das escalas
  state/                        Estado inicial e persistência
  ui/                           Formulários, colaboradores, calendários e comparação
  workers/                      Geração, conversão e busca de ajustes em segundo plano
  shared/                       Formatação de texto e escape
  import/                       Leitura e validação de CSV e relatórios Domínio
  export/                       Geração e download de CSV
scripts/                        Servidor local e preparação da publicação
tests/                          Regressões e fluxos no navegador
docs/estado-do-projeto.md        Implementado, limitações e validações
docs/planos/evolucao-escalas.md   Escala fixa e PDFs entregues; quadro diário planejado
```

O domínio recebe a configuração explicitamente, por meio de `createDomain(state)`, e não acessa HTML, armazenamento ou variáveis globais da aplicação. `gerarDadosEscala()` devolve a escala e suas validações; a interface decide quando exibi-la e salvá-la. Cada instância da aplicação possui seu próprio estado. No dinâmico, o toggle de dois turnos mostra os grupos A/B para duas semanas; no fixo, mantém os grupos em todas as semanas. Atualiza os horários da escala existente, inclusive ao mudar a entrada do Turno B, preservando status, folgas e horas ajustadas manualmente.

A interface recebe suas dependências na criação: estado, funções do domínio, persistência, recursos do navegador e callbacks entre seções. Os eventos são registrados em `bindEvents()`, e os dados são restaurados em `init()`. Importar os módulos não inicializa a página.

A persistência mantém a chave `fintria-escala-dp-v2` e o formato dos dados da versão anterior. A restauração atualiza o mesmo objeto de estado, preservando as referências usadas pelos módulos. No modo dinâmico, a regra de abrir no mês atual foi mantida; o fixo preserva sua referência jurídica independente do mês.

Para manutenção:

- Alterações em cálculos e validações pertencem a `domain/`; mantenha o acesso ao DOM em `ui/`.
- Regras e referências compartilhadas ficam em `config/regras-jornada.js`.
- Novos eventos devem invalidar a escala quando a configuração mudar e salvar as alterações pela persistência.
- Preserve a chave de armazenamento; mudanças no formato exigem migração dos dados existentes.

Ao ativar **horários por dia**, a geração limita a carga à janela de cada dia e redistribui o restante entre os dias com disponibilidade. Por exemplo, 44h em 6×1 podem ser distribuídas em 8h de segunda a sexta e 4h no sábado. O preenchimento `08:00 / 12:00 / 00:00 / 00:00` representa trabalho das 8h às 12h sem intervalo. O alvo programado é o menor entre a jornada contratual e o limite aplicável à fase/enquadramento, preservando o contrato cadastrado. Se esse alvo exceder a capacidade dos horários, o resumo indica déficit. Turnos únicos também são limitados quando usados no horário padrão; a alternância A/B preserva sua duração a partir da entrada do turno.

Na escala 5×2, os dias não operacionais já contam como folga. Quando há operação nos sete dias, a rotação verifica a última folga da semana anterior e antecipa uma das duas folgas, se necessário, para evitar sete dias consecutivos sem acrescentar um terceiro repouso. A decisão é estável ao gerar períodos sobrepostos. A política de feriados pode **manter as folgas e acrescentar o feriado** (padrão desde 18/11/2026: o feriado abona sua carga e os demais dias mantêm a jornada, por exemplo quatro dias de 8h24 + 8h24 abonadas = 42h) ou **contar o feriado entre as folgas** (com pendência de fundamento: o feriado ocupa uma das folgas, não gera abono e a carga cheia vai para os dias trabalhados, por exemplo cinco dias de 8h24). A geração escolhe apenas as folgas restantes, sem duplicar um feriado que já cair em dia fechado ou em folga. Se dias fechados e feriados já ultrapassarem a quantidade de folgas, eles são preservados e o relatório explica a limitação. A opção **Trabalhar neste feriado**, em cada feriado, permite trabalho nessa data e mantém a distribuição normal das folgas; ela não obriga um colaborador que já estaria de folga a trabalhar. O ciclo 12×36 é preservado.

Na seção **Definição de folgas**, o seletor **Modelo de folgas** oferece **Sábado e domingo — 5×2**. O modelo mantém os dois dias fixos para todos os colaboradores e preserva os dias operacionais e a configuração personalizada anterior. Um feriado não trabalhado durante a semana não desloca o fim de semana fixo; o relatório explica quando isso gera mais de dois dias sem expediente. Ao voltar para o modelo rotativo ou fixo personalizado, os dias permitidos anteriores são recuperados. O modelo pronto só é aplicado ao 5×2.

A base de compensação não oferece acordo individual. Dados antigos com essa seleção são migrados para **Nenhuma compensação informada**, e a escala anterior é invalidada para nova geração.

## Vigência e enquadramento EC 141

O modo padrão **Automático** resolve a fase em cada data: 44h/um repouso antes de 16/12/2026, 42h/dois repousos a partir dessa data e 40h/dois repousos a partir de 16/12/2027, conforme o texto fornecido para o projeto. As opções **Simular** são explicitamente identificadas e não certificam a vigência real. As regras estão em `domain/ec141.js`.

A carga programada é limitada pela fase sem sobrescrever a jornada contratual, reduzir proporcionalmente contratos de até 40h ou alterar salários. O padrão 6×1 é ajustado para dois repousos quando exigido; manter semanas com um repouso requer a modalidade coletiva mensal. Semanas que atravessam um marco usam o menor limite como programação conservadora e recebem pendência de conferência; não é inventado rateio legal dentro da semana.

**Condições do ACT/CCT** registra identificação, início/fim de vigência, compatibilidade das cláusulas, autorização/limite diário, compensação mensal dos repousos, compensação de horas e regime 12×36. Selecionar ACT/CCT ou banco de horas não atenua excessos por si só. A apuração de compensação de horas exige todos os dias do período, mesma referência de vigência, média efetiva e teto de pico autorizado. O cálculo usa trabalho real em minutos; continua pendente a conferência documental da cláusula. Períodos sem dados completos ou que cruzem fases não recebem aprovação automática.

A compensação mensal dos repousos exige ACT/CCT válido no mês inteiro. A referência aritmética é `ceil(2 × dias do mês / 7)`, exibida no resultado e sujeita ao critério da cláusula; meses de transição ficam pendentes. O repouso dentro de sete dias é validado separadamente. `diasApuracao` mantém o mês completo mesmo quando a geração começa depois do dia 1; edições na grade prevalecem sobre cópias restauradas do contexto.

A análise individual **Enquadramento EC 141 e proteção salarial** fica desativada por padrão (`analiseEnquadramentoAtiva: false`) e pode ser ativada na etapa 7, em **Analisar enquadramentos individuais (arts. 2º, 8º e 9º)**; enquanto desativada, vale o descrito a seguir. O cadastro não exige salários ou pisos nem emite pendências pela ausência desses dados. Registros avançados existentes são preservados, mas não alteram os limites usados na escala nem aparecem como enquadramentos aplicados no CSV enquanto a análise estiver desativada. A geração segue a regra geral; as validações de jornada, repousos, ACT/CCT e cobertura continuam ativas.

O código da análise avançada permanece disponível para eventual retomada: comparação de remuneração/pisos, requisitos do art. 8º e contrato público/aditamento do art. 9º. A ativação é feita pelo controle da etapa 7 e fica salva no preenchimento. Testes específicos exercitam esse modo separadamente. O 12×36 continua sujeito à conferência do regime específico, independentemente dessa análise individual.

A validação legal recebe contexto anterior para interjornada e sequências de trabalho e retorna apenas os achados referentes à grade. Resultados calculados por versões anteriores das regras são descartados na restauração, preservando os cadastros. O CSV passa a ser um relatório detalhado com horários, horas, abonos, alvo, contrato, fases e ocorrências recalculadas; exportações com incompatibilidades ou pendências são identificadas como **RASCUNHO**.

## Fechamento semanal e feriados

O selo **HORAS OK** indica somente o fechamento do alvo programado, não a aprovação das verificações legais. O resumo semanal usa uma única apuração (`domain/resumo-semanal.js`) para a apresentação e a validação contratual: **horas trabalhadas + horas abonadas por feriado = total considerado**. O abono vale apenas para feriado dispensado em um dia originalmente previsto como trabalho. Com a política **contar entre as folgas**, quando o feriado ocupa uma das folgas no 5×2/6×1 e a semana mantém a quantidade normal de dias de trabalho, ele é repouso e não gera abono; a carga cheia é distribuída nos dias trabalhados. Se dias fechados e feriados já ultrapassarem as folgas e a pessoa trabalhar menos dias, o feriado continua abonado. Feriado em folga, feriado trabalhado e folga compensatória não geram esse crédito. A descrição do abono, com data, nome e carga, aparece no Resumo da semana.

O crédito não é contado como presença na cobertura nem como hora efetivamente trabalhada para o limite semanal. A carga original de cada dia fica em `horasPrevistas`; para escalas antigas sem esse campo, a apuração usa a distribuição original da carga contratual entre os dias previstos da semana. Uma falta em outro dia continua gerando déficit. Nomes originais de demonstração intactos são substituídos por Colaborador 1 e Colaborador 2 na restauração; registros personalizados são preservados.

## Cobertura operacional

Ative o toggle de **Cobertura operacional** para cadastrar faixas recorrentes, informando função, horário, mínimo de pessoas, dias da semana e aplicação em feriados. A seção fica recolhida quando desativada. O select de função lista somente os cargos preenchidos livremente em **Cargo / função** nos colaboradores; novos cargos são cadastrados ali. Desativar a cobertura suspende a análise e preserva as faixas salvas. Cadastros antigos que já tinham faixas mantêm a análise ativa na migração. Nomes de função ignoram acentos, maiúsculas e espaços extras; a função principal já está habilitada e funções adicionais podem ser marcadas na ficha. Cada pessoa é contada somente na função alocada em cada período; habilitação não implica presença simultânea em várias funções. Pausas continuam excluídas.

Ao gerar a escala, o relatório mostra data, função, período descoberto, mínimo, presentes e faltantes. A análise usa os horários individuais, exclui intervalos e folgas e considera plantões iniciados no dia anterior. Horários noturnos têm término no dia seguinte. Faixas sobrepostas da mesma função usam o maior mínimo, sem somar demandas duplicadas. Os dias/feriados escolhidos referem-se ao início da faixa, independentemente dos dias operacionais da empresa.

Na geração inicial, a pausa mantém sua distância da entrada configurada, inclusive no Turno B; em jornadas menores, é antecipada para caber no plantão. A cobertura utiliza os limites explícitos da pausa efetiva quando disponíveis, incluindo jornadas recortadas por restrições e ajustes de horário. O intervalo efetivo aparece na descrição do dia na grade. A análise ocorre em minutos e se limita ao período selecionado. O total de horas-pessoa faltantes soma a duração de cada lacuna multiplicada pela quantidade de pessoas que faltam.

O módulo `domain/cobertura.js` é independente da interface e não modifica a configuração ou a escala. As demandas ficam em `demandasCobertura`, preservando a chave existente do armazenamento. Sem demandas, esse módulo isolado identifica a cobertura como não avaliada. Na conversão, um diagnóstico separado compara a presença da referência atual com a proposta, sem alterar ou cadastrar demandas automaticamente. Alterar demandas ou cargos invalida a escala; editar um status diário recalcula a cobertura. A análise isolada diagnostica lacunas; o fluxo de conversão usa essa análise para buscar uma distribuição das folgas.

## Cadastro por planilha

Além do CSV e do cadastro manual, a terceira seção recolhível **Importar planilha da Domínio — Quadro de Horário de Trabalho** aceita relatórios `.xls` e `.xlsx` de até 5 MB. As quatro formas (manual, CSV, Domínio e SCI) começam fechadas. A prévia informa empresa, CNPJ, empregador/endereço, pessoas e pendências antes de alterar o cadastro. O conteúdo original dos relatórios enviados por usuários não é publicado com a aplicação.

O importador identifica as colunas pelo título e reúne linhas de cada colaborador pelo código. Preserva nome, cargo, admissão, CTPS/série com zeros à esquerda, visto fiscal, dias agrupados ou separados, entradas, intervalos, saídas, folgas e ciclos. Empresa, páginas indicadas, licenciamento do relatório e células adicionais ficam guardados como metadados. A lista **Colaboradores cadastrados/importados**, ao final da seção, permite consultar os valores originais e revisar os horários individuais, sem sobrescrever o registro original da importação.

A ausência da carga contratual nos relatórios da Domínio não gera avisos ou pendências de importação. O campo de jornada contratual de referência e sua conferência permanecem disponíveis, com as validações de valores e limites da escala.

Os horários individuais são usados na geração, validação, cobertura e conversão 6×1 compatível; não são reduzidos a um horário padrão da empresa. Na referência importada, mantém-se a duração efetivamente informada, mesmo que produza alertas legais ou exceda a carga contratual confirmada. Admissão impede trabalho em datas anteriores, marcadas como **NC**, sem contá-las como folga; a semana parcial recebe conferência específica. A exportação CSV inclui a empresa e a identificação da Domínio.

Informações não disponíveis no relatório não são inventadas:

- Sexo ausente pode ser preenchido automaticamente por alta predominância na base local de prenomes, com origem e porcentagem identificadas; os demais casos ficam **Não informado**. A carga semanal é calculada dos horários completos, identificada como estimativa até confirmação do contrato; não é presumida como 44h.
- Horários `00:00–00:00` sem indicação de folga, intervalos fora da jornada e dias conflitantes ficam pendentes de revisão. A geração exige horários completos. Dias da semana não listados no relatório são considerados folga automaticamente, sem necessidade de marcar uma opção. Lacunas na numeração de ciclos permanecem pendentes, pois não determinam a duração real do ciclo.
- Ciclos `1º Dia/2º Dia` exigem a data de referência de cada pessoa. Não é presumido grupo A/B pela ordem do cadastro nem pela data de admissão. Jornadas semanais alternadas permanecem semanais até confirmação do usuário; o nome do arquivo não torna toda a equipe 12×36. Um ciclo de dois dias com plantão de 12h de permanência e segundo dia livre é reconhecido como 12×36, sujeito às validações do regime.
- Intervalo vazio permanece vazio, sem inserção automática de pausa. Cobertura mínima, tratamento de feriados e instrumento coletivo precisam ser conferidos na operação. Não se conclui suficiência com dados individuais pendentes.

Adicionar exige a mesma empresa e rejeita códigos já cadastrados. Substituir por outra empresa reinicia cobertura, instrumento coletivo e feriados locais anteriores, conforme aviso da prévia. As demais configurações são preservadas. A importação invalida os resultados anteriores para nova geração.

Os três arquivos originais foram lidos no desenvolvimento: 7 colaboradores no quadro de comércio, 6 no de drogaria e 17 no misto, com 4 ciclos explícitos. Os testes no repositório usam versões **fictícias**, sem nomes, documentos ou empresas reais, e reproduzem também o preâmbulo BIFF8 irregular desses relatórios. A normalização aceita somente o padrão comprovado de registros BLANK anteriores ao BOF da aba; não tenta recuperar dados arbitrariamente. Planilhas com fórmulas são rejeitadas, sem execução de fórmulas ou macros. Limites adicionais: 500 colaboradores, 20 abas, 10 mil linhas e 200 colunas por aba.

Módulos: `import/arquivo-dominio.js`, `import/dominio.js`, `domain/perfil-dominio.js` e as interfaces correspondentes. Regressões: `tests/dominio.test.cjs` e `tests/browser-dominio.cjs`.

Em **Colaboradores → Preencher colaboradores por planilha**, baixe **modelo-colaboradores.csv**, abra no Excel ou LibreOffice e preencha a partir da segunda linha. Mantenha as quatro colunas: **Nome**, **Sexo** (Feminino/Masculino ou F/M), **Cargo / função** e **Horas semanais** (1 a 44 em múltiplos de 0,5). Salve como CSV, preferencialmente UTF-8; para esse modelo, arquivos `.xlsx` devem ser salvos como CSV antes de importar. O relatório da Domínio possui uma importação própria que aceita `.xls` e `.xlsx`. O modelo contém somente o cabeçalho, sem pessoas fictícias para importar por engano.

A leitura aceita delimitadores ponto e vírgula, vírgula ou tabulação, campos entre aspas, decimais com vírgula e codificações UTF-8, UTF-16 com BOM ou Windows-1252. Limites: 1 MB por arquivo e 500 colaboradores no cadastro resultante. Todos os registros precisam ser válidos; erros são informados por linha e nenhum cadastro muda antes da confirmação. A prévia mostra até 20 pessoas.

O padrão **Adicionar** preserva os registros atuais. **Substituir** remove os colaboradores anteriores e seus dados individuais e mantém as demais configurações. A prévia explica o efeito de cada modo. Nomes repetidos são pessoas distintas: não há atualização automática por nome. Os IDs são gerados pelo sistema. A importação atualiza as funções disponíveis na cobertura, invalida a escala anterior e persiste o cadastro. Confira o cadastro e a cobertura antes de gerar novamente. O arquivo é processado apenas no navegador.

Parser e validação: `assets/js/import/colaboradores.js`. Interface: `assets/js/ui/importar-colaboradores.js`. Regressões: `tests/importacao-colaboradores.test.cjs` e `tests/browser-importacao.cjs`.

## Tutorial guiado

O botão **Tutorial guiado**, ao lado de **Limpar dados salvos**, inicia nove etapas com destaque da área correspondente, instruções e contador. É possível avançar, voltar, concluir ou encerrar com **Esc**. O tutorial não altera o cadastro nem gera uma escala; a cobertura continua opcional. A implementação fica em `assets/js/ui/tutorial.js`, com regressões em `tests/browser-tutorial.cjs` para desktop e celular, navegação por teclado e preservação dos dados.

## Persistência e hospedagem

A evolução para PostgreSQL/PostgREST com isolamento por escritório está descrita no [plano de persistência](docs/planos/persistencia-postgresql.md), junto à [análise dos fluxos de autenticação n8n](docs/planos/autenticacao-n8n.md). O acesso será provisionado por administração autorizada, sem autocadastro público. A API será preparada para rodar na Vercel ou na VPS, com futura hospedagem no domínio fintria.com.br. A [primeira entrega técnica](database/README.md) já implementa migração SQL, RLS, RPCs de rascunhos, histórico/auditoria e serviços portáteis de API, testados em PostgreSQL 17 e PostgREST 14.15 (versão confirmada na VPS). A segunda entrega já inclui login individual, abertura/revogação de sessões, rotas HTTP e interface de empresas/rascunhos com cache separado e migração local explícita. O operador já confirmou o login individual na Vercel e iniciou a validação de rascunhos no servidor. O modo padrão do código continua compartilhado até configurar as variáveis. O [registro de implantação](docs/implantacao-atual.md) distingue os resultados reais das verificações locais. O [guia n8n](integrations/n8n/README.md) documenta a configuração.

A janela do tutorial pode ser arrastada pelo cabeçalho com mouse ou toque. A posição escolhida é mantida entre as etapas e ajustada aos limites da tela, inclusive ao redimensionar. Pelo teclado, foque o cabeçalho e use as setas; Esc continua encerrando o tutorial. Ao reabrir, o posicionamento volta a ser automático.

A etapa 7 é apenas informativa: mantém as orientações e a linha do tempo da EC 141, sem o antigo simulador “Comparar as três referências”. A conversão e a comparação entre escala atual e proposta continuam na etapa 8.

## Horários individuais e sábado compensado

Todos os colaboradores podem ter horário por dia: use **Definir horário individual por dia** na ficha ou revise o perfil importado da Domínio. Turnos contínuos aceitam apenas Entrada/Saída ou Entrada/primeiro horário final. A confirmação da carga preserva o contrato; sem confirmação, a referência acompanha a soma dos horários. A ficha sinaliza divergências e carga acima de 44h; a conversão bloqueia referências contratuais inválidas.

Sábado **Compensado** retira o trabalho fixo sem gerar abono fictício. Se faltar carga semanal, pode haver reposição somente dentro da disponibilidade declarada e dos limites/descansos; o exemplo de 9h de segunda a quinta e 8h sexta fecha 44h sem trabalhar sábado. A proposta 5×2 pode escalonar intervalos para melhorar a cobertura, preservando duração da pausa, horas e escala atual. A busca de ajustes também inclui pausas. Detalhes e limites: [guia de horários individuais](docs/horarios-individuais.md).

## Interface e manutenção visual

A interface usa navegação lateral, cabeçalho claro, etapas compactas durante a rolagem, cartões com hierarquia de títulos e ações principais em verde. Login, formulários, cadastros, modais, seleção de empresa, salvamento e grades compartilham a mesma linguagem visual. No celular, os controles de formulário têm tamanho adequado para toque e fonte de 16px para evitar zoom automático; a grade mantém rolagem própria. Foco de teclado, estados desabilitados, movimento reduzido e impressão são preservados.

A camada visual compartilhada fica em `assets/css/interface.css`; estilos específicos permanecem nos arquivos de navegação, workspace, diálogos, movimento e login. A paleta das classes utilitárias fica em `tailwind.config.cjs`, com entrada em `assets/css/utilities-source.css`. Depois de alterar classes ou configuração, execute `npm run build`. Não editar o CSS gerado. Guia: [interface e revisão visual](docs/interface.md).

## Administração de usuários

O menu lateral pode ser recolhido/expandido e mostra nome, perfil, geração de escala e empresas/rascunhos. Gerentes e Admins têm a janela **Usuários**, com lista e pesquisa por nome, e-mail ou escritório, cadastro, edição de nome/e-mail/perfil, toggles de situação e empresas autorizadas dentro da edição. Admin vê todos os usuários; Gerente vê os vínculos do próprio escritório e não edita Admins. Operador não tem acesso à gestão. A migração **008** habilita a nova janela; não há mais uma entrada separada de Acessos dos operadores. Operadores acessam somente as empresas atribuídas; Gerentes administram seu escritório; Admin tem acesso global. A migração 004 e a promoção explícita da identidade do proprietário habilitam o novo modelo: [guia de ativação](docs/administracao-usuarios.md). Não há senha administrativa adicional nem cadastro público. Cadastro e vínculos são atômicos, com bcrypt e auditoria; o servidor valida o escopo de cada operação.

Gerente e Admin podem cadastrar e editar empresas com razão social/CNPJ, preservando seus rascunhos e permissões. Admin também pode criar escritórios pelo menu lateral. Seletores e buscas exibem ambos os dados; a importação Domínio identifica o CNPJ no escritório e permite confirmar cadastro novo sem misturar colaboradores. Requer migrações 005/006: [operação e ativação](docs/cadastro-empresas.md).

Os rascunhos salvos pertencem à empresa e podem ser abertos por outros usuários autorizados, mesmo quando criados por colegas. Preenchimentos e escalas geradas só chegam ao servidor ao usar **Salvar preenchimento**; **Salvar uma cópia** cria outro planejamento. Não há salvamento automático na nuvem.

O botão **Sair** fica no final do menu lateral, com ícone acessível quando recolhido.

## Empresa atual e Preenchimentos

O menu e o cabeçalho abrem a janela **Empresa atual e Preenchimentos**, organizada em empresa/escritório e preenchimentos disponíveis. A empresa usa um único seletor: ao clicar, abre a lista com busca interna por razão social ou CNPJ, com ou sem pontuação. A busca filtra as opções sem trocar a empresa até uma seleção explícita; aceita teclado e informa quando não há resultados. O botão principal é **Usar esta empresa** para um preenchimento ainda não salvo ou **Abrir preenchimento** para um registro existente. A ação permanece visível no rodapé da janela; recuperação e importação de dados antigos ficam numa área recolhível.

Durante o preenchimento das etapas (oito no dinâmico, sete no fixo), uma barra fixa inferior mostra razão social/CNPJ, escritório e nome do preenchimento aberto. Novos preenchimentos recebem nome com data e hora local, por exemplo **Planejamento de escala — 27/10/2026, 14:05:06**. O nome pode ser editado; abrir ou salvar um registro existente preserva seu título. O nome sugerido para uma cópia também inclui a data e hora da criação da sugestão. **Salvar preenchimento** atualiza o aberto diretamente, sem precisar abrir a janela. **Salvar uma cópia** pede o nome e cria outro registro na mesma empresa, preservando o original. **Trocar empresa ou abrir preenchimento** leva ao seletor. A barra informa alterações locais, confirmação no servidor e envio pendente; nesse último caso o botão passa a **Concluir salvamento** e a cópia fica indisponível até resolver o envio anterior.

Escolher outra empresa ou outro preenchimento no seletor não altera os dados nem o nome do que já está aberto. Salvar usa o contexto efetivamente aberto; cancelar a seleção mantém a empresa anterior como destino. Só o botão de abertura confirmado troca esse contexto. A barra se adapta ao celular, reserva espaço de rolagem, fica fora da impressão e não aparece nos painéis de gestão de cadastros. O contrato de persistência/idempotência/revisão permanece o mesmo; não há nova migração.

Na janela, selecione um registro salvo e use **Excluir preenchimento selecionado**. A confirmação identifica o nome e a empresa: a exclusão vale para todos os usuários autorizados, fecha o registro se estiver aberto e preserva os demais. Exige permissão de edição na empresa e bloqueia revisão desatualizada. O histórico interno é preservado; não há restauração pela interface. Requer a migração **007**: [operação e atualização do banco](docs/exclusao-preenchimentos.md).

## Avisos e confirmações

Alertas, confirmações e edição de valores usam modais com o estilo do sistema, incluindo os fluxos de limpeza local, rascunhos e calendário. O editor do dia apresenta um select de status e um campo para horas. Há cancelamento por Escape, confirmação por teclado, foco contido na janela e restauração do foco sem rolagem. Mensagens são inseridas como texto, e avisos simultâneos são exibidos em fila.

Componente: `assets/js/ui/dialogs.js` e `assets/css/dialogs.css`. `getDialogs(document)` retorna alert/confirm/prompt **assíncronos**; aguardar confirm/prompt antes de alterar dados. No ambiente da aplicação, env.alert/env.confirm/env.prompt usam esse componente. A escala não é alterada quando o usuário cancela uma pergunta. O módulo da sessão compartilha a mesma fila e o arquivo de diálogo é uma dependência pública do login, sem dados de usuário.

## Carregamento e animações

Operações demoradas de cadastro, rascunhos, login, importação e buscas de ajuste mostram um overlay modal com fundo escurecido/desfocado e animação central nas cores do sistema. Nas chamadas comuns, a indicação aparece após 180 ms para evitar piscar em operações rápidas. Ao gerar a escala atual ou a proposta 5×2, aparece imediatamente antes do cálculo, com o botão bloqueado até terminar. Geração e conversão usam um Worker local para manter a animação fluida; navegadores sem Worker mantêm um fallback com pintura do overlay antes do cálculo. Resultados de preenchimentos alterados durante o processamento são descartados. A indicação acompanha o término real da operação. Confirmações não ficam encobertas; buscas canceláveis mantêm Cancelar busca no overlay. Sucesso, falha e cancelamento liberam a interface, e uma operação não esconde o carregamento de outra ainda ativa.

Janelas têm entrada/saída suaves; painéis de gestão, login, tutorial e menu lateral também recebem transições. Movimento reduzido do navegador remove rotações e transições. Componentes: assets/js/ui/loading.js, assets/js/ui/motion.js e assets/css/motion.css. O loading acompanha aria-busy=true dos fluxos assíncronos; sempre remover esse atributo em finally, inclusive em erros e descarte de leitura de arquivo. O overlay não representa progresso percentual nem inventa duração de processamento. Não requer alteração de banco ou novas variáveis.

## Testes

```sh
npm test
# Integração opcional: requer Docker; cria apenas serviços locais descartáveis.
npm run test:persistence
# Login individual + interface, com banco real e provedor simulado (Docker + Chromium).
npm run test:identity:browser
npx playwright install chromium
npm run test:browser
```

Os testes de regressão importam os módulos reais. O teste de navegador prepara e serve a saída de produção e verifica modelos de escala, edição, persistência, turnos, comparativo, invalidação e download CSV. O CSS Tailwind é compilado localmente no build e servido pela aplicação. As fontes externas ficam bloqueadas nos testes, que usam o fallback do sistema; isso não comprova a disponibilidade do Google Fonts. A suíte inclui oito etapas em 320/375/768/1440 px, contraste do cabeçalho, impressão e login móvel.

A suíte de navegador roda em paralelo: `tests/browser.cjs` distribui os módulos `tests/browser-*.cjs` entre processos filhos, cada um com o próprio servidor e o próprio Chromium. Cada módulo abre o próprio contexto (armazenamento, relógio e rotas isolados), então os testes são os mesmos da execução sequencial; só deixam de esperar uns pelos outros. Os mais longos começam primeiro, pelos tempos da última execução (`test-results/browser-tempos.json`, fora do versionamento), e um módulo longo pode ser dividido em partes (`"nome@i/n"`, ex.: os modelos DEMO). A saída de cada módulo aparece junta, e uma falha não interrompe os demais: o resumo final lista todos os que falharam.

```sh
npm run test:browser                          # todos, até 4 processos (um por CPU)
BROWSER_WORKERS=1 npm run test:browser        # sequencial, como antes
node tests/browser.cjs folgas pdf             # só os módulos cujo nome contém o texto (requer build)
```

Não use mais processos que CPUs. Os cálculos da proposta rodam num Web Worker da página e, com os navegadores disputando as CPUs, um cálculo pode passar dos 30 s padrão do Playwright. Por isso, em paralelo, a espera padrão de cada ação sobe para 90 s (`BROWSER_TIMEOUT_MS` muda esse valor). As asserções e os tempos explícitos dos testes continuam os mesmos.

Para usar um Chromium já instalado:

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:browser
```

## Vercel

`npm run build` prepara `dist/` com `index.html`, `login.html`, `assets/` e o leitor Excel local com sua licença. A configuração em `vercel.json` define esse comando e essa pasta para os arquivos estáticos. Não há bundler para os módulos da aplicação: eles são publicados com seus caminhos relativos, e testes e ferramentas de desenvolvimento ficam fora da saída.

A implantação também precisa do middleware da raiz, da função `api/index.js` (com o rewrite de `/api/*` do `vercel.json`) e do módulo de autenticação em `server/`, processados pela Vercel separadamente dos arquivos estáticos. Publicar somente `dist/` em um servidor estático não reproduz a proteção de acesso. Configure `AUTH_SESSION_SECRET` nos ambientes utilizados e faça novo deploy, conforme [Login e sessão de 12 horas](#login-e-sessão-de-12-horas).

O Tailwind não é mais carregado por CDN: `npm run build` compila as classes usadas em HTML/JavaScript, gerando `assets/css/utilities.css` e copiando-o para `dist`. `npm run dev` executa esse preparo automaticamente. O arquivo gerado não é versionado; a versão do compilador está fixada no projeto. As fontes do Google continuam opcionais, com fallback local. Os dados permanecem no navegador e na origem do site; mudar o domínio da implantação não transfere o `localStorage` de uma origem para outra.

O painel **Preencher colaboradores manualmente** contém somente o formulário de inclusão (nome, sexo, cargo e carga contratual). Confirmar um cadastro adiciona a pessoa à lista **Colaboradores cadastrados/importados**, limpa o formulário e leva o foco para essa lista, onde todos os registros podem ser editados ou removidos. Confirmar uma importação CSV ou Domínio recolhe os painéis de importação e leva à mesma lista, com a mensagem de resultado visível. Prévia, cancelamento e erros não disparam essa navegação.

O domínio público informado pelo proprietário é `https://reescala.fintria.com.br`. Na Vercel, configure `APP_ORIGIN=https://reescala.fintria.com.br` para **Production** e faça novo deployment. O backend compara essa origem com o cabeçalho `Origin`; manter o domínio antigo causa **Origem inválida** no login e em outras operações. A troca de domínio não implica migração da hospedagem para a VPS. Detalhes e estado de confirmação: [registro de implantação](docs/implantacao-atual.md).

## Navegação por etapas

O preenchimento usa uma barra horizontal de oito etapas: Configuração, Tipo de escala, Feriados, Jornada, Folgas, Cobertura, Emenda Constitucional e Conversão e comparação. A barra permanece no topo durante a rolagem e fica compacta, mantendo nomes, etapa selecionada e indicadores de pendências; no celular, as abas continuam acessíveis por rolagem horizontal. Ao voltar ao início, recupera o tamanho normal. A troca de etapas não rola automaticamente a tela para baixo. Apenas a etapa selecionada aparece; os botões Avançar/Voltar e os links da barra usam os mesmos formulários, preservando os dados e rascunhos sem recarregar a aplicação. A etapa aparece no endereço (`#sec-jornada`, por exemplo), permitindo recarga, links diretos e voltar/avançar pelo navegador. A barra também aceita setas, Home e End, com indicação da etapa atual e foco no título ao navegar.

O tutorial abre a etapa de cada destaque e restaura a etapa anterior ao encerrar. A impressão acompanha a etapa aberta e inclui seus painéis expandidos. Módulo: `ui/etapas.js`; regressões específicas: `tests/browser-etapas.cjs`. Os testes dos demais fluxos navegam pela barra antes de operar seus campos.

As etapas mostram uma bolinha vermelha piscando quando o usuário sai de uma etapa com dados obrigatórios pendentes. Corrigir os dados remove a indicação; navegar pelo tutorial não registra visitas. A etapa aberta diretamente ao recarregar não presume visitas às demais: esse acompanhamento vale durante a navegação atual. O indicador inclui texto acessível, descrição das pendências e atalhos para os campos; com movimento reduzido, a bolinha fica estática.

A geração da **nova proposta 5×2** exige completar os dados obrigatórios de todas as etapas, mesmo das ainda não visitadas. A tentativa incompleta mostra uma lista de correções e mantém os dados existentes. A prévia avulsa continua disponível para diagnóstico. Cadastro manual e importações sem confirmação não são novos registros obrigatórios; cobertura desativada não exige faixas, e a seção de consulta da Emenda não exige preenchimento. Identificação/vigência do ACT/CCT só são exigidas quando essa base é selecionada; referências de ciclos e horários individuais são verificados quando utilizados. Alertas de mérito legal continuam nas validações da escala. Regras de preenchimento: `domain/preenchimento.js`; testes: `tests/preenchimento.test.cjs` e `tests/browser-pendencias.cjs`.

## Plantões 12×36 com condições específicas de CCT

Em **Tipo de escala → Condições do ACT/CCT**, selecione a base ACT/CCT, preencha identificação e vigência, marque o instrumento para o regime 12×36 e configure as cláusulas aplicáveis:

- **Computar o intervalo intrajornada como jornada**: mantém a pausa real, mas credita sua duração no cômputo.
- **Acrescentar crédito fixo de 1h por plantão com trabalho entre 22h e 5h**: aplica a regra específica declarada pelo usuário. Não é um cálculo universal do fator legal da hora noturna reduzida, adicional ou prorrogações.

Exemplo: 19h–6h com pausa 22h–23h preserva **10h efetivas**, soma **1h de intervalo computado + 1h de crédito noturno**, totalizando **12h computadas**. O ciclo importado com primeiro dia de trabalho e segundo de folga é identificado como 12×36 sob essas condições declaradas. A data individual de plantão continua necessária. A saída permanece às 6h e o descanso até o próximo plantão às 19h é de 37h reais. O modelo global 12×36 também preserva a janela real quando essas condições são usadas.

Os créditos só são concedidos aos plantões 12×36 com instrumento ACT/CCT válido na data, incluindo a compatibilidade da nova fase quando exigida. Sem vigência ou fundamento configurado, não são computados. Jornada diurna não recebe o crédito noturno. A cobertura usa a pausa individual importada e os horários de presença, sem contar créditos como disponibilidade. A soma acima de 12h computadas é apontada para revisão.

O resumo semanal e o CSV separam horas efetivas, intervalo computado e crédito noturno. Feriado dispensado abona as horas computadas originalmente previstas, sem duplicar créditos de trabalho. A média do ciclo do exemplo passa de 35h de relógio para 42h computadas; a carga contratual já confirmada pelo usuário é preservada, enquanto a referência ainda não confirmada acompanha essa estimativa declarada. A vigência é conferida em cada dia na geração. A configuração é salva no navegador; resultados antigos são invalidados pela nova versão das regras.

Módulo: `domain/computo-cct.js`. Regressões: `tests/computo-cct.test.cjs` e `tests/browser-computo-cct.cjs`, usando exclusivamente registros fictícios.


## Preenchimento conservador de sexo por prenome

A importação da Domínio consulta uma base local de frequências agregadas atribuídas ao **IBGE/Censo 2022** pelo espelho **ggustavowerlangg/ibge-nomes-2022**. Só preenche quando a predominância observada é **≥ 99%**, com **≥ 1.000 registros** e frequências positivas disponíveis para ambos os sexos. A comparação usa os valores originais antes de arredondar. Ausência de uma frequência não é considerada zero nem certeza de 100%. A fonte bruta contém 134.315 registros de sexo/frequência, relativos a 123.733 prenomes; a derivação preserva **10.582 prenomes com ambas as contagens**, dos quais **2.655** passam pelos critérios atuais. A base anterior (1.040 pares do Censo 2010) foi substituída integralmente para não misturar populações de censos diferentes.

A prévia e o cadastro identificam a estimativa, o prenome e a predominância; a porcentagem descreve a base histórica, sem garantir o sexo de uma pessoa específica. A consulta não utiliza terminações de nomes, não decide por sobrenomes e não envia nomes a serviços externos. Nomes fora da base, iniciais, nomes com dados insuficientes ou evidências divergentes ficam não informados. Por exemplo, Lucas, Tiago, Thamires e Hellen agora atendem ao limiar; Adair e Ariel continuam sem preencher. Combinações iniciais com sugestões conflitantes também são recusadas por cautela.

O botão **Preencher sexos por nome nos importados**, na lista de cadastrados/importados, atende registros antigos e atualiza as evidências das estimativas anteriores, inclusive quando o sexo permanece igual. Valores já informados e escolhas manuais são preservados, inclusive a escolha explícita de Não informado. Alterar o nome de um registro estimado reavalia a sugestão e a retira quando os critérios deixam de ser atendidos. A aplicação não altera automaticamente registros antigos ao carregar a página. CSV com registros estimados inclui origem e predominância; as informações também persistem no navegador. O modelo CSV e o formulário manual continuam respeitando o sexo preenchido pelo usuário.

Fonte, revisão fixa, hashes e limites: `assets/js/data/FONTES-NOMES.md`. Reprodução da base: `node scripts/gerar-base-nomes.js`. Regra: `domain/sexo-por-nome.js`. Testes: `tests/sexo-por-nome.test.cjs` e `tests/browser-sexo-nomes.cjs`.

## Login e sessão de 12 horas

A aplicação exige a senha compartilhada configurada no servidor. O navegador recebe um cookie HttpOnly, SameSite=Lax e Secure em HTTPS, assinado e com expiração fixa de 12 horas. Usar o sistema não prorroga a sessão. Ao expirar, o sistema bloqueia a interface e volta ao login; o servidor também bloqueia páginas e recursos protegidos. Sair remove o cookie, preservando os dados locais da escala. O acesso é compartilhado: não há contas individuais ou recuperação de senha.

**Antes de publicar na Vercel:** em Settings → Environment Variables, cadastre `AUTH_SESSION_SECRET` com um segredo aleatório de pelo menos 32 caracteres (gere com `openssl rand -hex 32`), nos ambientes usados, e faça um novo deploy. Não use a senha de acesso como segredo e não publique o valor no repositório. Sem essa variável, o acesso em produção fica bloqueado. Trocar o segredo invalida as sessões anteriores. O hash da senha é verificado no servidor; a senha não é enviada nos arquivos públicos. Não configure cache público para páginas protegidas.

`npm run dev` gera um segredo temporário em memória quando a variável não está definida; reiniciar o servidor encerra essas sessões. Para manter sessões locais, exporte a variável antes de iniciar. Os arquivos `.env` são apenas modelo de configuração: o servidor nativo não os carrega automaticamente. O build estático sozinho não fornece autenticação: na hospedagem devem estar ativos o middleware e a função `api/index.js` da Vercel.

Validação específica: `node --test tests/auth.test.cjs` e `npm run test:auth:browser`. A suíte anterior de interface usa um servidor de teste sem autenticação para isolar as regressões funcionais; a suíte de autenticação usa o bloqueio real, inclusive nos recursos estáticos.

## Restrições individuais dos colaboradores

Na lista **Colaboradores cadastrados/importados**, abra **Restrições individuais** na ficha da pessoa. O preenchimento é opcional e atende cadastros manuais, CSV e Domínio. Há quatro condições por período (férias, afastamento, indisponibilidade ou folga obrigatória), indisponibilidades e folgas recorrentes por dia da semana e uma janela de horário permitido por dia. Salvar um horário para um dia já cadastrado substitui a janela anterior. Datas são inclusivas; janelas com saída anterior à entrada atravessam a meia-noite. Dias sem janela adicional mantêm a jornada configurada.

As condições são salvas no navegador e aplicadas tanto à escala atual quanto à proposta, nas respectivas datas. Alterar ou remover uma restrição invalida a escala e a comparação anteriores. Restrições com datas/horas inválidas e sobreposição de férias com afastamento não são aceitas. Dados legados sem restrições mantêm o comportamento anterior.

- **Férias (VA) e afastamento (AF):** retiram o colaborador da cobertura e diminuem a meta de alocação pelas horas que estavam originalmente previstas, sem redistribuir essas horas aos demais dias. Não são folgas compensatórias nem abono de feriado. A carga contratual permanece intacta. O resumo semanal discrimina período e horas retiradas da meta. Isso não calcula salário, benefícios ou efeitos previdenciários; apurações coletivas de compensação que incluam ausências ficam pendentes de conferência.
- **Indisponibilidade (I) e folga obrigatória (F):** impedem trabalho, inclusive por período. Na distribuição semanal, os dias obrigatórios são considerados antes das folgas opcionais. Não há abono automático para indisponibilidade. Se os bloqueios exigirem mais dias sem trabalho que o modelo comporta, a escala permanece como rascunho com a incompatibilidade e a orientação para revisar as condições/modelo.
- **Horários permitidos:** recortam a presença à interseção entre a jornada gerada e a janela permitida, preservando a pausa real e sem estender o expediente. O relatório explica as horas não alocadas e as lacunas por função. Esta etapa não busca automaticamente outro turno nem redistribui todas as horas perdidas; déficit da distribuição gerada não comprova, isoladamente, necessidade de contratação.
- **Turnos noturnos e 12×36:** uma data bloqueada também impede o plantão iniciado na véspera que invadir esse dia. Por segurança, esse plantão é retirado inteiro e identificado. Plantão 12×36 que não caiba na janela não é encurtado: fica indisponível, com diagnóstico e âncora do ciclo preservada. Data anterior à admissão continua sendo NC.

A grade, impressão, CSV, validações legais, cobertura operacional e comparação utilizam a presença resultante. Edições manuais não podem ultrapassar bloqueios ou janelas: é necessário revisar a condição no cadastro e gerar novamente. O comparativo de capacidade por função desconta ausências e janelas restritas. Resultados salvos de versões anteriores são invalidados pela nova versão das regras.

Regras em `assets/js/domain/restricoes.js`; formulário em `assets/js/ui/restricoes.js`. Testes: `tests/restricoes.test.cjs`, incluindo uma matriz de operações de comércio, padaria e drogaria, e `tests/browser-restricoes.cjs` na suíte de interface.


## Ajustes sugeridos para cobrir horários descobertos

1. Na ficha do colaborador, abra **Funções habilitadas para cobertura** e marque outras funções que ele pode exercer. A função principal já está habilitada. As opções vêm dos cargos e habilitações cadastrados, sem campo livre na cobertura. O sistema não infere qualificação profissional por nome ou semelhança de cargos.
2. Ative a cobertura, cadastre os mínimos e gere a escala ou a proposta 5×2. Na grade correspondente, use **Buscar ajustes de cobertura**.
3. Acompanhe o carregamento, o número de alternativas avaliadas e os ajustes encontrados. O resumo abre primeiro em um modal; ao fechar, a mesma mensagem fica abaixo do botão e a prévia é liberada. O retorno também destaca buscas sem ajustes e falhas. Nenhuma alteração é aplicada ao fechar o modal. **Cancelar busca** encerra o processamento sem alterar a escala. A busca ocorre em um Web Worker local, sem enviar cadastros ou planilhas a serviços externos.
4. Confira a prévia por pessoa e data: trabalho/folga, função, entrada, saída, intervalo e horas antes/depois, redução de horas-pessoa descobertas, lacunas restantes e conferências da escala sugerida. **Aplicar ajustes sugeridos** atualiza grade, validações, cobertura, CSV e comparação. A origem da conversão é preservada quando os ajustes são feitos na proposta.
5. **Desfazer último ajuste** restaura o estado anterior à última aplicação, inclusive após recarregar. Alterações posteriores na escala ou configuração desabilitam o desfazer para preservar essas alterações. Não é um histórico completo de versões.

A busca tenta deslocar horários dentro das janelas operacionais cadastradas, incluindo o Turno B quando declarado, e das disponibilidades individuais; realocar o plantão para outra função explicitamente habilitada; ou trocar um dia de trabalho com uma folga da mesma semana, inclusive em uma troca coordenada entre duas pessoas. O intervalo pode acompanhar o horário sugerido ou ser redistribuído mantendo entrada/saída, duração da pausa e horas. As alterações aparecem na prévia. Nas propostas, a janela operacional original é preservada como teto, mesmo quando a geração inicial encurta a jornada para o limite da fase. Horários individuais da Domínio também são limites, não permissões para estender o expediente.

Cada alternativa aceita reduz as lacunas totais **sem criar ou agravar uma lacuna em outro horário ou função**. Conserva as horas computadas e a quantidade de dias trabalhados por pessoa/semana, exige ausência de erros objetivos nas validações dos colaboradores alterados e respeita jornadas, interjornada, repousos, admissão, feriados dispensados, folgas protegidas e restrições. Dias editados manualmente são preservados. Colaboradores com incompatibilidades objetivas precisam de revisão antes de receber ajustes. Pendências de fundamento ou conferência continuam visíveis e não representam aprovação automática.

O escopo permite realocar funções habilitadas por períodos do dia, sem atuação simultânea em duas funções, e completar saldo contratual por rateio dentro dos limites autorizados e do funcionamento da empresa. Não cria horas extras nem altera plantões 12×36 ou ciclos diferenciados. A busca única explora ajustes simples e sequências sem teto fixo de profundidade, com janela de **30 segundos**, até **12.000 avaliações** e limites de memória. Pode encerrar antes ou deixar ramificações sem exame; o diagnóstico apresenta propostas verificadas, horários e motivos de descarte. Após aplicar uma prévia segura, é possível buscar novamente. Não encontrar sugestão não prova inviabilidade global nem necessidade automática de contratação.

Prévia e aplicação conferem se os dados permanecem atuais. Alterar cadastro, restrições, habilitações, demanda, horários ou a grade exige nova busca; proposta desatualizada precisa ser gerada novamente. As mudanças efetivas e o registro da última aplicação ficam no armazenamento local, sujeitos ao espaço disponível, com aviso se o salvamento falhar. O CSV identifica a função alocada no dia e os ajustes de cobertura aplicados; o cargo cadastrado é preservado.

Motor: `assets/js/domain/ajustes-cobertura.js`; habilitações: `assets/js/domain/funcoes.js`; execução: `assets/js/workers/ajustes-cobertura.js`; painel e cadastro: `assets/js/ui/ajustes-cobertura.js` e `assets/js/ui/habilitacoes.js`. Testes: `tests/ajustes-cobertura.test.cjs` e `tests/browser-ajustes-cobertura.cjs`, integrados às suítes existentes.

## Diagnóstico da equipe e contratação

A escala gerada e a comparação 6×1 → 5×2 mostram lacunas agrupadas por **função, dias da semana, horário e quantidade**, por exemplo: “Às terças e quintas, das 14:00 às 18:00: falta 1 pessoa na função Atendente”. Cada grupo informa as datas efetivamente afetadas, inclusive em meses parciais; não presume recorrência nas demais semanas.

O diagnóstico distingue quadro habilitado insuficiente, disponibilidade incompatível (incluindo férias, afastamentos, admissão e janelas permitidas), disputa entre funções pela mesma equipe e possibilidade de redistribuição. Verifica também os limites de horas e dias-pessoa por semana e horas por dia. Habilitações adicionais compartilham a capacidade de cada pessoa: ela não é duplicada para atender funções simultâneas. A comparação utiliza esse mesmo diagnóstico e o CSV inclui os grupos, datas, causas e verificações.

**Como interpretar:** falta mesmo sob um teto otimista de capacidade comprova insuficiência nas condições cadastradas; reveja a operação, disponibilidade ou reforço de equipe. Ausência temporária pode exigir reforço temporário. Se o teto comporta a demanda, teste **Buscar ajustes**: isso não garante uma redistribuição viável. O pico de déficit simultâneo não é o número exato de contratações e os déficits de períodos diferentes não devem ser somados como pessoas.

Pausas e interjornada continuam verificadas na escala e nas sugestões; o teto potencial não resolve uma otimização global. Em turnos noturnos e ciclos especiais, a prova usa disponibilidade simultânea, sem presumir rateio semanal de horas ou dias. Dados inválidos ou limite de processamento suspendem a conclusão de capacidade e preservam as lacunas observadas. Alterações invalidam a comparação anterior. Módulos: `domain/diagnostico-equipe.js`, `domain/disponibilidade.js`, `domain/fluxo-capacidade.js` e `ui/diagnostico-equipe.js`. Testes específicos: `tests/diagnostico-equipe.test.cjs`; integração na suíte de navegador (aplicar/desfazer, comparação, CSV e resultado desatualizado).

Os cartões de colaboradores nas escalas atual e proposta exibem o nome completo com quebra de linha, horários de entrada/saída e intervalo visível. A grade usa colunas mais largas, cartões com altura uniforme calculada pelo maior conteúdo da grade, independentemente do status; em telas menores, há rolagem horizontal. Os cartões também permanecem visíveis na impressão.

Nas duas prévias, a grade mensal aparece primeiro. Erros objetivos ficam abertos antes dela; análises documentais, informações e detalhes por colaborador ficam em um painel recolhido depois. A comparação detalhada também fica abaixo das prévias. A grade tem rolagem vertical e horizontal, barra horizontal sincronizada no topo e botão **Ver resumo da semana**, mantendo a última coluna acessível em telas menores ou com zoom. Ajustar uma célula preserva a posição da grade; na impressão, a altura deixa de ser limitada para incluir todas as semanas. Regressão de interface: `tests/browser-previas.cjs`.

## Impressão e PDF

A impressão acompanha a **etapa aberta**: use a impressão do navegador em qualquer etapa, inclusive antes de gerar uma escala. Abra os painéis de detalhes que deseja incluir. Na etapa de conversão, também ficam disponíveis os parâmetros e resultados exibidos. As outras etapas e os botões de ação ficam fora do documento; a impressão não troca de etapa nem modifica o preenchimento.


## Revisão da edição manual

Ao clicar em um cartão e alterar trabalho/folga, a grade já é recalculada e o painel **Revisão da edição manual** recebe foco. Ele mostra repousos e horas da semana civil, com aviso quando faltam repousos ou o alvo semanal é ultrapassado. A edição com incompatibilidades permanece como rascunho para revisão.

A busca em segundo plano tenta trocar outro dia do próprio colaborador e, quando necessário para preservar a cobertura, ajustar colegas habilitados na mesma semana. O dia escolhido e as demais edições manuais são preservados. A prévia permite escolher a alternativa e conferir cada mudança antes de **Aplicar readequação**. **Cancelar busca** mantém apenas a edição feita; **Desfazer última edição** restaura o dia anterior, inclusive após recarregar, enquanto os dados não tiverem mudado.

As sugestões conferem restrições, horários declarados, repouso e jornada; não aumentam as horas/dias de colegas nem criam novas lacunas em relação à cobertura anterior à edição. Sem faixas válidas, a cobertura é explicitamente indicada como não avaliada. Folgas fixas e ciclos especiais podem impedir a troca: 12×36 e ciclos importados continuam exigindo revisão própria. A busca avalia até sete bases e, para cada uma, até 100 tentativas e oito ações de cobertura. Não encontrar uma alternativa não comprova inviabilidade ou necessidade de contratação.

Implementação em `domain/edicao-manual.js`, `ui/edicao-manual.js` e `workers/edicao-manual.js`. Regressões em `tests/edicao-manual.test.cjs` e `tests/browser-edicao-manual.cjs` (avisos, proposta sem mutação, troca com colega, aplicar, cancelar, desfazer após recarga e altura uniforme em desktop, celular e impressão).
