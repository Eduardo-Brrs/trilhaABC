export interface AtividadeAcompanhada {
  atividadeId: number;
  titulo: string;
  conteudo: string;
  situacao: 'CONCLUIDA' | 'NAO_CONCLUIDA';
  concluidaEm: string | null;
  /** Tempo de realização, em segundos. */
  tempo: number | null;
  acertos: number | null;
  totalQuestoes: number | null;
  atencao: number | null;
  engajamento: number | null;
  interesse: number | null;
  estadoAntes: string | null;
  estadoDepois: string | null;
  observacoes: string | null;
  registradoPor: string | null;
}

export interface FiltrosDoAcompanhamento {
  /** AAAA-MM-DD, na data de conclusão (horário de Brasília). */
  inicio?: string;
  fim?: string;
  conteudoId?: number;
}

export interface Opcao {
  id: number;
  nome: string;
}
