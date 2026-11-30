import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import { SessaoRepositorio } from '../auth/sessao.repositorio';
import { EmailJaCadastrado } from './excecoes/email-ja-cadastrado';
import type { Acesso, StatusUsuario } from './tipos';
import { UsuarioRepositorio } from './usuario.repositorio';

// Base abstrata do cadastro de profissional e do de responsável (Spec 0004 e
// Spec 0006). Herança com reuso: o que é comum aos dois cadastros de usuário
// fica aqui, e cada subclasse acrescenta só o que é dela. Os métodos são
// protegidos: só as subclasses os usam.
export abstract class CadastroDeUsuarioService {
  protected constructor(
    protected readonly usuarios: UsuarioRepositorio,
    protected readonly sessoes: SessaoRepositorio,
    protected readonly hash: HashDeSenha,
  ) {}

  /** RG06: e-mail único em todo o sistema. */
  protected async garantirEmailLivre(email: string, excetoUsuarioId?: number): Promise<void> {
    if (await this.usuarios.emailEmUso(email, excetoUsuarioId)) throw new EmailJaCadastrado();
  }

  protected gerarHashDaSenha(senha: string): Promise<string> {
    return this.hash.gerar(senha);
  }

  /** Revoga todas as sessões do usuário (RF-01.7). */
  protected async encerrarSessoes(usuarioId: number): Promise<void> {
    await this.sessoes.revogarTodasDoUsuario(usuarioId, new Date());
  }

  protected calcularAcesso(status: StatusUsuario, deveTrocarSenha: boolean): Acesso {
    if (status === 'DESATIVADO') return 'DESATIVADO';
    return deveTrocarSenha ? 'PRIMEIRO_ACESSO_PENDENTE' : 'ATIVO';
  }

  /** CPF parcialmente oculto: ***.222.333-** */
  protected ocultarCpf(cpf: string): string {
    return `***.${cpf.slice(3, 6)}.${cpf.slice(6, 9)}-**`;
  }
}
