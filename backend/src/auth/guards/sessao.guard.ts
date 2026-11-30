import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AutenticacaoService } from '../autenticacao.service';
import { CHAVE_LIBERADO_NA_TROCA } from '../decorators/liberado-na-troca-de-senha.decorator';
import { CHAVE_PUBLICO } from '../decorators/publico.decorator';
import type { RequisicaoAutenticada } from '../decorators/usuario.decorator';
import { SessaoInvalida } from '../excecoes/sessao-invalida';
import { TrocaDeSenhaObrigatoria } from '../excecoes/troca-de-senha-obrigatoria';

export const COOKIE_SESSAO = 'sessao';

// Primeiro Guard global (ADR 0011): confere a sessão de toda rota que não for
// @Publico() e coloca o UsuarioAutenticado na requisição. As regras ficam no
// AutenticacaoService; aqui só se converte o resultado em HTTP (ADR 0015).
@Injectable()
export class SessaoGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly autenticacao: AutenticacaoService,
  ) {}

  async canActivate(contexto: ExecutionContext): Promise<boolean> {
    if (this.marcada(contexto, CHAVE_PUBLICO)) return true;

    const requisicao = contexto.switchToHttp().getRequest<RequisicaoAutenticada>();
    const cookies = requisicao.cookies as Record<string, string | undefined> | undefined;
    const token = cookies?.[COOKIE_SESSAO];

    try {
      if (!token) throw new SessaoInvalida();
      const sessaoId = await this.autenticacao.lerToken(token);
      const usuario = await this.autenticacao.validarSessao(sessaoId);
      if (usuario.deveTrocarSenha && !this.marcada(contexto, CHAVE_LIBERADO_NA_TROCA)) {
        throw new TrocaDeSenhaObrigatoria();
      }
      requisicao.usuario = usuario;
      requisicao.sessaoId = sessaoId;
      return true;
    } catch (erro) {
      if (erro instanceof SessaoInvalida) {
        throw new UnauthorizedException(erro.message, { cause: erro });
      }
      if (erro instanceof TrocaDeSenhaObrigatoria) {
        throw new ForbiddenException(erro.message, { cause: erro });
      }
      throw erro;
    }
  }

  private marcada(contexto: ExecutionContext, chave: string): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(chave, [
        contexto.getHandler(),
        contexto.getClass(),
      ]) === true
    );
  }
}
