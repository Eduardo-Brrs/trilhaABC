import { UsuarioAutenticado } from './usuario-autenticado';

describe('UsuarioAutenticado', () => {
  const usuario = new UsuarioAutenticado({
    id: 1,
    escolaId: 2,
    nome: 'Rosa Melo',
    deveTrocarSenha: false,
    perfis: ['GESTOR', 'PROFESSOR'],
    profissionalId: 3,
    responsavelId: null,
  });

  it('responde temPerfil e temAlgumPerfil', () => {
    expect(usuario.temPerfil('GESTOR')).toBe(true);
    expect(usuario.temPerfil('CUIDADOR')).toBe(false);
    expect(usuario.temAlgumPerfil(['CUIDADOR', 'PROFESSOR'])).toBe(true);
    expect(usuario.temAlgumPerfil(['RESPONSAVEL'])).toBe(false);
  });

  it('alterar a lista devolvida por perfis não muda os perfis do objeto', () => {
    const perfis = usuario.perfis;
    perfis.push('CUIDADOR');
    expect(usuario.temPerfil('CUIDADOR')).toBe(false);
    expect(usuario.perfis).toEqual(['GESTOR', 'PROFESSOR']);
  });
});
