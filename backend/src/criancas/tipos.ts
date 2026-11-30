import type { Serie } from '../turmas/tipos';
import type { NivelAlfabetizacao } from './crianca.entity';

export type { NivelAlfabetizacao };
export const NIVEIS: NivelAlfabetizacao[] = [
  'PRE_SILABICO',
  'SILABICO',
  'SILABICO_ALFABETICO',
  'ALFABETICO',
];

export type StatusCrianca = 'ATIVO' | 'DESATIVADO';
export type MotivoDesativacaoCrianca =
  'SAIDA_DA_ESCOLA' | 'TRANSFERENCIA' | 'SEM_RESPONSAVEL_ATIVO' | 'OUTRO';
export const MOTIVOS_CRIANCA: MotivoDesativacaoCrianca[] = [
  'SAIDA_DA_ESCOLA',
  'TRANSFERENCIA',
  'SEM_RESPONSAVEL_ATIVO',
  'OUTRO',
];

export interface CriancaDaLista {
  id: number;
  nome: string;
  turma: string;
  serie: Serie;
  nivelAlfabetizacao: NivelAlfabetizacao;
  status: StatusCrianca;
}

export interface CriancaDetalhada extends CriancaDaLista {
  dataNascimento: string;
  turmaId: number;
  motivoDesativacao: MotivoDesativacaoCrianca | null;
  responsaveis: { id: number; nome: string }[];
  cuidadores: { id: number; nome: string }[];
}
