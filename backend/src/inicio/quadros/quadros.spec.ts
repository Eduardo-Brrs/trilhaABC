import { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import type { Perfil } from '../../auth/perfil';
import { InicioRepositorio } from '../inicio.repositorio';
import type { CriancaDoQuadro } from '../tipos';
import { QuadroCuidador } from './quadro-cuidador';
import { QuadroDoPerfil } from './quadro-do-perfil';
import { QuadroGestor } from './quadro-gestor';
import { QuadroProfessor } from './quadro-professor';
import { QuadroResponsavel } from './quadro-responsavel';

// Repositório falso: devolve o que o teste preparar.
class InicioFalso extends InicioRepositorio {
  pendentes = 0;
  semVinculo = 0;
  semConteudo = 0;
  turmas: string[] = [];
  conteudos: string[] = [];
  doCuidador: CriancaDoQuadro[] = [];
  doResponsavel: CriancaDoQuadro[] = [];
  async primeiroAcessoPendente() {
    return this.pendentes;
  }
  async criancasSemVinculo() {
    return this.semVinculo;
  }
  async turmasSemConteudoEmAndamento() {
    return this.semConteudo;
  }
  async turmasDoProfessor() {
    return this.turmas;
  }
  async conteudosEmAndamento() {
    return this.conteudos;
  }
  async criancasDoCuidador() {
    return this.doCuidador;
  }
  async criancasDoResponsavel() {
    return this.doResponsavel;
  }
}

function usuario(perfis: Perfil[]): UsuarioAutenticado {
  return new UsuarioAutenticado({
    id: 1,
    escolaId: 1,
    nome: 'Pessoa',
    deveTrocarSenha: false,
    perfis,
    profissionalId: perfis.includes('RESPONSAVEL') ? null : 5,
    responsavelId: perfis.includes('RESPONSAVEL') ? 8 : null,
  });
}

describe('Quadros da tela inicial', () => {
  let repo: InicioFalso;
  beforeEach(() => (repo = new InicioFalso()));

  it('as quatro herdam de QuadroDoPerfil', () => {
    for (const quadro of [
      new QuadroGestor(repo),
      new QuadroProfessor(repo),
      new QuadroCuidador(repo),
      new QuadroResponsavel(repo),
    ]) {
      expect(quadro).toBeInstanceOf(QuadroDoPerfil);
    }
  });

  it('gestor: avisos das pendências da escola e atalhos', async () => {
    repo.pendentes = 2;
    repo.semConteudo = 1;
    const quadro = await new QuadroGestor(repo).montar(usuario(['GESTOR']));
    expect(quadro.titulo).toBe('Gestor');
    expect(quadro.avisos).toEqual([
      { texto: '2 usuário(s) com primeiro acesso pendente', caminho: '/profissionais' },
      { texto: '1 turma(s) sem conteúdo em andamento', caminho: '/turmas' },
    ]);
    expect(quadro.atalhos.map((a) => a.rotulo)).toEqual([
      'Responsáveis',
      'Crianças',
      'Profissionais',
      'Turmas',
    ]);
  });

  it('professor: suas turmas e os conteúdos em andamento', async () => {
    repo.turmas = ['Pré II A', '1º ano B'];
    repo.conteudos = ['Letras'];
    const quadro = await new QuadroProfessor(repo).montar(usuario(['PROFESSOR']));
    expect(quadro.avisos).toEqual([
      { texto: 'Suas turmas: Pré II A, 1º ano B', caminho: '/conteudos-turma' },
      { texto: 'Conteúdos em andamento: Letras', caminho: '/conteudos-turma' },
    ]);
    expect(quadro.atalhos).toEqual([{ rotulo: 'Conteúdos da turma', caminho: '/conteudos-turma' }]);
  });

  it('cuidador: crianças vinculadas, sem atividades e com assuntos pendentes', async () => {
    repo.doCuidador = [
      { nome: 'Lucas Silva', aRealizar: 0, pendentes: 0 },
      { nome: 'Mia Souza', aRealizar: 2, pendentes: 1 },
    ];
    const quadro = await new QuadroCuidador(repo).montar(usuario(['CUIDADOR']));
    expect(quadro.titulo).toBe('Cuidador/pedagogo');
    expect(quadro.avisos).toEqual([
      { texto: 'Crianças vinculadas: 2', caminho: '/criancas' },
      { texto: 'Sem atividades a realizar: Lucas Silva', caminho: '/vincular' },
      { texto: 'Com assuntos pendentes: Mia Souza (1)', caminho: '/vincular' },
    ]);
    expect(quadro.atalhos.map((a) => a.rotulo)).toEqual(['Atividades', 'Vincular atividades']);
  });

  it('responsável: atividades a realizar e assuntos pendentes de cada criança', async () => {
    repo.doResponsavel = [
      { nome: 'Lucas Silva', aRealizar: 3, pendentes: 2 },
      { nome: 'Ana Silva', aRealizar: 0, pendentes: 0 },
    ];
    const quadro = await new QuadroResponsavel(repo).montar(usuario(['RESPONSAVEL']));
    expect(quadro.avisos).toEqual([
      { texto: 'Lucas Silva: 3 atividade(s) a realizar', caminho: '/realizar' },
      {
        texto: 'Lucas Silva: você tem 2 assunto(s) pendente(s) de semanas anteriores',
        caminho: '/realizar',
      },
    ]);
    expect(quadro.atalhos).toEqual([{ rotulo: 'Realizar atividades', caminho: '/realizar' }]);
  });

  it('um quadro sem nada a mostrar fica sem avisos', async () => {
    for (const quadro of [
      new QuadroGestor(repo),
      new QuadroProfessor(repo),
      new QuadroCuidador(repo),
      new QuadroResponsavel(repo),
    ]) {
      const montado = await quadro.montar(usuario([quadro.perfil]));
      expect(montado.avisos).toEqual([]);
      expect(montado.atalhos.length).toBeGreaterThan(0);
    }
  });
});
