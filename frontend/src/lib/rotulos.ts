import type { Perfil } from '@/auth/autenticacao';

// Textos exibidos para os valores que a API usa.
export const ROTULO_PERFIL: Record<Exclude<Perfil, 'RESPONSAVEL'>, string> = {
  GESTOR: 'Gestor',
  PROFESSOR: 'Professor',
  CUIDADOR: 'Cuidador/pedagogo',
};

export type Serie = 'PRE_ESCOLA_I' | 'PRE_ESCOLA_II' | 'ANO_1' | 'ANO_2' | 'ANO_3';

export const ROTULO_SERIE: Record<Serie, string> = {
  PRE_ESCOLA_I: 'Pré-escola I',
  PRE_ESCOLA_II: 'Pré-escola II',
  ANO_1: '1º ano',
  ANO_2: '2º ano',
  ANO_3: '3º ano',
};

/** Ano atual no horário de Brasília (RNF-06 do PRD). */
export function anoAtual(): number {
  return Number(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
      new Date(),
    ),
  );
}
