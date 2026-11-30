import { SubstitutoInvalido } from '../excecoes/substituto-invalido';
import type { ProfissionalRepositorio } from '../profissional.repositorio';
import type { PerfilProfissional, Substituicoes } from '../tipos';

/** O que a regra recebe: o profissional alterado e as substituições da tela. */
export interface ContextoDeRetirada {
  escolaId: number;
  profissionalId: number;
  substituicoes: Substituicoes;
}

// Regra para retirar um perfil de um profissional (Spec 0004). Classe
// abstrata com uma subclasse por perfil: o service chama os mesmos métodos em
// todas, sem if ou switch no perfil, e cada subclasse responde do seu jeito
// (polimorfismo). Desativar o profissional equivale a retirar todos os perfis.
export abstract class RegraDePerfil {
  abstract readonly perfil: PerfilProfissional;

  protected constructor(protected readonly profissionais: ProfissionalRepositorio) {}

  /** Lança uma exceção de domínio se o perfil não pode ser retirado. */
  abstract verificarRetirada(contexto: ContextoDeRetirada): Promise<void>;

  /** Devolve as substituições que a retirada exige gravar. */
  abstract aplicarRetirada(contexto: ContextoDeRetirada): Promise<Substituicoes>;

  /**
   * Comum às subclasses: o substituto é um profissional ativo da mesma
   * escola, com o perfil, e diferente do profissional alterado.
   */
  protected async conferirSubstituto(
    contexto: ContextoDeRetirada,
    substitutoId: number,
  ): Promise<void> {
    const substituto = await this.profissionais.buscarPorId(contexto.escolaId, substitutoId);
    if (
      !substituto ||
      substituto.id === contexto.profissionalId ||
      substituto.status !== 'ATIVO' ||
      !substituto.perfis.includes(this.perfil)
    ) {
      throw new SubstitutoInvalido();
    }
  }
}
