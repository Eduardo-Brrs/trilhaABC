import type { Pagina } from '../compartilhado/pagina';
import type { ItemPendente, PerfilProfissional, StatusUsuario, Substituicoes } from './tipos';

export interface FiltrosDeProfissionais {
  nome?: string;
  /** Só os dígitos. */
  cpf?: string;
  perfil?: PerfilProfissional;
  /** Sem status: todos. */
  status?: StatusUsuario;
}

export interface LinhaDeProfissional {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  perfis: PerfilProfissional[];
  status: StatusUsuario;
  deveTrocarSenha: boolean;
}

export interface ProfissionalCompleto extends LinhaDeProfissional {
  usuarioId: number;
  escolaId: number;
  telefone: string;
}

export interface DadosDoProfissional {
  escolaId: number;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
}

export interface AlteracaoDoProfissional extends DadosDoProfissional {
  id: number;
  usuarioId: number;
  status: StatusUsuario;
  /** Hash da nova senha provisória, quando houver. */
  novaSenhaHash?: string;
}

// Contrato do repositório de profissionais (ADR 0010).
export abstract class ProfissionalRepositorio {
  abstract listar(
    escolaId: number,
    filtros: FiltrosDeProfissionais,
    pagina: number,
  ): Promise<Pagina<LinhaDeProfissional>>;
  abstract buscarPorId(escolaId: number, id: number): Promise<ProfissionalCompleto | null>;
  abstract cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean>;
  abstract listarOpcoes(escolaId: number, perfil: PerfilProfissional): Promise<ItemPendente[]>;
  abstract contarGestoresAtivos(escolaId: number, excetoId: number): Promise<number>;
  abstract turmasAtivasDoProfessor(profissionalId: number): Promise<ItemPendente[]>;
  abstract criancasSoComEsteCuidador(profissionalId: number): Promise<ItemPendente[]>;
  /** Grava usuário, profissional e perfis numa transação. Devolve o id. */
  abstract cadastrar(dados: DadosDoProfissional & { senhaHash: string }): Promise<number>;
  /** Grava a alteração e as substituições numa única transação. */
  abstract alterar(dados: AlteracaoDoProfissional, substituicoes: Substituicoes): Promise<void>;
}
