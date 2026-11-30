// Datas no horário de Brasília (RNF-06 do PRD).
const FUSO = 'America/Sao_Paulo';

/** Ano atual no horário de Brasília (RF-03.3). */
export function anoAtualEmBrasilia(agora: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: FUSO, year: 'numeric' }).format(agora),
  );
}

/** Data de hoje no horário de Brasília, no formato AAAA-MM-DD. */
export function hojeEmBrasilia(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(agora);
}

/** Idade completa em anos, na data informada (AAAA-MM-DD). */
export function idadeEm(nascimento: string, data: string): number {
  const [an, mn, dn] = nascimento.split('-').map(Number);
  const [ad, md, dd] = data.split('-').map(Number);
  let idade = ad - an;
  if (md < mn || (md === mn && dd < dn)) idade -= 1;
  return idade;
}
