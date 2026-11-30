import type { AtividadeAcompanhada, FiltrosDoAcompanhamento, Opcao } from './tipos';

// Contrato do repositório do acompanhamento (ADR 0010). Lê a view
// vw_acompanhamento, da entrega de Banco de Dados.
export abstract class AcompanhamentoRepositorio {
  abstract atividadesDaCrianca(
    criancaId: number,
    filtros: FiltrosDoAcompanhamento,
  ): Promise<AtividadeAcompanhada[]>;
  /** Regra de assuntos pendentes do RF14 do documento de requisitos. */
  abstract assuntosPendentes(criancaId: number, hoje: string): Promise<string[]>;
  /** Conteúdos das atividades vinculadas à criança, para o filtro da tela. */
  abstract conteudosDaCrianca(criancaId: number): Promise<Opcao[]>;
}
