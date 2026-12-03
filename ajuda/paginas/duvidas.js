// Conteúdo do módulo "Dúvidas frequentes" da Central de Soluções.
// Prints gerados por scripts/capturas-ajuda.mjs (dados fictícios).
const IMG = "/ajuda/img/duvidas/";
const fig = (arquivo, legenda, alt = legenda) =>
  `<figure class="ajuda-figura"><a href="${IMG}${arquivo}.jpg" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${IMG}${arquivo}.jpg" alt="${alt}" loading="lazy" decoding="async"></a><figcaption>${legenda}</figcaption></figure>`;
const legenda = (itens) =>
  `<ol class="ajuda-legenda">${itens.map((t) => `<li>${t}</li>`).join("")}</ol>`;
const dica = (t) => `<aside class="ajuda-aviso ajuda-dica"><strong>Dica</strong><p>${t}</p></aside>`;
const atencao = (t) => `<aside class="ajuda-aviso ajuda-atencao"><strong>Atenção</strong><p>${t}</p></aside>`;
const ver = (href, t) => `<a href="#/${href}">${t}</a>`;

export const PAGINAS = {
  "busca-manual": `
<p><strong>Situação:</strong> você encontrou à mão uma escala que cobre melhor a operação, mas a <em>busca de ajustes de cobertura</em> não chegou a ela, ou disse que não há melhoria.</p>

<h2>Por que acontece</h2>
<ul>
  <li><strong>A busca não testa todas as combinações.</strong> Ela explora sequências de ajustes (folgas, entrada e saída, intervalos, funções), mas tem limites de tempo (cerca de 30 segundos) e de avaliações. O resultado <em>“Nenhuma melhoria encontrada…”</em> não comprova que a escala seja inviável.</li>
  <li><strong>A busca só sugere o que passa em todas as regras cadastradas.</strong> Se a sua solução manual usa um dia que não está entre os dias permitidos, ultrapassa o funcionamento, encurta um descanso ou um intervalo, ou contraria uma restrição individual, a busca não chega a ela.</li>
  <li><strong>Configurações protegidas não são alteradas:</strong> folgas fixas de sábado e domingo, edições manuais, indisponibilidades e regimes mantidos fora do 6×1.</li>
  <li><strong>A meta contratual é preservada:</strong> a busca não reduz a carga de ninguém nem cria abonos para fechar a conta.</li>
</ul>

<h2>Como descobrir o motivo</h2>
<p>No resultado da busca, abra <strong>Entenda a busca: tentativas e impedimentos</strong>. Ele mostra por que a busca terminou, quantas alternativas foram avaliadas por estratégia, os motivos de descarte com exemplos reais (nome, data, horários antes e depois e a regra que impediu) e o que bloqueia cada lacuna restante.</p>
${fig("entenda-a-busca", "Resultado da busca com a explicação dos horários que não podem ser cobertos.")}
${legenda(["<strong>Entenda a busca:</strong> tentativas, impedimentos e limites desta análise."])}

<h2>Como orientar o sistema</h2>
<ol class="ajuda-passos">
  <li><strong>Aplique a sua solução à mão</strong> na grade (troca de status, horário ou dois dias). Se ela for válida, os pontos de atenção não apontam erro; se não for, eles dizem qual regra foi violada.</li>
  <li><strong>Afrouxe a regra que bloqueia</strong>, se ela não for real: inclua o dia nos dias permitidos, amplie as janelas de almoço, ajuste o funcionamento ou as atividades fora do horário, ou habilite funções.</li>
  <li><strong>Mude as opções da proposta</strong> e gere de novo: por exemplo, <em>Distribuir para buscar cobertura</em> em vez de sábado e domingo fixos, ou a prioridade <em>Cobrir o funcionamento</em>.</li>
  <li>Rode a busca de novo: ela parte da escala atual, inclusive das suas edições.</li>
</ol>
${fig("domingo-fora", "Os dias permitidos para folga são uma das regras que limitam a busca.")}
${legenda(["Dia desmarcado nos dias permitidos.", "Explicação da regra.", "Regras do domingo de repouso."])}
${dica(`Veja também ${ver("resultado/busca-ajustes", "Buscar ajustes de cobertura")} e ${ver("resultado/editar-grade", "Editar dias na grade")}.`)}`,

  "equipe-insuficiente": `
<p><strong>Situação:</strong> a proposta diz <em>“O quadro atual é insuficiente para manter esta operação nas condições cadastradas.”</em></p>
${fig("equipe-insuficiente", "Proposta com quadro insuficiente e contratação sugerida.")}
${legenda([
  "Conclusão.",
  "Horas-pessoa descobertas (e na escala atual, em <em>Antes</em>), incompatibilidades e alertas.",
  "Próximo passo recomendado.",
  "<strong>Incluir na proposta</strong> a contratação sugerida.",
])}

<h2>Antes de contratar, confira</h2>
<ol class="ajuda-passos">
  <li><strong>As faixas de cobertura:</strong> os mínimos são o necessário para operar, não o ideal? Faixas sobrepostas usam o maior mínimo, sem somar (veja ${ver("cobertura/minimos", "Mínimo por função, horário e dia")}).</li>
  <li><strong>As regras que limitam a proposta:</strong> dias permitidos para folga, janelas de almoço, funcionamento, restrições individuais e funções habilitadas.</li>
  <li><strong>As opções da proposta:</strong> distribuição das folgas, completar a carga diária e prioridade <em>Cobrir o funcionamento</em> (veja ${ver("proposta/prioridade", "Prioridade: carga × cobertura")}).</li>
  <li><strong>A busca de ajustes de cobertura:</strong> lacunas que ela fecha não exigem contratação.</li>
  <li><strong>ACT/CCT:</strong> uma compensação diária ou intervalo reduzido previstos na convenção ampliam as possibilidades (veja ${ver("instrumentos/compensacao-diaria", "ACT/CCT: compensação diária")}).</li>
</ol>

<h2>Entender onde falta</h2>
<p>Na aba <strong>Análise da equipe</strong>, a seção <strong>Diagnóstico da equipe e contratação</strong> mostra, por função e semana, a demanda e o teto de horas-pessoa da equipe, e onde a cobertura precisa de atenção.</p>
${fig("diagnostico-equipe", "Diagnóstico da equipe: falta capacidade dentro das condições cadastradas.")}

<h2>Simular a contratação</h2>
<ul>
  <li><strong>Contratação sugerida:</strong> o sistema calcula, por função, quantas pessoas, com que carga e em quais horários. Use <em>Incluir na proposta</em> ou <em>Incluir sugestão</em> por função.</li>
  <li><strong>Escolha manual:</strong> função, carga semanal e quantidade.</li>
  <li>As pessoas “A contratar” entram na grade e na cobertura, mas não na escala atual nem nos termos aditivos. Use <em>Remover contratações</em> para voltar.</li>
</ul>
${atencao(`O pico de pessoas faltantes não é o total exato de contratações. Depois de incluir, confira os indicadores e os pontos de atenção. Veja ${ver("resultado/contratacao", "Simular contratação")}.`)}`,

  "domingo-fora": `
<p><strong>Situação:</strong> o domingo não está entre os <em>dias permitidos para rotação</em>, mas a escala deu folga no domingo a alguém.</p>

<h2>Por que acontece</h2>
<p>É a <strong>única exceção</strong> à regra dos dias permitidos: o <strong>domingo de repouso previsto em lei</strong>. Quando a empresa funciona aos domingos, cada pessoa precisa folgar no domingo de tempos em tempos, e o sistema garante isso mesmo que o domingo esteja desmarcado.</p>
${fig("domingo-fora", "Domingo desmarcado nos dias permitidos, com a explicação da exceção.")}
${legenda([
  "<strong>Domingo</strong> fora dos dias permitidos.",
  "A explicação do modelo cita a exceção do domingo legal.",
  "As regras de repouso aos domingos.",
])}
<table class="ajuda-tabela">
  <thead><tr><th>Quem</th><th>Domingo de repouso ao menos a cada</th></tr></thead>
  <tbody>
    <tr><td>Comércio em geral</td><td>3 semanas (obrigatório)</td></tr>
    <tr><td>Empregadas</td><td>2 semanas</td></tr>
    <tr><td>Demais</td><td>4 semanas, preferencialmente</td></tr>
    <tr><td>ACT/CCT com domingo igual para homens e mulheres</td><td>o intervalo da convenção (o limite do comércio continua valendo)</td></tr>
  </tbody>
</table>

${fig("equipe-insuficiente", "Faltas aos domingos também aparecem nas horas-pessoa descobertas da proposta.")}
${legenda(["Conclusão.", "Indicadores.", "Próximo passo.", "Contratação sugerida."])}

<h2>O que conferir</h2>
<ul>
  <li><strong>A atividade:</strong> se a empresa não é do comércio, desmarque <em>Atividade do comércio em geral</em> na etapa Folgas; a regra passa a ser a preferencial de 4 semanas.</li>
  <li><strong>O sexo de cada pessoa:</strong> para empregadas, a regra é a cada 2 semanas (veja ${ver("colaboradores/carga-sexo-admissao", "Carga contratual, sexo e admissão")}).</li>
  <li><strong>A convenção coletiva:</strong> se ela prevê outra regra de domingo, cadastre a cláusula (veja ${ver("instrumentos/domingo-igual", "ACT/CCT: domingo igual para homens e mulheres")}).</li>
  <li><strong>O padrão fixo:</strong> nele não há rodízio; um domingo trabalhado se repete em todas as semanas e é apontado na validação.</li>
</ul>
${dica(`Os domingos de repouso são repartidos dentro de cada função, para que a presença aos domingos fique equilibrada. Veja ${ver("folgas/equilibrio-domingos", "Equilíbrio dos domingos por função")}.`)}`,

  "dados-perdidos": `
<p><strong>Situação:</strong> você abriu o Reescala e não encontrou o preenchimento ou as alterações que tinha feito.</p>

<h2>1. Confira a empresa e o preenchimento abertos</h2>
<p>O nome da empresa aberta fica no cabeçalho, em <em>Empresa aberta</em>. Abra o painel <strong>Salvar preenchimento</strong> para ver a empresa, o nome do preenchimento e a situação:</p>
${fig("dados-painel", "Painel de salvamento: empresa, situação e Salvar preenchimento.")}
${legenda([
  "Empresa aberta.",
  "Situação: <em>“Alterações neste navegador. Use Salvar preenchimento para compartilhá-las com a equipe.”</em>",
  "<strong>Salvar preenchimento.</strong>",
])}
<p>Se estiver na empresa ou no preenchimento errado, use <em>Trocar empresa ou abrir preenchimento</em>, ou volte ao menu <strong>Empresas</strong> e abra o preenchimento certo (veja ${ver("empresas/preenchimentos", "Preenchimentos e versões")}).</p>

<h2>2. Lembre onde as alterações ficaram</h2>
<ul>
  <li>O que você digita fica <strong>neste navegador</strong> automaticamente. Outros computadores, e outras pessoas, só veem o que foi salvo com <strong>Salvar preenchimento</strong>.</li>
  <li>Trocou de computador ou de navegador? Volte ao anterior e salve.</li>
  <li>Usou uma janela anônima? A cópia do navegador se perde ao fechá-la.</li>
</ul>

<h2>3. Recupere a cópia local</h2>
<p>Na janela <strong>Empresa atual e Preenchimentos</strong>, abra <strong>Recuperação e importação de dados</strong>:</p>
${fig("dados-recuperacao", "Recuperação e importação de dados.")}
${legenda([
  "Empresa.",
  "Preenchimento (deve ser o que já está aberto).",
  "<strong>Recuperar preenchimento local anterior:</strong> traz a cópia anterior deste navegador para conferir. Nada é enviado ao servidor automaticamente.",
  "<strong>Importar dados antigos deste navegador:</strong> leva para a empresa aberta um preenchimento de uma versão antiga do sistema.",
])}

<h2>4. Outras situações</h2>
<dl class="ajuda-glossario">
  <dt>“Outra pessoa alterou este preenchimento.”</dt>
  <dd>Alguém salvou depois que você abriu. Seus dados continuam neste navegador: use <em>Salvar uma cópia</em> e compare.</dd>
  <dt>“O preenchimento foi excluído ou não está mais disponível.”</dt>
  <dd>Use <em>Salvar uma cópia</em> para preservar os dados locais em outro registro.</dd>
  <dt>A empresa sumiu da lista.</dt>
  <dd>Pode ter sido arquivada (aparece com o selo <em>Arquivada</em>) ou o seu acesso a ela foi retirado. Fale com o gerente do escritório.</dd>
  <dt>“A sessão expirou. Entre novamente.”</dt>
  <dd>Entre de novo: você volta para a mesma página, e a cópia do navegador continua lá. Depois, salve.</dd>
  <dt>O resultado sumiu, mas os dados estão lá.</dt>
  <dd>A escala gerada é descartada quando algum dado muda, ou quando as regras do sistema foram atualizadas. Gere a proposta de novo.</dd>
</dl>
${atencao("Salve com frequência, sempre depois de gerar a proposta. Só o que está no servidor fica disponível para a equipe e em outros computadores.")}`,
};
