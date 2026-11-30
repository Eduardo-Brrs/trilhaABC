import type { Pagina } from '../compartilhado/pagina';
import type { ConteudoTurmaDaLista, DadosDoConteudoTurma, Opcao, Situacao } from './tipos';

export interface FiltrosDeConteudos {
  turmaId?: number;
  conteudoId?: number;
  situacao?: Situacao;
}

// Contrato do repositório de conteúdos da turma (ADR 0010). Só enxerga as
// turmas em que o profissional é o professor responsável.
export abstract class ConteudoTurmaRepositorio {
  abstract listar(
    escolaId: number,
    professorId: number,
    filtros: FiltrosDeConteudos,
    hoje: string,
    pagina: number,
  ): Promise<Pagina<ConteudoTurmaDaLista>>;
  abstract buscarDoProfessor(
    escolaId: number,
    professorId: number,
    id: number,
    hoje: string,
  ): Promise<ConteudoTurmaDaLista | null>;
  abstract temAtividadeRealizada(id: number): Promise<boolean>;
  abstract cadastrar(escolaId: number, dados: DadosDoConteudoTurma): Promise<number>;
  abstract alterar(id: number, dados: DadosDoConteudoTurma): Promise<void>;
  abstract excluir(id: number): Promise<void>;
  abstract turmasAtivasDoProfessor(
    escolaId: number,
    professorId: number,
  ): Promise<(Opcao & { anoLetivo: number })[]>;
  abstract conteudosAtivos(escolaId: number): Promise<Opcao[]>;
}
