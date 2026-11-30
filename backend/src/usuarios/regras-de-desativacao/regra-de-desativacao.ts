import type { ItemPendente, MotivoDesativacaoResponsavel } from '../tipos';

/** O que a regra recebe para decidir. */
export interface ContextoDeDesativacao {
  /** Crianças ativas do responsável que não têm outro responsável ativo. */
  criancasSemOutroResponsavel: ItemPendente[];
  /** A tela já confirmou a alteração de guarda. */
  confirmado: boolean;
}

// Regra para desativar um responsável (Spec 0006). Varia pelo motivo: classe
// abstrata com uma subclasse por comportamento. O service escolhe a regra
// pelo motivo e chama o mesmo método, sem if ou switch no motivo
// (polimorfismo).
export abstract class RegraDeDesativacao {
  abstract readonly motivos: MotivoDesativacaoResponsavel[];

  /** Lança uma exceção ou devolve as crianças a desativar junto. */
  abstract verificar(contexto: ContextoDeDesativacao): ItemPendente[];

  atende(motivo: MotivoDesativacaoResponsavel): boolean {
    return this.motivos.includes(motivo);
  }
}
