import { ProfissionaisFalsos, profissional } from '../../test/falsos/profissionais-falsos';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { anoAtualEmBrasilia } from '../compartilhado/datas';
import type { Pagina } from '../compartilhado/pagina';
import { AnoLetivoInvalido } from './excecoes/ano-letivo-invalido';
import { ProfessorInvalido } from './excecoes/professor-invalido';
import { TurmaComCriancasAtivas } from './excecoes/turma-com-criancas-ativas';
import { TurmaJaCadastrada } from './excecoes/turma-ja-cadastrada';
import type { DadosDaTurma, Serie, StatusTurma, TurmaDaLista } from './tipos';
import type { Turma } from './turma.entity';
import { TurmaRepositorio } from './turma.repositorio';
import { TurmaService } from './turma.service';

class TurmasFalsas extends TurmaRepositorio {
  criancasAtivas = new Map<number, number>();
  alteradas: number[] = [];
  constructor(readonly lista: Turma[] = []) {
    super();
  }
  async listar(): Promise<Pagina<TurmaDaLista>> {
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarPorId(escolaId: number, id: number): Promise<Turma | null> {
    return this.lista.find((t) => t.id === id && t.escolaId === escolaId) ?? null;
  }
  async nomeEmUso(escolaId: number, nome: string, ano: number, exceto?: number) {
    return this.lista.some(
      (t) => t.escolaId === escolaId && t.nome === nome && t.anoLetivo === ano && t.id !== exceto,
    );
  }
  async contarCriancasAtivas(id: number): Promise<number> {
    return this.criancasAtivas.get(id) ?? 0;
  }
  async listarOpcoes(): Promise<{ id: number; nome: string; serie: Serie }[]> {
    return [];
  }
  async cadastrar(): Promise<number> {
    return 1;
  }
  async alterar(id: number): Promise<void> {
    this.alteradas.push(id);
  }
}

const ANO = anoAtualEmBrasilia();
const gestor = new UsuarioAutenticado({
  id: 900,
  escolaId: 1,
  nome: 'Rosa Melo',
  deveTrocarSenha: false,
  perfis: ['GESTOR'],
  profissionalId: 9,
  responsavelId: null,
});

function turma(id: number, extra: Partial<Turma> = {}): Turma {
  return {
    id,
    escolaId: 1,
    nome: `Turma ${id}`,
    serie: 'ANO_1',
    anoLetivo: ANO,
    professorId: 1,
    status: 'ATIVA',
    ...extra,
  };
}

describe('TurmaService', () => {
  let turmas: TurmasFalsas;
  let service: TurmaService;
  const dados = (extra: Partial<DadosDaTurma> = {}): DadosDaTurma => ({
    nome: '1º ano B',
    serie: 'ANO_1',
    anoLetivo: ANO,
    professorId: 1,
    ...extra,
  });

  beforeEach(() => {
    turmas = new TurmasFalsas([turma(1, { nome: 'Pré II A' }), turma(2, { anoLetivo: ANO - 3 })]);
    const profissionais = new ProfissionaisFalsos([
      profissional(1, ['PROFESSOR']),
      profissional(2, ['PROFESSOR'], { status: 'DESATIVADO' }),
      profissional(3, ['CUIDADOR']),
      profissional(4, ['PROFESSOR'], { escolaId: 2 }),
    ]);
    service = new TurmaService(turmas, profissionais);
  });

  it('o cadastro grava a turma', async () => {
    await expect(service.cadastrar(gestor, dados())).resolves.toBe(1);
  });

  it('o cadastro lança AnoLetivoInvalido para dois anos antes e dois anos depois do atual e aceita o anterior, o atual e o seguinte', async () => {
    for (const ano of [ANO - 2, ANO + 2]) {
      await expect(service.cadastrar(gestor, dados({ anoLetivo: ano }))).rejects.toThrow(
        AnoLetivoInvalido,
      );
    }
    for (const ano of [ANO - 1, ANO, ANO + 1]) {
      await expect(service.cadastrar(gestor, dados({ anoLetivo: ano }))).resolves.toBe(1);
    }
  });

  it('o cadastro lança ProfessorInvalido para professor desativado, sem o perfil Professor ou de outra escola', async () => {
    for (const professorId of [2, 3, 4]) {
      await expect(service.cadastrar(gestor, dados({ professorId }))).rejects.toThrow(
        ProfessorInvalido,
      );
    }
  });

  it('o cadastro lança TurmaJaCadastrada para o mesmo nome no mesmo ano letivo e aceita o mesmo nome em outro ano', async () => {
    await expect(service.cadastrar(gestor, dados({ nome: 'Pré II A' }))).rejects.toThrow(
      TurmaJaCadastrada,
    );
    await expect(
      service.cadastrar(gestor, dados({ nome: 'Pré II A', anoLetivo: ANO + 1 })),
    ).resolves.toBe(1);
  });

  it('a alteração de uma turma de ano encerrado, sem mudar o ano letivo, não confere a regra do ano', async () => {
    const status: StatusTurma = 'DESATIVADA';
    await service.alterar(gestor, 2, { ...dados({ nome: 'Turma 2', anoLetivo: ANO - 3 }), status });
    expect(turmas.alteradas).toEqual([2]);
  });

  it('a desativação de turma com crianças ativas lança TurmaComCriancasAtivas, e a de turma sem crianças ativas é gravada', async () => {
    turmas.criancasAtivas.set(1, 2);
    const desativar = { ...dados({ nome: 'Pré II A' }), status: 'DESATIVADA' as StatusTurma };
    await expect(service.alterar(gestor, 1, desativar)).rejects.toThrow(TurmaComCriancasAtivas);
    turmas.criancasAtivas.set(1, 0);
    await service.alterar(gestor, 1, desativar);
    expect(turmas.alteradas).toEqual([1]);
  });
});
