import { CriancasFalsas, criancaFalsa } from '../../test/falsos/criancas-falsas';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { VisibilidadeCuidador } from '../criancas/visibilidade/visibilidade-cuidador';
import { VisibilidadeGestor } from '../criancas/visibilidade/visibilidade-gestor';
import { AtividadeIndisponivel } from './excecoes/atividade-indisponivel';
import { AtividadeJaVinculada } from './excecoes/atividade-ja-vinculada';
import { ConteudoDaTurmaIndisponivel } from './excecoes/conteudo-da-turma-indisponivel';
import { VinculoJaRealizado } from './excecoes/vinculo-ja-realizado';
import type { AtividadeDoCatalogo, ConteudoDisponivel, VinculoDaCrianca } from './tipos';
import { VinculoRepositorio } from './vinculo.repositorio';
import { VinculoService } from './vinculo.service';

// Catálogo da criança: atividade 1; já vinculada: 2; conteúdo disponível: 30.
class VinculosFalsos extends VinculoRepositorio {
  vinculadas: number[][] = [];
  async listarDaCrianca(): Promise<VinculoDaCrianca[]> {
    return [
      {
        id: 50,
        atividadeId: 2,
        atividade: 'Já vinculada',
        conteudoTurma: null,
        situacao: 'CONCLUIDA',
      },
    ];
  }
  async catalogoParaCrianca(): Promise<AtividadeDoCatalogo[]> {
    return [
      {
        id: 1,
        titulo: 'Sílabas',
        conteudoId: 1,
        conteudo: 'Letras',
        formato: 'TEXTO',
        duracaoMinutos: 5,
        exclusiva: false,
      },
    ];
  }
  async conteudosDisponiveis(): Promise<ConteudoDisponivel[]> {
    return [{ id: 30, conteudoId: 1, conteudo: 'Letras', dataInicio: '', dataTermino: '' }];
  }
  async buscar(_e: number, id: number) {
    return id === 50 ? { id: 50, criancaId: 1 } : null;
  }
  async foiRealizado(id: number): Promise<boolean> {
    return id === 50;
  }
  async vincular(_e: number, _c: number, atividades: number[]): Promise<void> {
    this.vinculadas.push(atividades);
  }
  async remover(): Promise<void> {}
}

const cuidador = (profissionalId: number) =>
  new UsuarioAutenticado({
    id: 1,
    escolaId: 1,
    nome: 'Ana Lima',
    deveTrocarSenha: false,
    perfis: ['CUIDADOR'],
    profissionalId,
    responsavelId: null,
  });

describe('VinculoService', () => {
  let repo: VinculosFalsos;
  let service: VinculoService;

  beforeEach(() => {
    repo = new VinculosFalsos();
    service = new VinculoService(
      repo,
      new CriancasFalsas([criancaFalsa(1), criancaFalsa(2, { status: 'DESATIVADO' })]),
      [new VisibilidadeGestor(), new VisibilidadeCuidador()],
    );
  });

  it('vincular a criança de outro cuidador lança CriancaNaoEncontrada', async () => {
    await expect(service.vincular(cuidador(99), 1, [1], null)).rejects.toThrow(
      CriancaNaoEncontrada,
    );
    await expect(service.vincular(cuidador(3), 2, [1], null)).rejects.toThrow(CriancaNaoEncontrada);
  });

  it('vincular atividade desativada ou exclusiva de outra criança lança AtividadeIndisponivel', async () => {
    await expect(service.vincular(cuidador(3), 1, [7], null)).rejects.toThrow(
      AtividadeIndisponivel,
    );
  });

  it('vincular atividade já vinculada lança AtividadeJaVinculada', async () => {
    await expect(service.vincular(cuidador(3), 1, [2], null)).rejects.toThrow(AtividadeJaVinculada);
  });

  it('associar conteúdo encerrado ou de outra turma lança ConteudoDaTurmaIndisponivel', async () => {
    await expect(service.vincular(cuidador(3), 1, [1], 31)).rejects.toThrow(
      ConteudoDaTurmaIndisponivel,
    );
    await service.vincular(cuidador(3), 1, [1], 30);
    expect(repo.vinculadas).toEqual([[1]]);
  });

  it('remover vínculo realizado lança VinculoJaRealizado', async () => {
    await expect(service.remover(cuidador(3), 50)).rejects.toThrow(VinculoJaRealizado);
  });
});
