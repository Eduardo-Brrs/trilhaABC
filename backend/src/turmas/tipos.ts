export type Serie = 'PRE_ESCOLA_I' | 'PRE_ESCOLA_II' | 'ANO_1' | 'ANO_2' | 'ANO_3';
export type StatusTurma = 'ATIVA' | 'DESATIVADA';
export const SERIES: Serie[] = ['PRE_ESCOLA_I', 'PRE_ESCOLA_II', 'ANO_1', 'ANO_2', 'ANO_3'];

export interface DadosDaTurma {
  nome: string;
  serie: Serie;
  anoLetivo: number;
  professorId: number;
}

export interface TurmaDaLista {
  id: number;
  nome: string;
  serie: Serie;
  anoLetivo: number;
  professor: string;
  criancas: number;
  status: StatusTurma;
}
