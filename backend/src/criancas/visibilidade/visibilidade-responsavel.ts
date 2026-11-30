import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { VisibilidadeDeCriancas, type FiltroDeVisibilidade } from './visibilidade-de-criancas';

// As crianças vinculadas a ele em crianca_responsavel.
@Injectable()
export class VisibilidadeResponsavel extends VisibilidadeDeCriancas {
  readonly perfil = 'RESPONSAVEL';

  filtro(usuario: UsuarioAutenticado): FiltroDeVisibilidade {
    return { tipo: 'DO_RESPONSAVEL', responsavelId: usuario.responsavelId! };
  }
}
