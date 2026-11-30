import type { Formato, QuestaoGravada, Resposta } from '../atividades/tipos';

export interface AtividadePendente {
  atividadeId: number;
  titulo: string;
  formato: Formato;
  duracaoMinutos: number;
  conteudoTurma: string | null;
}

/** Atividade com as questões, como o servidor a usa (com a correta). */
export interface AtividadeParaRealizar {
  id: number;
  titulo: string;
  formato: Formato;
  enunciado: string;
  texto: string | null;
  linkVideo: string | null;
  orientacoes: string | null;
  duracaoMinutos: number;
  questoes: QuestaoGravada[];
}

/** O que a tela recebe: as alternativas sem a marcação de qual é a correta. */
export type AtividadeNaTela = Omit<AtividadeParaRealizar, 'questoes'> & {
  questoes: { id: number; pergunta: string; alternativas: { id: number; texto: string }[] }[];
};

export interface Feedback {
  atencao: number;
  engajamento: number;
  interesse: number;
  estadoAntesId: number;
  estadoDepoisId: number;
  observacoes?: string;
}

export interface DadosDoRegistro extends Feedback {
  escolaId: number;
  criancaId: number;
  atividadeId: number;
  responsavelId: number;
  iniciadaEm: Date;
  concluidaEm: Date;
  respostas: Resposta[];
}
