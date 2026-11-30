import { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { VisibilidadeCuidador } from './visibilidade-cuidador';
import { VisibilidadeDeCriancas } from './visibilidade-de-criancas';
import { VisibilidadeGestor } from './visibilidade-gestor';
import { VisibilidadeProfessor } from './visibilidade-professor';
import { VisibilidadeResponsavel } from './visibilidade-responsavel';

describe('Visibilidade de crianças', () => {
  const usuario = new UsuarioAutenticado({
    id: 1,
    escolaId: 1,
    nome: 'Ana Lima',
    deveTrocarSenha: false,
    perfis: ['GESTOR', 'PROFESSOR', 'CUIDADOR'],
    profissionalId: 7,
    responsavelId: 8,
  });
  const regras = [
    new VisibilidadeGestor(),
    new VisibilidadeProfessor(),
    new VisibilidadeCuidador(),
    new VisibilidadeResponsavel(),
  ];

  it('cada subclasse de VisibilidadeDeCriancas devolve o filtro do seu perfil', () => {
    expect(regras.map((regra) => [regra.perfil, regra.filtro(usuario)])).toEqual([
      ['GESTOR', { tipo: 'ESCOLA' }],
      ['PROFESSOR', { tipo: 'TURMAS_DO_PROFESSOR', profissionalId: 7 }],
      ['CUIDADOR', { tipo: 'VINCULADAS_AO_CUIDADOR', profissionalId: 7 }],
      ['RESPONSAVEL', { tipo: 'DO_RESPONSAVEL', responsavelId: 8 }],
    ]);
  });

  it('as quatro herdam de VisibilidadeDeCriancas', () => {
    for (const regra of regras) expect(regra).toBeInstanceOf(VisibilidadeDeCriancas);
  });
});
