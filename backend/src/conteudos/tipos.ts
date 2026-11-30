export type Situacao = 'PREVISTO' | 'EM_ANDAMENTO' | 'ENCERRADO';
export const SITUACOES: Situacao[] = ['PREVISTO', 'EM_ANDAMENTO', 'ENCERRADO'];

export interface Opcao {
  id: number;
  nome: string;
}

export interface DadosDoConteudoTurma {
  turmaId: number;
  conteudoId: number;
  descricao: string | null;
  /** AAAA-MM-DD */
  dataInicio: string;
  dataTermino: string;
}

export interface ConteudoTurmaDaLista extends DadosDoConteudoTurma {
  id: number;
  turma: string;
  conteudo: string;
  situacao: Situacao;
}
