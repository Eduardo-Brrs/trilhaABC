import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import { ConteudoTurmaRepositorio } from './conteudo-turma.repositorio';
import { ConteudoTurmaService } from './conteudo-turma.service';
import { ConteudoComAtividadesRealizadas } from './excecoes/conteudo-com-atividades-realizadas';
import { ConteudoInvalido } from './excecoes/conteudo-invalido';
import { DataInicioForaDoAnoLetivo } from './excecoes/data-inicio-fora-do-ano-letivo';
import { DataTerminoAnteriorAoInicio } from './excecoes/data-termino-anterior-ao-inicio';
import { TurmaDoConteudoInvalida } from './excecoes/turma-do-conteudo-invalida';
import type { ConteudoTurmaDaLista, DadosDoConteudoTurma, Opcao } from './tipos';

// Repositório falso: o professor 5 tem só a turma 1 (ano 2026) ativa.
class ConteudosFalsos extends ConteudoTurmaRepositorio {
  realizada = false;
  cadastrados: DadosDoConteudoTurma[] = [];
  excluidos: number[] = [];
  async listar(): Promise<Pagina<ConteudoTurmaDaLista>> {
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarDoProfessor(_e: number, professorId: number, id: number) {
    return professorId === 5 && id === 1 ? ({ id: 1 } as ConteudoTurmaDaLista) : null;
  }
  async temAtividadeRealizada(): Promise<boolean> {
    return this.realizada;
  }
  async cadastrar(_e: number, dados: DadosDoConteudoTurma): Promise<number> {
    this.cadastrados.push(dados);
    return 1;
  }
  async alterar(): Promise<void> {}
  async excluir(id: number): Promise<void> {
    this.excluidos.push(id);
  }
  async turmasAtivasDoProfessor(_e: number, professorId: number) {
    return professorId === 5 ? [{ id: 1, nome: 'Pré II A', anoLetivo: 2026 }] : [];
  }
  async conteudosAtivos(): Promise<Opcao[]> {
    return [{ id: 1, nome: 'Letras' }];
  }
}

const professor = (profissionalId = 5) =>
  new UsuarioAutenticado({
    id: 900,
    escolaId: 1,
    nome: 'Paulo Reis',
    deveTrocarSenha: false,
    perfis: ['PROFESSOR'],
    profissionalId,
    responsavelId: null,
  });

describe('ConteudoTurmaService', () => {
  let repo: ConteudosFalsos;
  let service: ConteudoTurmaService;
  const dados = { turmaId: 1, conteudoId: 1, dataInicio: '2026-11-24' };

  beforeEach(() => {
    repo = new ConteudosFalsos();
    service = new ConteudoTurmaService(repo);
  });

  it('o cadastro sem término grava o início mais 6 dias', async () => {
    await service.cadastrar(professor(), dados);
    expect(repo.cadastrados[0].dataTermino).toBe('2026-11-30');
  });

  it('o cadastro lança DataTerminoAnteriorAoInicio com término antes do início e aceita término igual ao início', async () => {
    await expect(
      service.cadastrar(professor(), { ...dados, dataTermino: '2026-11-23' }),
    ).rejects.toThrow(DataTerminoAnteriorAoInicio);
    await service.cadastrar(professor(), { ...dados, dataTermino: '2026-11-24' });
    expect(repo.cadastrados[0].dataTermino).toBe('2026-11-24');
  });

  it('o cadastro lança DataInicioForaDoAnoLetivo com início fora do ano letivo da turma', async () => {
    await expect(
      service.cadastrar(professor(), { ...dados, dataInicio: '2027-01-05' }),
    ).rejects.toThrow(DataInicioForaDoAnoLetivo);
  });

  it('o cadastro lança TurmaDoConteudoInvalida para turma de outro professor ou desativada, e ConteudoInvalido para conteúdo desativado', async () => {
    await expect(service.cadastrar(professor(6), dados)).rejects.toThrow(TurmaDoConteudoInvalida);
    await expect(service.cadastrar(professor(), { ...dados, turmaId: 2 })).rejects.toThrow(
      TurmaDoConteudoInvalida,
    );
    await expect(service.cadastrar(professor(), { ...dados, conteudoId: 9 })).rejects.toThrow(
      ConteudoInvalido,
    );
  });

  it('a exclusão lança ConteudoComAtividadesRealizadas quando há realização e exclui quando não há', async () => {
    repo.realizada = true;
    await expect(service.excluir(professor(), 1)).rejects.toThrow(ConteudoComAtividadesRealizadas);
    repo.realizada = false;
    await service.excluir(professor(), 1);
    expect(repo.excluidos).toEqual([1]);
  });
});
