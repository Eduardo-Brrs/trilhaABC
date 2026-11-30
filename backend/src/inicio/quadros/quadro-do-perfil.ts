import type { Perfil } from '../../auth/perfil';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import type { InicioRepositorio } from '../inicio.repositorio';
import type { Quadro } from '../tipos';

// Quadro de avisos e atalhos de um perfil na tela inicial (Spec 0013). Classe
// abstrata com uma subclasse por perfil: o service chama montar() em cada uma,
// sem if ou switch no perfil (polimorfismo).
export abstract class QuadroDoPerfil {
  abstract readonly perfil: Perfil;

  protected constructor(protected readonly inicio: InicioRepositorio) {}

  abstract montar(usuario: UsuarioAutenticado): Promise<Quadro>;
}
