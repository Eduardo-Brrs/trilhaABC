import { ProfissionaisFalsos, profissional } from '../../test/falsos/profissionais-falsos';
import { ResponsaveisFalsos, responsavel } from '../../test/falsos/responsaveis-falsos';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { anoAtualEmBrasilia, hojeEmBrasilia } from '../compartilhado/datas';
import type { Pagina } from '../compartilhado/pagina';
import type { Serie } from '../turmas/tipos';
import type { Turma } from '../turmas/turma.entity';
import { TurmaRepositorio } from '../turmas/turma.repositorio';
import { CriancaRepositorio, type AlteracaoDaCrianca } from './crianca.repositorio';
import { CriancaService, type DadosDeCadastroDeCrianca } from './crianca.service';
import { CriancaNaoEncontrada } from './excecoes/crianca-nao-encontrada';
import { CriancaSemCuidadorAtivo } from './excecoes/crianca-sem-cuidador-ativo';
import { CriancaSemResponsavelAtivo } from './excecoes/crianca-sem-responsavel-ativo';
import { CuidadorInvalido } from './excecoes/cuidador-invalido';
import { IdadeForaDaFaixa } from './excecoes/idade-fora-da-faixa';
import { ResponsavelInvalido } from './excecoes/responsavel-invalido';
import { TurmaInvalida } from './excecoes/turma-invalida';
import type { CriancaDaLista, CriancaDetalhada } from './tipos';
import { VisibilidadeCuidador } from './visibilidade/visibilidade-cuidador';
import type { FiltroDeVisibilidade } from './visibilidade/visibilidade-de-criancas';
import { VisibilidadeGestor } from './visibilidade/visibilidade-gestor';
import { VisibilidadeProfessor } from './visibilidade/visibilidade-professor';
import { VisibilidadeResponsavel } from './visibilidade/visibilidade-responsavel';

const ANO = anoAtualEmBrasilia();

class TurmasFalsas extends TurmaRepositorio {
  constructor(readonly lista: Turma[]) {
    super();
  }
  async listar(): Promise<Pagina<never>> {
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarPorId(escolaId: number, id: number): Promise<Turma | null> {
    return this.lista.find((t) => t.id === id && t.escolaId === escolaId) ?? null;
  }
  async nomeEmUso(): Promise<boolean> {
    return false;
  }
  async contarCriancasAtivas(): Promise<number> {
    return 0;
  }
  async listarOpcoes(): Promise<{ id: number; nome: string; serie: Serie }[]> {
    return [];
  }
  async cadastrar(): Promise<number> {
    return 1;
  }
  async alterar(): Promise<void> {}
}

/** Criança 1 é do cuidador 3; o falso guarda os filtros recebidos. */
class CriancasFalsas extends CriancaRepositorio {
  filtrosRecebidos: FiltroDeVisibilidade[][] = [];
  responsaveisAtivos = 1;
  alteracoes: AlteracaoDaCrianca[] = [];
  constructor(readonly detalhe: CriancaDetalhada) {
    super();
  }
  async listar(_escola: number, filtros: FiltroDeVisibilidade[]): Promise<Pagina<CriancaDaLista>> {
    this.filtrosRecebidos.push(filtros);
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarVisivel(_escola: number, filtros: FiltroDeVisibilidade[], id: number) {
    const visivel = filtros.some(
      (f) => f.tipo === 'ESCOLA' || (f.tipo === 'VINCULADAS_AO_CUIDADOR' && f.profissionalId === 3),
    );
    return visivel && id === this.detalhe.id ? this.detalhe : null;
  }
  async listarVisiveis(): Promise<{ id: number; nome: string; turma: string }[]> {
    return [];
  }
  async cadastrar(): Promise<number> {
    return 5;
  }
  async alterar(_id: number, dados: AlteracaoDaCrianca): Promise<void> {
    this.alteracoes.push(dados);
  }
  async alterarNivel(): Promise<void> {}
  async contarResponsaveisAtivos(_id: number, extras: number[]): Promise<number> {
    return this.responsaveisAtivos + extras.length;
  }
  async contarCuidadoresAtivos(cuidadores: number[]): Promise<number> {
    return cuidadores.filter((c) => c === 3).length;
  }
}

function usuario(perfis: UsuarioAutenticado['perfis'], profissionalId: number | null = 9) {
  return new UsuarioAutenticado({
    id: 900,
    escolaId: 1,
    nome: 'Rosa Melo',
    deveTrocarSenha: false,
    perfis,
    profissionalId,
    responsavelId: null,
  });
}

/** Data de nascimento de quem faz `anos` hoje. */
function nascidoHa(anos: number, diasAMais = 0): string {
  const [a, m, d] = hojeEmBrasilia().split('-').map(Number);
  const data = new Date(Date.UTC(a - anos, m - 1, d + diasAMais));
  return data.toISOString().slice(0, 10);
}

describe('CriancaService', () => {
  const gestor = usuario(['GESTOR']);
  let criancas: CriancasFalsas;
  let service: CriancaService;

  const dados = (extra: Partial<DadosDeCadastroDeCrianca> = {}): DadosDeCadastroDeCrianca => ({
    nome: 'Lucas Silva',
    dataNascimento: nascidoHa(6),
    turmaId: 1,
    nivelAlfabetizacao: 'SILABICO',
    responsaveis: [1],
    cuidadores: [3],
    ...extra,
  });

  beforeEach(() => {
    criancas = new CriancasFalsas({
      id: 1,
      nome: 'Lucas Silva',
      dataNascimento: nascidoHa(6),
      turmaId: 1,
      turma: 'Pré II A',
      serie: 'PRE_ESCOLA_II',
      nivelAlfabetizacao: 'SILABICO',
      status: 'DESATIVADO',
      motivoDesativacao: 'SEM_RESPONSAVEL_ATIVO',
      responsaveis: [{ id: 2, nome: 'Responsável 2' }],
      cuidadores: [{ id: 4, nome: 'Pessoa 4' }],
    });
    service = new CriancaService(
      criancas,
      new TurmasFalsas([
        {
          id: 1,
          escolaId: 1,
          nome: 'Pré II A',
          serie: 'PRE_ESCOLA_II',
          anoLetivo: ANO,
          professorId: 9,
          status: 'ATIVA',
        },
        {
          id: 2,
          escolaId: 1,
          nome: 'Antiga',
          serie: 'ANO_1',
          anoLetivo: ANO - 1,
          professorId: 9,
          status: 'ATIVA',
        },
        {
          id: 3,
          escolaId: 1,
          nome: 'Fechada',
          serie: 'ANO_1',
          anoLetivo: ANO,
          professorId: 9,
          status: 'DESATIVADA',
        },
        {
          id: 4,
          escolaId: 2,
          nome: 'De fora',
          serie: 'ANO_1',
          anoLetivo: ANO,
          professorId: 9,
          status: 'ATIVA',
        },
      ]),
      new ResponsaveisFalsos([
        responsavel(1),
        responsavel(2, { status: 'DESATIVADO' }),
        responsavel(5, { escolaId: 2 }),
      ]),
      new ProfissionaisFalsos([
        profissional(3, ['CUIDADOR']),
        profissional(4, ['CUIDADOR'], { status: 'DESATIVADO' }),
        profissional(6, ['PROFESSOR']),
        profissional(7, ['CUIDADOR'], { escolaId: 2 }),
      ]),
      [
        new VisibilidadeGestor(),
        new VisibilidadeProfessor(),
        new VisibilidadeCuidador(),
        new VisibilidadeResponsavel(),
      ],
    );
  });

  it('o cadastro lança IdadeForaDaFaixa para 3 anos, 9 anos e data futura e aceita 4 e 8 anos', async () => {
    for (const data of [nascidoHa(3), nascidoHa(9), nascidoHa(-1)]) {
      await expect(service.cadastrar(gestor, dados({ dataNascimento: data }))).rejects.toThrow(
        IdadeForaDaFaixa,
      );
    }
    for (const data of [nascidoHa(4), nascidoHa(8)]) {
      await expect(service.cadastrar(gestor, dados({ dataNascimento: data }))).resolves.toBe(5);
    }
  });

  it('o cadastro lança TurmaInvalida para turma desativada, de outro ano letivo ou de outra escola', async () => {
    for (const turmaId of [2, 3, 4]) {
      await expect(service.cadastrar(gestor, dados({ turmaId }))).rejects.toThrow(TurmaInvalida);
    }
  });

  it('o cadastro lança ResponsavelInvalido e CuidadorInvalido para inativos, de outra escola ou, no caso do cuidador, sem o perfil', async () => {
    for (const responsaveis of [[2], [5]]) {
      await expect(service.cadastrar(gestor, dados({ responsaveis }))).rejects.toThrow(
        ResponsavelInvalido,
      );
    }
    for (const cuidadores of [[4], [7], [6]]) {
      await expect(service.cadastrar(gestor, dados({ cuidadores }))).rejects.toThrow(
        CuidadorInvalido,
      );
    }
  });

  it('a reativação sem responsável ativo lança CriancaSemResponsavelAtivo, e sem cuidador ativo, CriancaSemCuidadorAtivo', async () => {
    const reativar = {
      nome: 'Lucas Silva',
      dataNascimento: criancas.detalhe.dataNascimento,
      nivelAlfabetizacao: 'SILABICO' as const,
      status: 'ATIVO' as const,
    };
    criancas.responsaveisAtivos = 0;
    await expect(service.alterar(gestor, 1, { ...reativar, cuidadores: [3] })).rejects.toThrow(
      CriancaSemResponsavelAtivo,
    );
    criancas.responsaveisAtivos = 1;
    // O cuidador 4 já estava vinculado e foi desativado: continua na lista, mas não conta.
    await expect(service.alterar(gestor, 1, { ...reativar, cuidadores: [4] })).rejects.toThrow(
      CriancaSemCuidadorAtivo,
    );
  });

  it('a reativação com um novo responsável ativo no mesmo pedido é aceita', async () => {
    criancas.responsaveisAtivos = 0;
    await service.alterar(gestor, 1, {
      nome: 'Lucas Silva',
      dataNascimento: criancas.detalhe.dataNascimento,
      nivelAlfabetizacao: 'SILABICO',
      status: 'ATIVO',
      cuidadores: [3],
      novosResponsaveis: [1],
    });
    expect(criancas.alteracoes[0]).toMatchObject({
      novosResponsaveis: [1],
      motivoDesativacao: null,
    });
  });

  it('um usuário com dois perfis (ex.: professor e cuidador) vê a soma das crianças dos dois', async () => {
    await service.listar(usuario(['PROFESSOR', 'CUIDADOR'], 3), {}, 1);
    expect(criancas.filtrosRecebidos[0]).toEqual([
      { tipo: 'TURMAS_DO_PROFESSOR', profissionalId: 3 },
      { tipo: 'VINCULADAS_AO_CUIDADOR', profissionalId: 3 },
    ]);
  });

  it('alterarNivel lança CriancaNaoEncontrada para criança não vinculada ao cuidador', async () => {
    await expect(service.alterarNivel(usuario(['CUIDADOR'], 99), 1, 'ALFABETICO')).rejects.toThrow(
      CriancaNaoEncontrada,
    );
    await expect(
      service.alterarNivel(usuario(['CUIDADOR'], 3), 1, 'ALFABETICO'),
    ).resolves.toBeUndefined();
  });
});
