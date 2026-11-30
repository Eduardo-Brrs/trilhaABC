import type {
  AtividadeDoCatalogo,
  ConteudoDisponivel,
  FiltrosDoCatalogo,
  VinculoDaCrianca,
} from './tipos';

// Contrato do repositório de vínculos de atividades (ADR 0010).
export abstract class VinculoRepositorio {
  abstract listarDaCrianca(criancaId: number): Promise<VinculoDaCrianca[]>;
  /** Ativas da escola, gerais ou exclusivas da criança, ainda não vinculadas a ela. */
  abstract catalogoParaCrianca(
    escolaId: number,
    criancaId: number,
    filtros: FiltrosDoCatalogo,
  ): Promise<AtividadeDoCatalogo[]>;
  /** Conteúdos da turma com situação Prevista ou Em andamento (RF-08.2). */
  abstract conteudosDisponiveis(turmaId: number, hoje: string): Promise<ConteudoDisponivel[]>;
  abstract buscar(escolaId: number, id: number): Promise<{ id: number; criancaId: number } | null>;
  abstract foiRealizado(id: number): Promise<boolean>;
  abstract vincular(
    escolaId: number,
    criancaId: number,
    atividadeIds: number[],
    conteudoTurmaId: number | null,
    profissionalId: number,
  ): Promise<void>;
  abstract remover(id: number): Promise<void>;
}
