export function createDefaultState(now = new Date()) {
  return {
    mes: now.getMonth(),
    ano: now.getFullYear(),
    diaInicio: 1,
    modeloEscala: "dinamica",
    dataReferenciaFixa: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
    analiseEnquadramentoAtiva: false,
    colaboradores: [
      {
        id: 1,
        nome: "Colaborador 1",
        sexo: "feminino",
        cargo: "Analista DP",
        horasSemana: 44,
      },
      {
        id: 2,
        nome: "Colaborador 2",
        sexo: "masculino",
        cargo: "Auxiliar de DP",
        horasSemana: 44,
      },
    ],
    proximoId: 3,
    coberturaAtiva: false,
    demandasCobertura: [],
    proximaDemandaId: 1,
    tipoEscala: "6x1",
    regimeJornada: "atual44",
    modoRegime: "automatico",
    politicaFeriados: "adicional",
    instrumentoColetivo: {
      identificacao: "",
      inicio: "",
      fim: "",
      compativelEC141: false,
      compensacaoDiaria: false,
      limiteDiario: 10,
      repousoMensal: false,
      regime12x36: false,
      intervaloComputado: false,
      creditoNoturnoUmaHora: false,
      compensacaoHoras: false,
      apuracaoInicio: "",
      apuracaoFim: "",
      limiteSemanalCompensado: 44,
      turnosIninterruptos: false,
      // Repouso no domingo igual para homens e mulheres, a cada N semanas.
      domingoIgual: false,
      domingoSemanas: 4,
      // Intervalo intrajornada reduzido (art. 611-A, III, da CLT), em minutos.
      intervaloReduzido: false,
      intervaloReduzidoMin: 30,
    },
    instrumentoCompensacao: "nenhuma",
    // Acordo individual de compensação (hipótese em debate para a EC 141): permite
    // compensar horas entre os dias da semana até o limite diário informado.
    acordoIndividual: { compensacao: false, limiteDiario: 10 },
    feriados: [],
    feriadosLocais: [],
    feriadosConfigurados: [],
    feriadosExcluidos: [],
    jornada: {
      entrada: "08:00",
      intInicio: "12:00",
      intFim: "13:00",
      saida: "18:00",
    },
    jornadaPorDia: {},
    horarioPorDia: false,
    turnosRevezamento: false,
    entradaTurnoB: "14:00",
    // Atividades fora do funcionamento (minutos antes da abertura / depois do fechamento).
    margemAntesAbertura: 0,
    margemDepoisFechamento: 0,
    // Atividades fora do horário por colaborador (c.margemAntes / c.margemDepois, em
    // minutos). null: preenchimento antigo, que usa a margem geral acima.
    atividadesForaHorario: null,
    // Janelas em que o almoço pode começar (aba Jornada). Vazio: regra automática.
    janelasAlmoco: [],
    // Duração do almoço que a empresa dá (minutos, aba Jornada). null: usa o intervalo
    // do horário (ou o mínimo legal quando o horário não tem intervalo).
    duracaoAlmoco: null,
    // Duração do intervalo por dia da semana (0–6 → minutos; 0 = sem intervalo).
    duracaoAlmocoPorDia: {},
    // Pausas além do almoço (café), no horário do relógio: [{ inicio: "09:30", duracao: 15 }].
    pausasExtras: [],
    pausasContagem: "dentro",
    // Empresa aberta 24 horas: o funcionamento vai de 0h a 24h (turnos podem passar da
    // meia-noite) e os horários da Jornada passam a ser o turno padrão de quem não tem
    // horário individual.
    funcionamento24h: false,
    ancora12x36: "2026-01-01",
    diasTrabalho: [1, 2, 3, 4, 5, 6],
    folgaTipo: "rotativa",
    folgasFimSemana: false,
    folgaDiasPermitidos: [0, 2, 3, 4, 5, 6],
    folgaCobertura: "cobertura",
    escalaGerada: null,
    conversao: null,
    destinoConversao: null,
    empresaDominio: null,
    relatorioDominio: null,
    atividadeComercio: false,
    domingosPermitidos: false,
    feriadosPermitidos: false,
  };
}
export function replaceState(state, next) {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, next);
}

// Migra somente os registros de demonstração originais intactos.
export function atualizarNomesExemplo(state) {
  const exemplos = [
    {
      id: 1,
      nome: "Carla Martin",
      cargo: "Analista DP",
      sexo: "feminino",
      horasSemana: 44,
    },
    {
      id: 2,
      nome: "Mateus Silva",
      cargo: "Auxiliar de DP",
      sexo: "masculino",
      horasSemana: 44,
    },
  ];
  const pessoas = [
    ...(state.colaboradores ?? []),
    ...(state.escalaGerada?.resultado ?? []).map((r) => r.colaborador),
    ...(state.escalaGerada?.validacoes ?? []).map((v) => v.colaborador),
  ];
  for (const pessoa of pessoas) {
    if (
      pessoa &&
      exemplos.some((exemplo) =>
        Object.entries(exemplo).every(([k, v]) => pessoa[k] === v),
      )
    )
      pessoa.nome = `Colaborador ${pessoa.id}`;
  }
}
