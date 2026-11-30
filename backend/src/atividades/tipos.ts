export type Formato = 'TEXTO' | 'QUESTOES' | 'DINAMICA' | 'VIDEO';
export const FORMATOS: Formato[] = ['TEXTO', 'QUESTOES', 'DINAMICA', 'VIDEO'];
export type Visibilidade = 'GERAL' | 'EXCLUSIVA';
export type StatusAtividade = 'ATIVA' | 'DESATIVADA';

export interface DadosDaAlternativa {
  /** Só na alteração, para as alternativas que já existem. */
  id?: number;
  texto: string;
  correta: boolean;
}

export interface DadosDaQuestao {
  id?: number;
  pergunta: string;
  alternativas: DadosDaAlternativa[];
}

/** Dados de uma atividade, como chegam da tela. */
export interface DadosDaAtividade {
  titulo: string;
  conteudoId: number;
  formato: Formato;
  enunciado: string;
  texto: string | null;
  linkVideo: string | null;
  questoes: DadosDaQuestao[];
  duracaoMinutos: number;
  orientacoes: string | null;
  visibilidade: Visibilidade;
  criancaId: number | null;
}

export interface QuestaoGravada {
  id: number;
  ordem: number;
  pergunta: string;
  alternativas: { id: number; ordem: number; texto: string; correta: boolean }[];
}

export interface AtividadeCompleta extends Omit<DadosDaAtividade, 'questoes'> {
  id: number;
  escolaId: number;
  status: StatusAtividade;
  criadoPor: number;
  questoes: QuestaoGravada[];
}

export interface AtividadeDaLista {
  id: number;
  titulo: string;
  conteudo: string;
  formato: Formato;
  duracaoMinutos: number;
  visibilidade: Visibilidade;
  crianca: string | null;
  autor: string;
  criadoPor: number;
  status: StatusAtividade;
}

export interface Opcao {
  id: number;
  nome: string;
}

/** Resposta marcada pelo responsável numa questão (RF-09.3). */
export interface Resposta {
  questaoId: number;
  alternativaId: number;
}

export interface Acertos {
  acertos: number;
  total: number;
}
