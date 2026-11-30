import { CriancasFalsas, criancaFalsa } from '../../test/falsos/criancas-falsas';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { VisibilidadeCuidador } from '../criancas/visibilidade/visibilidade-cuidador';
import { VisibilidadeGestor } from '../criancas/visibilidade/visibilidade-gestor';
import { VisibilidadeProfessor } from '../criancas/visibilidade/visibilidade-professor';
import { VisibilidadeResponsavel } from '../criancas/visibilidade/visibilidade-responsavel';
import { AcompanhamentoRepositorio } from './acompanhamento.repositorio';
import { AcompanhamentoService } from './acompanhamento.service';
import type { AtividadeAcompanhada, Opcao } from './tipos';

class AcompanhamentoFalso extends AcompanhamentoRepositorio {
  async atividadesDaCrianca(): Promise<AtividadeAcompanhada[]> {
    return [];
  }
  async assuntosPendentes(): Promise<string[]> {
    return [];
  }
  async conteudosDaCrianca(): Promise<Opcao[]> {
    return [];
  }
}

const usuario = (perfis: UsuarioAutenticado['perfis'], profissionalId: number | null) =>
  new UsuarioAutenticado({
    id: 1,
    escolaId: 1,
    nome: 'Ana Lima',
    deveTrocarSenha: false,
    perfis,
    profissionalId,
    responsavelId: 8,
  });

describe('AcompanhamentoService', () => {
  // Criança 1: do cuidador 3. O falso trata o professor 6 como professor de todas.
  const service = new AcompanhamentoService(
    new AcompanhamentoFalso(),
    new CriancasFalsas([criancaFalsa(1, {}, [3], [8]), criancaFalsa(2, {}, [4], [])]),
    [
      new VisibilidadeGestor(),
      new VisibilidadeProfessor(),
      new VisibilidadeCuidador(),
      new VisibilidadeResponsavel(),
    ],
  );

  it('daCrianca lança CriancaNaoEncontrada para criança não visível ao usuário', async () => {
    await expect(service.daCrianca(usuario(['CUIDADOR'], 3), 2, {})).rejects.toThrow(
      CriancaNaoEncontrada,
    );
    // O perfil Responsável não conta no acompanhamento.
    await expect(service.daCrianca(usuario(['CUIDADOR', 'RESPONSAVEL'], 4), 1, {})).rejects.toThrow(
      CriancaNaoEncontrada,
    );
  });

  it('um usuário com dois perfis vê as crianças dos dois', async () => {
    const soCuidador = await service.listarCriancas(usuario(['CUIDADOR'], 3));
    expect(soCuidador.map((c) => c.id)).toEqual([1]);
    const comGestor = await service.listarCriancas(usuario(['CUIDADOR', 'GESTOR'], 3));
    expect(comGestor.map((c) => c.id)).toEqual([1, 2]);
  });
});
