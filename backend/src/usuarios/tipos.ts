import type { Perfil } from '../auth/perfil';

/** Perfis de profissional (tabela profissional_perfil). */
export type PerfilProfissional = Exclude<Perfil, 'RESPONSAVEL'>;
export type StatusUsuario = 'ATIVO' | 'DESATIVADO';
export type Acesso = 'ATIVO' | 'PRIMEIRO_ACESSO_PENDENTE' | 'DESATIVADO';

/** Turma ou criança que precisa de substituto (RF-02.7 e RF-02.8). */
export interface ItemPendente {
  id: number;
  nome: string;
}

export interface SubstituicaoDeTurma {
  turmaId: number;
  professorId: number;
}

export interface SubstituicaoDeCrianca {
  criancaId: number;
  cuidadorId: number;
}

export interface Substituicoes {
  turmas: SubstituicaoDeTurma[];
  criancas: SubstituicaoDeCrianca[];
}

export const SEM_SUBSTITUICOES: Substituicoes = { turmas: [], criancas: [] };

export type Parentesco = 'PAI' | 'MAE' | 'TUTOR';
export const PARENTESCOS: Parentesco[] = ['PAI', 'MAE', 'TUTOR'];

export type MotivoDesativacaoResponsavel =
  'SOLICITACAO_DO_RESPONSAVEL' | 'ALTERACAO_DE_GUARDA' | 'SAIDA_DA_ESCOLA' | 'OUTRO';
export const MOTIVOS_RESPONSAVEL: MotivoDesativacaoResponsavel[] = [
  'SOLICITACAO_DO_RESPONSAVEL',
  'ALTERACAO_DE_GUARDA',
  'SAIDA_DA_ESCOLA',
  'OUTRO',
];
