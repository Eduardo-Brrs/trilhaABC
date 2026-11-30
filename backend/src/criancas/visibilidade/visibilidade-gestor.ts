import { Injectable } from '@nestjs/common';
import { VisibilidadeDeCriancas, type FiltroDeVisibilidade } from './visibilidade-de-criancas';

// Todas as crianças da escola.
@Injectable()
export class VisibilidadeGestor extends VisibilidadeDeCriancas {
  readonly perfil = 'GESTOR';

  filtro(): FiltroDeVisibilidade {
    return { tipo: 'ESCOLA' };
  }
}
