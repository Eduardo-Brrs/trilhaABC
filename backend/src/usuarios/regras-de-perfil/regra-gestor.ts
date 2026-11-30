import { Injectable } from '@nestjs/common';
import { UltimoGestorAtivo } from '../excecoes/ultimo-gestor-ativo';
import { ProfissionalRepositorio } from '../profissional.repositorio';
import { SEM_SUBSTITUICOES, type Substituicoes } from '../tipos';
import { RegraDePerfil, type ContextoDeRetirada } from './regra-de-perfil';

// A escola precisa ter sempre ao menos um gestor ativo (RF-02.6).
@Injectable()
export class RegraGestor extends RegraDePerfil {
  readonly perfil = 'GESTOR';

  constructor(profissionais: ProfissionalRepositorio) {
    super(profissionais);
  }

  async verificarRetirada(contexto: ContextoDeRetirada): Promise<void> {
    const outros = await this.profissionais.contarGestoresAtivos(
      contexto.escolaId,
      contexto.profissionalId,
    );
    if (outros === 0) throw new UltimoGestorAtivo();
  }

  /** Retirar o perfil Gestor não exige gravar nada além do próprio perfil. */
  async aplicarRetirada(): Promise<Substituicoes> {
    return SEM_SUBSTITUICOES;
  }
}
