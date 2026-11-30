import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { VisibilidadeDeCriancas, type FiltroDeVisibilidade } from './visibilidade-de-criancas';

// As crianças das turmas em que ele é o professor responsável.
@Injectable()
export class VisibilidadeProfessor extends VisibilidadeDeCriancas {
  readonly perfil = 'PROFESSOR';

  filtro(usuario: UsuarioAutenticado): FiltroDeVisibilidade {
    return { tipo: 'TURMAS_DO_PROFESSOR', profissionalId: usuario.profissionalId! };
  }
}
