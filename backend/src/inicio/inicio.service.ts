import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { QUADROS_DO_PERFIL } from './quadros';
import type { QuadroDoPerfil } from './quadros/quadro-do-perfil';
import type { Quadro } from './tipos';

// Tela inicial por perfil (RF-11). Recebe a lista de quadros e monta os dos
// perfis do usuário, sem saber qual subclasse é cada um.
@Injectable()
export class InicioService {
  constructor(@Inject(QUADROS_DO_PERFIL) private readonly quadrosDoPerfil: QuadroDoPerfil[]) {}

  /** RF-11.1: um quadro para cada perfil do usuário. */
  async quadros(usuario: UsuarioAutenticado): Promise<Quadro[]> {
    const doUsuario = this.quadrosDoPerfil.filter((q) => usuario.temPerfil(q.perfil));
    const quadros: Quadro[] = [];
    for (const quadro of doUsuario) quadros.push(await quadro.montar(usuario));
    return quadros;
  }
}
