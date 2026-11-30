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

export type Parentesco = 'PAI' | 'MAE' | 'TUTOR';
export const ROTULO_PARENTESCO: Record<Parentesco, string> = {
  PAI: 'Pai',
  MAE: 'Mãe',
  TUTOR: 'Tutor',
};

export type MotivoResponsavel =
  'SOLICITACAO_DO_RESPONSAVEL' | 'ALTERACAO_DE_GUARDA' | 'SAIDA_DA_ESCOLA' | 'OUTRO';
export const ROTULO_MOTIVO_RESPONSAVEL: Record<MotivoResponsavel, string> = {
  SOLICITACAO_DO_RESPONSAVEL: 'Solicitação do responsável',
  ALTERACAO_DE_GUARDA: 'Alteração de guarda',
  SAIDA_DA_ESCOLA: 'Saída da escola',
  OUTRO: 'Outro',
};

export type Nivel = 'PRE_SILABICO' | 'SILABICO' | 'SILABICO_ALFABETICO' | 'ALFABETICO';
export const ROTULO_NIVEL: Record<Nivel, string> = {
  PRE_SILABICO: 'Pré-silábico',
  SILABICO: 'Silábico',
  SILABICO_ALFABETICO: 'Silábico-alfabético',
  ALFABETICO: 'Alfabético',
};

export type MotivoCrianca = 'SAIDA_DA_ESCOLA' | 'TRANSFERENCIA' | 'SEM_RESPONSAVEL_ATIVO' | 'OUTRO';
export const ROTULO_MOTIVO_CRIANCA: Record<MotivoCrianca, string> = {
  SAIDA_DA_ESCOLA: 'Saída da escola',
  TRANSFERENCIA: 'Transferência',
  SEM_RESPONSAVEL_ATIVO: 'Sem responsável ativo',
  OUTRO: 'Outro',
};

export type Formato = 'TEXTO' | 'QUESTOES' | 'DINAMICA' | 'VIDEO';
export const ROTULO_FORMATO: Record<Formato, string> = {
  TEXTO: 'Texto',
  QUESTOES: 'Questões',
  DINAMICA: 'Dinâmica',
  VIDEO: 'Vídeo',
};

export type Situacao = 'PREVISTO' | 'EM_ANDAMENTO' | 'ENCERRADO';
export const ROTULO_SITUACAO: Record<Situacao, string> = {
  PREVISTO: 'Previsto',
  EM_ANDAMENTO: 'Em andamento',
  ENCERRADO: 'Encerrado',
};
