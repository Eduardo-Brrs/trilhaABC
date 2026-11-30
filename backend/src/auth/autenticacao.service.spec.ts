import { JwtService } from '@nestjs/jwt';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import type { Escola } from '../escolas/escola.entity';
import { EscolaRepositorio } from '../escolas/escola.repositorio';
import type { Usuario } from '../usuarios/usuario.entity';
import { UsuarioRepositorio, type PerfisDoUsuario } from '../usuarios/usuario.repositorio';
import { AutenticacaoService } from './autenticacao.service';
import { AcessoBloqueado } from './excecoes/acesso-bloqueado';
import { CredenciaisInvalidas } from './excecoes/credenciais-invalidas';
import { EscolaDesativada } from './excecoes/escola-desativada';
import { SenhasNaoConferem } from './excecoes/senhas-nao-conferem';
import { SessaoInvalida } from './excecoes/sessao-invalida';
import { TrocaDeSenhaNaoPermitida } from './excecoes/troca-de-senha-nao-permitida';
import { UsuarioDesativado } from './excecoes/usuario-desativado';
import type { Sessao } from './sessao.entity';
import { SessaoRepositorio } from './sessao.repositorio';
import { UsuarioAutenticado } from './usuario-autenticado';

// Falsos: herdam dos mesmos contratos que as implementações TypeORM. O
// service não percebe a diferença, pois depende só das classes abstratas.
class HashFalso extends HashDeSenha {
  async gerar(senha: string): Promise<string> {
    return `hash:${senha}`;
  }
  async comparar(senha: string, hash: string): Promise<boolean> {
    return hash === `hash:${senha}`;
  }
}

class UsuariosFalsos extends UsuarioRepositorio {
  constructor(readonly lista: Usuario[]) {
    super();
  }
  async buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.lista.find((u) => u.email === email) ?? null;
  }
  async buscarPorId(id: number): Promise<Usuario | null> {
    return this.lista.find((u) => u.id === id) ?? null;
  }
  async emailEmUso(email: string): Promise<boolean> {
    return this.lista.some((u) => u.email === email);
  }
  async buscarPerfis(): Promise<PerfisDoUsuario> {
    return { perfis: ['GESTOR'], profissionalId: 10, responsavelId: null };
  }
  async registrarTentativas(id: number, tentativas: number, bloqueadoAte: Date | null) {
    const u = this.lista.find((x) => x.id === id)!;
    u.tentativasFalhas = tentativas;
    u.bloqueadoAte = bloqueadoAte;
  }
  async alterarSenha(id: number, senhaHash: string) {
    const u = this.lista.find((x) => x.id === id)!;
    u.senhaHash = senhaHash;
    u.deveTrocarSenha = false;
  }
}

class EscolasFalsas extends EscolaRepositorio {
  constructor(readonly escola: Partial<Escola>) {
    super();
  }
  async buscarPorId(): Promise<Escola | null> {
    return this.escola as Escola;
  }
}

class SessoesFalsas extends SessaoRepositorio {
  lista: Sessao[] = [];
  async criar(usuarioId: number): Promise<Sessao> {
    const agora = new Date();
    const sessao = {
      id: this.lista.length + 1,
      usuarioId,
      criadaEm: agora,
      ultimoUsoEm: agora,
      revogadaEm: null,
    } as Sessao;
    this.lista.push(sessao);
    return sessao;
  }
  async buscarPorId(id: number): Promise<Sessao | null> {
    return this.lista.find((s) => s.id === id) ?? null;
  }
  async registrarUso(id: number, agora: Date) {
    this.lista.find((s) => s.id === id)!.ultimoUsoEm = agora;
  }
  async revogar(id: number, agora: Date) {
    this.lista.find((s) => s.id === id)!.revogadaEm = agora;
  }
  async revogarTodasDoUsuario(usuarioId: number, agora: Date, exceto?: number) {
    this.lista
      .filter((s) => s.usuarioId === usuarioId && s.id !== exceto && !s.revogadaEm)
      .forEach((s) => (s.revogadaEm = agora));
  }
}

function novoUsuario(dados: Partial<Usuario> = {}): Usuario {
  return {
    id: 1,
    escolaId: 1,
    nome: 'Rosa Melo',
    email: 'rosa@escola.br',
    telefone: '(82) 99999-0000',
    senhaHash: 'hash:certa123',
    deveTrocarSenha: false,
    tentativasFalhas: 0,
    bloqueadoAte: null,
    status: 'ATIVO',
    criadoEm: new Date(),
    ...dados,
  };
}

const MINUTO = 60_000;

describe('AutenticacaoService', () => {
  let usuarios: UsuariosFalsos;
  let escolas: EscolasFalsas;
  let sessoes: SessoesFalsas;
  let service: AutenticacaoService;

  function montar(usuario: Usuario, escola: Partial<Escola> = { status: 'ATIVA' }): void {
    usuarios = new UsuariosFalsos([usuario]);
    escolas = new EscolasFalsas(escola);
    sessoes = new SessoesFalsas();
    service = new AutenticacaoService(
      usuarios,
      escolas,
      sessoes,
      new HashFalso(),
      new JwtService({ secret: 'teste' }),
    );
  }

  beforeEach(() => {
    // Só o relógio é falso: o JWT usa setImmediate internamente.
    jest.useFakeTimers({
      now: new Date('2026-11-30T12:00:00Z'),
      doNotFake: ['nextTick', 'setImmediate', 'setTimeout', 'queueMicrotask'],
    });
    montar(novoUsuario());
  });

  afterEach(() => jest.useRealTimers());

  describe('entrar', () => {
    it('com e-mail e senha certos devolve o token e o usuário com os perfis e zera a contagem', async () => {
      montar(novoUsuario({ tentativasFalhas: 3 }));
      const { token, usuario } = await service.entrar('rosa@escola.br', 'certa123');
      expect(token).toEqual(expect.any(String));
      expect(usuario.perfis).toEqual(['GESTOR']);
      expect(usuarios.lista[0].tentativasFalhas).toBe(0);
      expect(sessoes.lista).toHaveLength(1);
    });

    it('com e-mail inexistente lança CredenciaisInvalidas', async () => {
      await expect(service.entrar('outro@escola.br', 'certa123')).rejects.toThrow(
        CredenciaisInvalidas,
      );
    });

    it('com senha errada lança CredenciaisInvalidas e soma 1 na contagem', async () => {
      await expect(service.entrar('rosa@escola.br', 'errada1')).rejects.toThrow(
        CredenciaisInvalidas,
      );
      expect(usuarios.lista[0].tentativasFalhas).toBe(1);
    });

    it('a quinta tentativa errada seguida grava o bloqueio de 15 minutos e lança AcessoBloqueado', async () => {
      for (let i = 0; i < 4; i++) {
        await expect(service.entrar('rosa@escola.br', 'errada1')).rejects.toThrow(
          CredenciaisInvalidas,
        );
      }
      await expect(service.entrar('rosa@escola.br', 'errada1')).rejects.toThrow(AcessoBloqueado);
      expect(usuarios.lista[0].bloqueadoAte).toEqual(new Date(Date.now() + 15 * MINUTO));
    });

    it('durante o bloqueio, até a senha certa lança AcessoBloqueado', async () => {
      montar(novoUsuario({ tentativasFalhas: 5, bloqueadoAte: new Date(Date.now() + MINUTO) }));
      await expect(service.entrar('rosa@escola.br', 'certa123')).rejects.toThrow(AcessoBloqueado);
    });

    it('passados os 15 minutos, a contagem recomeça: uma senha errada lança CredenciaisInvalidas, e a certa entra', async () => {
      montar(novoUsuario({ tentativasFalhas: 5, bloqueadoAte: new Date(Date.now() - MINUTO) }));
      await expect(service.entrar('rosa@escola.br', 'errada1')).rejects.toThrow(
        CredenciaisInvalidas,
      );
      expect(usuarios.lista[0].tentativasFalhas).toBe(1);
      expect(usuarios.lista[0].bloqueadoAte).toBeNull();
      await expect(service.entrar('rosa@escola.br', 'certa123')).resolves.toBeDefined();
    });

    it('usuário desativado com a senha certa lança UsuarioDesativado, e com a errada, CredenciaisInvalidas', async () => {
      montar(novoUsuario({ status: 'DESATIVADO' }));
      await expect(service.entrar('rosa@escola.br', 'certa123')).rejects.toThrow(UsuarioDesativado);
      await expect(service.entrar('rosa@escola.br', 'errada1')).rejects.toThrow(
        CredenciaisInvalidas,
      );
    });

    it('escola desativada com a senha certa lança EscolaDesativada', async () => {
      montar(novoUsuario(), { status: 'DESATIVADA' });
      await expect(service.entrar('rosa@escola.br', 'certa123')).rejects.toThrow(EscolaDesativada);
    });
  });

  describe('validarSessao', () => {
    it('lança SessaoInvalida para sessão inexistente, revogada ou sem uso há mais de 30 minutos', async () => {
      await expect(service.validarSessao(99)).rejects.toThrow(SessaoInvalida);

      const revogada = await sessoes.criar(1);
      revogada.revogadaEm = new Date();
      await expect(service.validarSessao(revogada.id)).rejects.toThrow(SessaoInvalida);

      const antiga = await sessoes.criar(1);
      antiga.ultimoUsoEm = new Date(Date.now() - 31 * MINUTO);
      await expect(service.validarSessao(antiga.id)).rejects.toThrow(SessaoInvalida);
    });

    it('registra o uso da sessão válida', async () => {
      const sessao = await sessoes.criar(1);
      sessao.ultimoUsoEm = new Date(Date.now() - 29 * MINUTO);
      const usuario = await service.validarSessao(sessao.id);
      expect(usuario).toBeInstanceOf(UsuarioAutenticado);
      expect(sessao.ultimoUsoEm).toEqual(new Date());
    });

    it('revoga a sessão e lança SessaoInvalida quando o usuário ou a escola foram desativados', async () => {
      montar(novoUsuario({ status: 'DESATIVADO' }));
      const deUsuario = await sessoes.criar(1);
      await expect(service.validarSessao(deUsuario.id)).rejects.toThrow(SessaoInvalida);
      expect(deUsuario.revogadaEm).not.toBeNull();

      montar(novoUsuario(), { status: 'DESATIVADA' });
      const deEscola = await sessoes.criar(1);
      await expect(service.validarSessao(deEscola.id)).rejects.toThrow(SessaoInvalida);
      expect(deEscola.revogadaEm).not.toBeNull();
    });
  });

  describe('trocarSenhaInicial', () => {
    function autenticado(deveTrocarSenha: boolean): UsuarioAutenticado {
      return new UsuarioAutenticado({
        id: 1,
        escolaId: 1,
        nome: 'Rosa Melo',
        deveTrocarSenha,
        perfis: ['GESTOR'],
        profissionalId: 10,
        responsavelId: null,
      });
    }

    it('grava o hash, desliga deve_trocar_senha e revoga as outras sessões, mantendo a atual', async () => {
      montar(novoUsuario({ deveTrocarSenha: true }));
      const atual = await sessoes.criar(1);
      const outra = await sessoes.criar(1);
      await service.trocarSenhaInicial(autenticado(true), atual.id, 'nova1234', 'nova1234');
      expect(usuarios.lista[0].senhaHash).toBe('hash:nova1234');
      expect(usuarios.lista[0].deveTrocarSenha).toBe(false);
      expect(atual.revogadaEm).toBeNull();
      expect(outra.revogadaEm).not.toBeNull();
    });

    it('lança SenhasNaoConferem com a confirmação diferente e TrocaDeSenhaNaoPermitida para quem não está com senha provisória', async () => {
      await expect(
        service.trocarSenhaInicial(autenticado(true), 1, 'nova1234', 'outra123'),
      ).rejects.toThrow(SenhasNaoConferem);
      await expect(
        service.trocarSenhaInicial(autenticado(false), 1, 'nova1234', 'nova1234'),
      ).rejects.toThrow(TrocaDeSenhaNaoPermitida);
    });
  });
});
