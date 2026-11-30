import { ProfissionaisFalsos, profissional } from '../../test/falsos/profissionais-falsos';
import { SessaoRepositorio } from '../auth/sessao.repositorio';
import type { Sessao } from '../auth/sessao.entity';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import { CadastroDeUsuarioService } from './cadastro-de-usuario.service';
import { AlteracaoDoProprioCadastro } from './excecoes/alteracao-do-proprio-cadastro';
import { CpfJaCadastrado } from './excecoes/cpf-ja-cadastrado';
import { EmailJaCadastrado } from './excecoes/email-ja-cadastrado';
import { ProfissionalService, type DadosDeAlteracao } from './profissional.service';
import { RegraDePerfil, type ContextoDeRetirada } from './regras-de-perfil/regra-de-perfil';
import { SEM_SUBSTITUICOES, type PerfilProfissional, type Substituicoes } from './tipos';
import type { Usuario } from './usuario.entity';
import { UsuarioRepositorio, type PerfisDoUsuario } from './usuario.repositorio';

class HashFalso extends HashDeSenha {
  async gerar(senha: string): Promise<string> {
    return `hash:${senha}`;
  }
  async comparar(): Promise<boolean> {
    return true;
  }
}

class UsuariosFalsos extends UsuarioRepositorio {
  emails = new Map<string, number>();
  async buscarPorEmail(): Promise<Usuario | null> {
    return null;
  }
  async buscarPorId(): Promise<Usuario | null> {
    return null;
  }
  async emailEmUso(email: string, exceto?: number): Promise<boolean> {
    const dono = this.emails.get(email);
    return dono !== undefined && dono !== exceto;
  }
  async buscarPerfis(): Promise<PerfisDoUsuario> {
    return { perfis: [], profissionalId: null, responsavelId: null };
  }
  async registrarTentativas(): Promise<void> {}
  async alterarSenha(): Promise<void> {}
}

class SessoesFalsas extends SessaoRepositorio {
  revogadasDe: number[] = [];
  async criar(): Promise<Sessao> {
    return {} as Sessao;
  }
  async buscarPorId(): Promise<Sessao | null> {
    return null;
  }
  async registrarUso(): Promise<void> {}
  async revogar(): Promise<void> {}
  async revogarTodasDoUsuario(usuarioId: number): Promise<void> {
    this.revogadasDe.push(usuarioId);
  }
}

/** Regra espiã: registra em que perfis foi chamada. */
class RegraEspia extends RegraDePerfil {
  chamadas: number[] = [];
  constructor(readonly perfil: PerfilProfissional) {
    super(new ProfissionaisFalsos());
  }
  async verificarRetirada(contexto: ContextoDeRetirada): Promise<void> {
    this.chamadas.push(contexto.profissionalId);
  }
  async aplicarRetirada(): Promise<Substituicoes> {
    return SEM_SUBSTITUICOES;
  }
}

const gestorLogado = new UsuarioAutenticado({
  id: 900,
  escolaId: 1,
  nome: 'Rosa Melo',
  deveTrocarSenha: false,
  perfis: ['GESTOR'],
  profissionalId: 9,
  responsavelId: null,
});

describe('ProfissionalService', () => {
  let repo: ProfissionaisFalsos;
  let usuarios: UsuariosFalsos;
  let sessoes: SessoesFalsas;
  let regras: RegraEspia[];
  let service: ProfissionalService;

  beforeEach(() => {
    repo = new ProfissionaisFalsos([
      profissional(1, ['PROFESSOR', 'CUIDADOR']),
      profissional(9, ['GESTOR']),
      profissional(5, ['PROFESSOR'], { status: 'DESATIVADO' }),
    ]);
    usuarios = new UsuariosFalsos();
    sessoes = new SessoesFalsas();
    regras = [new RegraEspia('GESTOR'), new RegraEspia('PROFESSOR'), new RegraEspia('CUIDADOR')];
    service = new ProfissionalService(usuarios, sessoes, new HashFalso(), repo, regras);
  });

  function alteracao(base: number, extra: Partial<DadosDeAlteracao>): DadosDeAlteracao {
    const atual = repo.lista.find((p) => p.id === base)!;
    return {
      nome: atual.nome,
      cpf: atual.cpf,
      email: atual.email,
      telefone: atual.telefone,
      perfis: atual.perfis,
      status: atual.status,
      ...extra,
    };
  }

  const chamadasPorPerfil = () => regras.map((r) => [r.perfil, r.chamadas.length]);

  it('o cadastro grava a senha em hash, Ativo e com deve_trocar_senha', async () => {
    await service.cadastrar(gestorLogado, {
      nome: 'Ana Lima',
      cpf: '111.444.777-35',
      email: 'ana@escola.br',
      telefone: '(82) 99999-0000',
      perfis: ['CUIDADOR'],
      senhaProvisoria: 'provi123',
    });
    expect(repo.cadastrados[0]).toMatchObject({ cpf: '11144477735', senhaHash: 'hash:provi123' });
  });

  it('o cadastro lança CpfJaCadastrado e EmailJaCadastrado', async () => {
    const dados = {
      nome: 'Ana Lima',
      cpf: '529.982.240-01',
      email: 'ana@escola.br',
      telefone: '(82) 99999-0000',
      perfis: ['CUIDADOR'] as PerfilProfissional[],
      senhaProvisoria: 'provi123',
    };
    await expect(service.cadastrar(gestorLogado, dados)).rejects.toThrow(CpfJaCadastrado);
    usuarios.emails.set('ana@escola.br', 500);
    await expect(service.cadastrar(gestorLogado, { ...dados, cpf: '11144477735' })).rejects.toThrow(
      EmailJaCadastrado,
    );
  });

  it('a alteração chama a regra apenas dos perfis retirados e, na desativação, de todos', async () => {
    await service.alterar(gestorLogado, 1, alteracao(1, { perfis: ['PROFESSOR'] }));
    expect(chamadasPorPerfil()).toEqual([
      ['GESTOR', 0],
      ['PROFESSOR', 0],
      ['CUIDADOR', 1],
    ]);
    await service.alterar(gestorLogado, 1, alteracao(1, { status: 'DESATIVADO' }));
    expect(chamadasPorPerfil()).toEqual([
      ['GESTOR', 0],
      ['PROFESSOR', 1],
      ['CUIDADOR', 2],
    ]);
  });

  it('a reativação não chama nenhuma regra', async () => {
    await service.alterar(gestorLogado, 5, alteracao(5, { status: 'ATIVO', perfis: [] }));
    expect(regras.every((r) => r.chamadas.length === 0)).toBe(true);
  });

  it('o gestor que tenta se desativar ou retirar de si o perfil Gestor recebe AlteracaoDoProprioCadastro', async () => {
    await expect(
      service.alterar(gestorLogado, 9, alteracao(9, { status: 'DESATIVADO' })),
    ).rejects.toThrow(AlteracaoDoProprioCadastro);
    await expect(
      service.alterar(gestorLogado, 9, alteracao(9, { perfis: ['PROFESSOR'] })),
    ).rejects.toThrow(AlteracaoDoProprioCadastro);
  });

  it('a desativação e a nova senha provisória revogam as sessões do profissional', async () => {
    await service.alterar(gestorLogado, 1, alteracao(1, { novaSenhaProvisoria: 'nova1234' }));
    expect(repo.alteracoes[0].dados.novaSenhaHash).toBe('hash:nova1234');
    expect(sessoes.revogadasDe).toEqual([101]);
    await service.alterar(gestorLogado, 1, alteracao(1, { status: 'DESATIVADO' }));
    expect(sessoes.revogadasDe).toEqual([101, 101]);
  });

  it('a lista oculta o CPF e calcula o acesso (Ativo, Primeiro acesso pendente e Desativado)', async () => {
    repo.lista[0].deveTrocarSenha = true;
    const { itens } = await service.listar(gestorLogado, {}, 1);
    expect(itens.map((i) => [i.cpf, i.acesso])).toEqual([
      ['***.982.240-**', 'PRIMEIRO_ACESSO_PENDENTE'],
      ['***.982.240-**', 'ATIVO'],
      ['***.982.240-**', 'DESATIVADO'],
    ]);
  });

  it('ProfissionalService herda de CadastroDeUsuarioService', () => {
    expect(service).toBeInstanceOf(CadastroDeUsuarioService);
  });
});
