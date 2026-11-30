// Datas no horário de Brasília (RNF-06 do PRD).
const FUSO = 'America/Sao_Paulo';

/** Ano atual no horário de Brasília (RF-03.3). */
export function anoAtualEmBrasilia(agora: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: FUSO, year: 'numeric' }).format(agora),
  );
}
