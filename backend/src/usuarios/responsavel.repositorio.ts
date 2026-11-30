import type { Pagina } from '../compartilhado/pagina';
import type {
  ItemPendente,
  MotivoDesativacaoResponsavel,
  Parentesco,
  StatusUsuario,
} from './tipos';

export interface FiltrosDeResponsaveis {
  nome?: string;
  /** Só os dígitos. */
  cpf?: string;
  email?: string;
  /** Sem status: todos. */
  status?: StatusUsuario;
}

export interface LinhaDeResponsavel {
  id: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  criancas: string[];
  status: StatusUsuario;
  deveTrocarSenha: boolean;
}

export interface ResponsavelCompleto {
  id: number;
  usuarioId: number;
  escolaId: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  telefone: string;
  status: StatusUsuario;
  motivoDesativacao: MotivoDesativacaoResponsavel | null;
}

export interface DadosDoResponsavel {
  escolaId: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  telefone: string;
}

export interface AlteracaoDoResponsavel extends DadosDoResponsavel {
  id: number;
  usuarioId: number;
  status: StatusUsuario;
  motivoDesativacao: MotivoDesativacaoResponsavel | null;
  novaSenhaHash?: string;
}

// Contrato do repositório de responsáveis (ADR 0010).
export abstract class ResponsavelRepositorio {
  abstract listar(
    escolaId: number,
    filtros: FiltrosDeResponsaveis,
    pagina: number,
  ): Promise<Pagina<LinhaDeResponsavel>>;
  abstract buscarPorId(escolaId: number, id: number): Promise<ResponsavelCompleto | null>;
  abstract cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean>;
  abstract criancasSoComEsteResponsavel(responsavelId: number): Promise<ItemPendente[]>;
  abstract listarOpcoes(escolaId: number): Promise<ItemPendente[]>;
  abstract cadastrar(dados: DadosDoResponsavel & { senhaHash: string }): Promise<number>;
  /** Grava a alteração e a desativação das crianças numa transação. */
  abstract alterar(dados: AlteracaoDoResponsavel, criancasADesativar: number[]): Promise<void>;
}
