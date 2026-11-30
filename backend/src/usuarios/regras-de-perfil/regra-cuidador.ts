import { Injectable } from '@nestjs/common';
import { CriancasSemCuidador } from '../excecoes/criancas-sem-cuidador';
import { ProfissionalRepositorio } from '../profissional.repositorio';
import type { Substituicoes } from '../tipos';
import { RegraDePerfil, type ContextoDeRetirada } from './regra-de-perfil';

// Cada criança ativa que ficaria sem cuidador/pedagogo ativo precisa de um
// novo cuidador (RF-02.8).
@Injectable()
export class RegraCuidador extends RegraDePerfil {
  readonly perfil = 'CUIDADOR';

  constructor(profissionais: ProfissionalRepositorio) {
    super(profissionais);
  }

  async verificarRetirada(contexto: ContextoDeRetirada): Promise<void> {
    const criancas = await this.profissionais.criancasSoComEsteCuidador(contexto.profissionalId);
    const semSubstituto = criancas.filter(
      (crianca) => !contexto.substituicoes.criancas.some((s) => s.criancaId === crianca.id),
    );
    if (semSubstituto.length > 0) throw new CriancasSemCuidador(semSubstituto);

    for (const crianca of criancas) {
      const substituicao = contexto.substituicoes.criancas.find((s) => s.criancaId === crianca.id)!;
      await this.conferirSubstituto(contexto, substituicao.cuidadorId);
    }
  }

  /** Troca o vínculo de cada criança que ficaria sem cuidador. */
  async aplicarRetirada(contexto: ContextoDeRetirada): Promise<Substituicoes> {
    const criancas = await this.profissionais.criancasSoComEsteCuidador(contexto.profissionalId);
    return {
      turmas: [],
      criancas: contexto.substituicoes.criancas.filter((s) =>
        criancas.some((c) => c.id === s.criancaId),
      ),
    };
  }
}
