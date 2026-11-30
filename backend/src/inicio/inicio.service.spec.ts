import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Perfil } from '../auth/perfil';
import { InicioService } from './inicio.service';
import { QuadroDoPerfil } from './quadros/quadro-do-perfil';
import type { Quadro } from './tipos';

// Quadro falso: devolve só o perfil e o título.
class QuadroFalso extends QuadroDoPerfil {
  constructor(readonly perfil: Perfil) {
    super(null as never);
  }
  async montar(): Promise<Quadro> {
    return { perfil: this.perfil, titulo: this.perfil, avisos: [], atalhos: [] };
  }
}

describe('InicioService', () => {
  const service = new InicioService(
    (['GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL'] as Perfil[]).map((p) => new QuadroFalso(p)),
  );

  it('um usuário com dois perfis recebe os dois quadros, na ordem dos perfis', async () => {
    const usuario = new UsuarioAutenticado({
      id: 1,
      escolaId: 1,
      nome: 'Rosa',
      deveTrocarSenha: false,
      perfis: ['CUIDADOR', 'GESTOR'],
      profissionalId: 5,
      responsavelId: null,
    });
    const quadros = await service.quadros(usuario);
    expect(quadros.map((q) => q.perfil)).toEqual(['GESTOR', 'CUIDADOR']);
  });
});
