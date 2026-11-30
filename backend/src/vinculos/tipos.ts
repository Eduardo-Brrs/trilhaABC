export interface VinculoDaCrianca {
  id: number;
  atividadeId: number;
  atividade: string;
  conteudoTurma: string | null;
  situacao: 'CONCLUIDA' | 'NAO_REALIZADA';
}

export interface AtividadeDoCatalogo {
  id: number;
  titulo: string;
  conteudoId: number;
  conteudo: string;
  formato: string;
  duracaoMinutos: number;
  exclusiva: boolean;
}

export interface ConteudoDisponivel {
  id: number;
  conteudoId: number;
  conteudo: string;
  dataInicio: string;
  dataTermino: string;
}

export interface FiltrosDoCatalogo {
  conteudoId?: number;
  formato?: string;
}
