import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { CookieOptions, Response } from 'express';
import { AutenticacaoService } from './autenticacao.service';
import { LiberadoNaTrocaDeSenha } from './decorators/liberado-na-troca-de-senha.decorator';
import { Publico } from './decorators/publico.decorator';
import { Usuario, type RequisicaoAutenticada } from './decorators/usuario.decorator';
import { EntrarDto } from './dto/entrar.dto';
import { TrocarSenhaInicialDto } from './dto/trocar-senha-inicial.dto';
import { AcessoBloqueado } from './excecoes/acesso-bloqueado';
import { CredenciaisInvalidas } from './excecoes/credenciais-invalidas';
import { EscolaDesativada } from './excecoes/escola-desativada';
import { SenhasNaoConferem } from './excecoes/senhas-nao-conferem';
import { TrocaDeSenhaNaoPermitida } from './excecoes/troca-de-senha-nao-permitida';
import { UsuarioDesativado } from './excecoes/usuario-desativado';
import { COOKIE_SESSAO } from './guards/sessao.guard';
import type { Perfil } from './perfil';
import type { UsuarioAutenticado } from './usuario-autenticado';

interface UsuarioDaResposta {
  nome: string;
  perfis: Perfil[];
  deveTrocarSenha: boolean;
}

// Cookie da sessão (ADR 0007): httpOnly, SameSite=Strict, sem Max-Age (o
// navegador o apaga ao fechar) e secure fora do desenvolvimento e dos testes.
function opcoesDoCookie(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}

function paraResposta(usuario: UsuarioAutenticado): UsuarioDaResposta {
  return { nome: usuario.nome, perfis: usuario.perfis, deveTrocarSenha: usuario.deveTrocarSenha };
}

// Recebe a requisição, chama o service e devolve a resposta. Converte as
// exceções de domínio em exceções HTTP, preservando a causa (ADR 0015).
@Controller('auth')
export class AutenticacaoController {
  constructor(private readonly autenticacao: AutenticacaoService) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  async entrar(
    @Body() dados: EntrarDto,
    @Res({ passthrough: true }) resposta: Response,
  ): Promise<UsuarioDaResposta> {
    try {
      const { token, usuario } = await this.autenticacao.entrar(dados.email, dados.senha);
      resposta.cookie(COOKIE_SESSAO, token, opcoesDoCookie());
      return paraResposta(usuario);
    } catch (erro) {
      if (erro instanceof CredenciaisInvalidas) {
        throw new UnauthorizedException(erro.message, { cause: erro });
      }
      if (
        erro instanceof AcessoBloqueado ||
        erro instanceof UsuarioDesativado ||
        erro instanceof EscolaDesativada
      ) {
        throw new ForbiddenException(erro.message, { cause: erro });
      }
      throw erro;
    }
  }

  @LiberadoNaTrocaDeSenha()
  @Post('logout')
  @HttpCode(204)
  async sair(
    @Req() requisicao: RequisicaoAutenticada,
    @Res({ passthrough: true }) resposta: Response,
  ): Promise<void> {
    await this.autenticacao.sair(requisicao.sessaoId);
    resposta.clearCookie(COOKIE_SESSAO, opcoesDoCookie());
  }

  @LiberadoNaTrocaDeSenha()
  @Get('eu')
  eu(@Usuario() usuario: UsuarioAutenticado): UsuarioDaResposta {
    return paraResposta(usuario);
  }

  @LiberadoNaTrocaDeSenha()
  @Post('trocar-senha-inicial')
  @HttpCode(204)
  async trocarSenhaInicial(
    @Req() requisicao: RequisicaoAutenticada,
    @Body() dados: TrocarSenhaInicialDto,
  ): Promise<void> {
    try {
      await this.autenticacao.trocarSenhaInicial(
        requisicao.usuario,
        requisicao.sessaoId,
        dados.novaSenha,
        dados.confirmacao,
      );
    } catch (erro) {
      if (erro instanceof SenhasNaoConferem) {
        throw new BadRequestException(erro.message, { cause: erro });
      }
      if (erro instanceof TrocaDeSenhaNaoPermitida) {
        throw new ForbiddenException(erro.message, { cause: erro });
      }
      throw erro;
    }
  }
}
