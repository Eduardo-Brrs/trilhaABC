import type { Perfil } from '../auth/perfil';

export interface Aviso {
  texto: string;
  /** Tela a que o aviso leva (RF23 do documento de requisitos). */
  caminho: string;
}

export interface Atalho {
  rotulo: string;
  caminho: string;
}

/** Quadro de um perfil na tela inicial (RF-11). */
export interface Quadro {
  perfil: Perfil;
  titulo: string;
  avisos: Aviso[];
  atalhos: Atalho[];
}

/** Criança com as quantidades usadas pelos quadros do cuidador e do responsável. */
export interface CriancaDoQuadro {
  nome: string;
  aRealizar: number;
  pendentes: number;
}
