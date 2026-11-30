import type { Pagina } from '../compartilhado/pagina';
import type { Turma } from './turma.entity';
import type { DadosDaTurma, Serie, StatusTurma, TurmaDaLista } from './tipos';

export interface FiltrosDeTurmas {
  nome?: string;
  professor?: string;
  serie?: Serie;
  anoLetivo?: number;
  /** Sem status: todas. */
  status?: StatusTurma;
}

// Contrato do repositório de turmas (ADR 0010).
export abstract class TurmaRepositorio {
  abstract listar(
    escolaId: number,
    filtros: FiltrosDeTurmas,
    pagina: number,
  ): Promise<Pagina<TurmaDaLista>>;
  abstract buscarPorId(escolaId: number, id: number): Promise<Turma | null>;
  abstract nomeEmUso(
    escolaId: number,
    nome: string,
    anoLetivo: number,
    excetoId?: number,
  ): Promise<boolean>;
  abstract contarCriancasAtivas(turmaId: number): Promise<number>;
  /** Turmas ativas do ano, para o cadastro de criança (Spec 0007). */
  abstract listarOpcoes(
    escolaId: number,
    anoLetivo: number,
  ): Promise<{ id: number; nome: string; serie: Serie }[]>;
  abstract cadastrar(escolaId: number, dados: DadosDaTurma): Promise<number>;
  abstract alterar(id: number, dados: DadosDaTurma & { status: StatusTurma }): Promise<void>;
}
