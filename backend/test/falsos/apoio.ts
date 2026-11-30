import { SessaoRepositorio } from '../../src/auth/sessao.repositorio';
import type { Sessao } from '../../src/auth/sessao.entity';
import { HashDeSenha } from '../../src/compartilhado/seguranca/hash-de-senha';
import type { Usuario } from '../../src/usuarios/usuario.entity';
import { UsuarioRepositorio, type PerfisDoUsuario } from '../../src/usuarios/usuario.repositorio';

// Falsos de apoio dos services de cadastro de usuário.
export class HashFalso extends HashDeSenha {
  async gerar(senha: string): Promise<string> {
    return `hash:${senha}`;
  }
  async comparar(): Promise<boolean> {
    return true;
  }
}

export class UsuariosFalsos extends UsuarioRepositorio {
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

export class SessoesFalsas extends SessaoRepositorio {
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
