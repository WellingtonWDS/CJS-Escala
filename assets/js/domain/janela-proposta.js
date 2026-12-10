import { janelaPermitida } from "./restricoes.js";
import { normalizarJornada, minToTime } from "./datas-horas.js";
import { janelaPlanejada, planejamento5x2 } from "./janelas-planejamento.js";
import { referenciaDia, intervaloMinimo } from "./ec141.js";
import { duracaoAlmocoEmpresa, duracaoIntervaloDoDia, jornadaComIntervaloDoDia } from "./politica-intervalo.js";

/** Ajusta a janela antes de repartir horas; recortar só depois perde carga que
 * poderia ser alocada nos outros dias. Mantém a duração do intervalo declarado. */
export function janelaDaProposta(config, colaborador, dia, fonte) {
  // Pessoa a contratar com horário sugerido: o dia segue a janela sugerida, com a
  // pausa exigida pela duração (sem pausa até 4h, 15 min até 6h, 1h acima disso).
  const sugerida = colaborador?.aContratar && planejamento5x2(config) ? janelaPermitida(colaborador, dia) : null;
  if (sugerida) {
    const total = sugerida.fim - sugerida.inicio;
    // Pausa pelo trabalho previsto no dia (carga repartida entre os dias sugeridos, até 5),
    // não pelo tamanho da janela: um turno de 4h numa janela de 12h fica sem pausa.
    const dias = Math.min(5, colaborador.restricoes.horariosPermitidos.length);
    const previsto = Math.min(total, ((Number(colaborador.horasSemana) || 0) / Math.max(1, dias)) * 60 || total);
    const pausa = previsto > 360 && total > 375 ? 60 : previsto > 240 && total > 255 ? 15 : 0;
    const meio = Math.round((sugerida.inicio + (total - pausa) / 2) / 15) * 15;
    fonte = { entrada: minToTime(sugerida.inicio), saida: minToTime(sugerida.fim % 1440),
      intInicio: pausa ? minToTime(meio) : "", intFim: pausa ? minToTime(meio + pausa) : "" };
  }
  let j = normalizarJornada(fonte);
  if (!j) return fonte;
  // Duração do almoço definida pela empresa (aba Jornada): na proposta, a Jornada
  // prevalece também sobre o horário individual da Configuração (quadro importado),
  // nos dias acima de 6h de trabalho. O regime preservado segue o quadro.
  const jornadaVale = planejamento5x2(config) && !colaborador?.aContratar && !(config.perfilDominioId && config.usarHorasQuadro);
  // Intervalo diferente em algum dia: no horário da empresa já vem aplicado (conversão);
  // no horário individual, aplica aqui.
  if (jornadaVale && config.perfilDominioId) {
    const doDia = jornadaComIntervaloDoDia(fonte, duracaoIntervaloDoDia(config, dia.weekday), intervaloMinimo(config, dia.data));
    if (doDia !== fonte) { fonte = doDia; j = normalizarJornada(fonte); }
  }
  const almoco = jornadaVale ? duracaoAlmocoEmpresa(config, dia.data) : null;
  const porDiaAlvo = (Math.min(Number(colaborador?.horasSemana) || 0, referenciaDia(config, dia.data, colaborador).horas) / 5) * 60;
  if (almoco && j.intervalo > 0 && j.intervalo !== almoco && porDiaAlvo > 360 && Number(colaborador?.horasSemana) > 0) {
    fonte = { ...fonte, intFim: minToTime(j.intInicio + almoco) };
    j = normalizarJornada(fonte);
  }
  // Quem hoje trabalha sem intervalo declarado: acima de 4h por dia, a lei exige 15 min
  // de pausa (art. 71, § 1º, da CLT) e, acima de 6h, 1h (ou o mínimo do ACT/CCT). Sem a
  // pausa, o dia ficaria limitado a 4h e a carga seria reduzida. Se a carga diária passa
  // de 6h e o funcionamento comporta mais de 6h de trabalho com o intervalo legal, prevê-se
  // esse intervalo; senão, 15 min (dia de até 6h, ex.: turno de 18h à meia-noite).
  // "Manter o horário de hoje" não estende o dia: 1h só para contratos abaixo de 44h.
  const parcial = Number(colaborador?.horasSemana) < 44;
  // Contrato de 44h: só quando o dia atual já passa de 4h sem intervalo (ex.: 19h–00h);
  // um dia de 4h sem pausa (ex.: sábado 08h–12h) continua como está.
  if (!j.intervalo && planejamento5x2(config) && Number(colaborador?.horasSemana) > 0 && (parcial || j.saida - j.entrada > 240)) {
    const semanal = Math.min(Number(colaborador?.horasSemana) || 0, referenciaDia(config, dia.data, colaborador).horas);
    const porDia = (semanal / 5) * 60;
    const aberto = janelaPlanejada(config, colaborador, dia, fonte);
    if (porDia > 240.5 && aberto && aberto.fim - aberto.inicio > 255) {
      const minimo = intervaloMinimo(config, dia.data);
      // Com a duração do almoço definida pela empresa, usa-a se couber no funcionamento.
      const desejado = almoco && aberto.fim - aberto.inicio > 360 + almoco ? almoco : minimo;
      const longa = config.ajusteCargaDiaria === "manter"
        ? (parcial || almoco) && aberto.fim - aberto.inicio > 375
        : aberto.fim - aberto.inicio > 360 + minimo;
      const duracao = porDia > 360 && longa ? desejado : 15;
      const inicio = Math.round((j.entrada + Math.min(porDia, j.saida - j.entrada) / 2) / 5) * 5;
      fonte = { ...fonte, intInicio: minToTime(inicio), intFim: minToTime(inicio + duracao) };
      j = normalizarJornada(fonte);
    }
  }
  const janela = janelaPlanejada(config, colaborador, dia, fonte);
  if (!janela) return fonte;
  const entrada = janela.inicio, saida = janela.fim;
  if (saida - entrada <= j.intervalo) {
    const inicio = minToTime(entrada);
    return { entrada: inicio, saida: inicio, intInicio: "", intFim: "" };
  }
  const margem = Math.min(15, (saida - entrada - j.intervalo) / 2);
  const pausa = Math.max(entrada + margem, Math.min(janela.pausa, saida - j.intervalo - margem));
  return { entrada: minToTime(entrada), saida: minToTime(saida),
    intInicio: j.intervalo ? minToTime(pausa) : "",
    intFim: j.intervalo ? minToTime(pausa + j.intervalo) : "" };
}
