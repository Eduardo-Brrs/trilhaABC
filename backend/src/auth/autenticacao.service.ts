import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { EscolaRepositorio } from '../escolas/escola.repositorio';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import type { Usuario } from '../usuarios/usuario.entity';
import { UsuarioRepositorio } from '../usuarios/usuario.repositorio';
import { AcessoBloqueado } from './excecoes/acesso-bloqueado';
import { CredenciaisInvalidas } from './excecoes/credenciais-invalidas';
import { EscolaDesativada } from './excecoes/escola-desativada';
import { SenhasNaoConferem } from './excecoes/senhas-nao-conferem';
import { SessaoInvalida } from './excecoes/sessao-invalida';
import { TrocaDeSenhaNaoPermitida } from './excecoes/troca-de-senha-nao-permitida';
import { UsuarioDesativado } from './excecoes/usuario-desativado';
import { SessaoRepositorio } from './sessao.repositorio';
import { UsuarioAutenticado } from './usuario-autenticado';

export const MAXIMO_TENTATIVAS = 5;
export const MINUTOS_BLOQUEIO = 15;
export const MINUTOS_INATIVIDADE = 30;

const MINUTO_EM_MS = 60_000;

export interface ResultadoDoLogin {
  token: string;
  usuario: UsuarioAutenticado;
}

/** Conteúdo do JWT: apenas o id da sessão (ADR 0007). */
export interface ConteudoDoToken {
  sid: number;
}

// Regras do login, da sessão e da troca da senha provisória (RF-01). Não
// conhece HTTP: recebe dados simples e lança exceções de domínio. Depende
// apenas de contratos (classes abstratas), injetados pelo NestJS.
@Injectable()
export class AutenticacaoService {
  constructor(
    private readonly usuarios: UsuarioRepositorio,
    private readonly escolas: EscolaRepositorio,
    private readonly sessoes: SessaoRepositorio,
    private readonly hash: HashDeSenha,
    private readonly jwt: JwtService,
  ) {}

  async entrar(email: string, senha: string): Promise<ResultadoDoLogin> {
    const agora = new Date();

    // 1. E-mail inexistente.
    const usuario = await this.usuarios.buscarPorEmail(email);
    if (!usuario) throw new CredenciaisInvalidas();

    // 2. Bloqueio ainda valendo: nem a senha certa entra (RF-01.3).
    if (usuario.bloqueadoAte && usuario.bloqueadoAte > agora) throw new AcessoBloqueado();

    // 3. O bloqueio terminou: a contagem volta a zero antes de conferir a senha.
    let tentativas = usuario.bloqueadoAte ? 0 : usuario.tentativasFalhas;

    // 4. Senha errada: soma a tentativa e, na quinta seguida, bloqueia.
    if (!(await this.hash.comparar(senha, usuario.senhaHash))) {
      tentativas += 1;
      if (tentativas >= MAXIMO_TENTATIVAS) {
        const bloqueadoAte = new Date(agora.getTime() + MINUTOS_BLOQUEIO * MINUTO_EM_MS);
        await this.usuarios.registrarTentativas(usuario.id, tentativas, bloqueadoAte);
        throw new AcessoBloqueado();
      }
      await this.usuarios.registrarTentativas(usuario.id, tentativas, null);
      throw new CredenciaisInvalidas();
    }

    // 5. Com a senha certa, usuário ou escola desativados (RF-01.4). Só aqui,
    // para não revelar a quem não sabe a senha que o e-mail existe.
    if (usuario.status === 'DESATIVADO') throw new UsuarioDesativado();
    const escola = await this.escolas.buscarPorId(usuario.escolaId);
    if (!escola || escola.status === 'DESATIVADA') throw new EscolaDesativada();

    // 6. Tudo certo: zera a contagem, cria a sessão e gera o token.
    await this.usuarios.registrarTentativas(usuario.id, 0, null);
    const sessao = await this.sessoes.criar(usuario.id);
    const conteudo: ConteudoDoToken = { sid: sessao.id };
    const token = await this.jwt.signAsync(conteudo);
    return { token, usuario: await this.montarUsuario(usuario) };
  }

  /** Logout: revoga a sessão (RF-01.5). */
  async sair(sessaoId: number): Promise<void> {
    await this.sessoes.revogar(sessaoId, new Date());
  }

  /** Lê o id da sessão de dentro do token, ou lança SessaoInvalida. */
  async lerToken(token: string): Promise<number> {
    try {
      const conteudo = await this.jwt.verifyAsync<ConteudoDoToken>(token);
      if (typeof conteudo.sid !== 'number') throw new SessaoInvalida();
      return conteudo.sid;
    } catch {
      throw new SessaoInvalida();
    }
  }

  /** Usado pelo Guard a cada requisição (RF-01.6 e RF-01.7). */
  async validarSessao(sessaoId: number): Promise<UsuarioAutenticado> {
    const agora = new Date();
    const sessao = await this.sessoes.buscarPorId(sessaoId);
    if (!sessao || sessao.revogadaEm) throw new SessaoInvalida();

    const limite = agora.getTime() - MINUTOS_INATIVIDADE * MINUTO_EM_MS;
    if (sessao.ultimoUsoEm.getTime() < limite) throw new SessaoInvalida();

    const usuario = await this.usuarios.buscarPorId(sessao.usuarioId);
    const escola = usuario ? await this.escolas.buscarPorId(usuario.escolaId) : null;
    if (!usuario || usuario.status === 'DESATIVADO' || !escola || escola.status === 'DESATIVADA') {
      await this.sessoes.revogar(sessao.id, agora);
      throw new SessaoInvalida();
    }

    await this.sessoes.registrarUso(sessao.id, agora);
    return this.montarUsuario(usuario);
  }

  /** Troca da senha provisória no primeiro login (RF-01.9). */
  async trocarSenhaInicial(
    usuario: UsuarioAutenticado,
    sessaoId: number,
    novaSenha: string,
    confirmacao: string,
  ): Promise<void> {
    if (!usuario.deveTrocarSenha) throw new TrocaDeSenhaNaoPermitida();
    if (novaSenha !== confirmacao) throw new SenhasNaoConferem();

    await this.usuarios.alterarSenha(usuario.id, await this.hash.gerar(novaSenha));
    await this.sessoes.revogarTodasDoUsuario(usuario.id, new Date(), sessaoId);
  }

  private async montarUsuario(usuario: Usuario): Promise<UsuarioAutenticado> {
    const { perfis, profissionalId, responsavelId } = await this.usuarios.buscarPerfis(usuario.id);
    return new UsuarioAutenticado({
      id: usuario.id,
      escolaId: usuario.escolaId,
      nome: usuario.nome,
      deveTrocarSenha: usuario.deveTrocarSenha,
      perfis,
      profissionalId,
      responsavelId,
    });
  }
}
