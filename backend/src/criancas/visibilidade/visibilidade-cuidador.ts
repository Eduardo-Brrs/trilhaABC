import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { VisibilidadeDeCriancas, type FiltroDeVisibilidade } from './visibilidade-de-criancas';

// As crianças vinculadas a ele em crianca_cuidador.
@Injectable()
export class VisibilidadeCuidador extends VisibilidadeDeCriancas {
  readonly perfil = 'CUIDADOR';

  filtro(usuario: UsuarioAutenticado): FiltroDeVisibilidade {
    return { tipo: 'VINCULADAS_AO_CUIDADOR', profissionalId: usuario.profissionalId! };
  }
}
