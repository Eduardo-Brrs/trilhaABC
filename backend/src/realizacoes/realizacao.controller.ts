import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import type { Acertos } from '../atividades/tipos';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { ErroDeDominio } from '../compartilhado/erros/erro-de-dominio';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { ConferirAcertosDto, RegistrarRealizacaoDto } from './dto/realizacao.dto';
import { AtividadeNaoDisponivel } from './excecoes/atividade-nao-disponivel';
import { RealizacaoService } from './realizacao.service';
import type { AtividadeNaTela, AtividadePendente } from './tipos';

// Converte as exceções de domínio da realização em HTTP (ADR 0015). As demais
// são de validação do pedido (400).
function converter(erro: unknown): never {
  if (erro instanceof CriancaNaoEncontrada || erro instanceof AtividadeNaoDisponivel) {
    throw new NotFoundException({ cause: erro });
  }
  if (erro instanceof ErroDeDominio) throw new BadRequestException(erro.message, { cause: erro });
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-09).
@Perfis('RESPONSAVEL')
@Controller('realizacoes')
export class RealizacaoController {
  constructor(private readonly realizacoes: RealizacaoService) {}

  @Get('criancas')
  listarCriancas(@Usuario() usuario: UsuarioAutenticado) {
    return this.realizacoes.listarCriancas(usuario);
  }

  @Get('estados')
  listarEstados(@Usuario() usuario: UsuarioAutenticado) {
    return this.realizacoes.listarEstados(usuario);
  }

  @Get('criancas/:criancaId/atividades')
  async listarAtividades(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
  ): Promise<AtividadePendente[]> {
    try {
      return await this.realizacoes.listarAtividades(usuario, criancaId);
    } catch (erro) {
      converter(erro);
    }
  }

  @Get('criancas/:criancaId/atividades/:atividadeId')
  async abrir(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Param('atividadeId', ParseIntPipe) atividadeId: number,
  ): Promise<AtividadeNaTela> {
    try {
      return await this.realizacoes.abrir(usuario, criancaId, atividadeId);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post('criancas/:criancaId/atividades/:atividadeId/acertos')
  @HttpCode(200)
  async conferirAcertos(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Param('atividadeId', ParseIntPipe) atividadeId: number,
    @Body() { respostas }: ConferirAcertosDto,
  ): Promise<Acertos | null> {
    try {
      return await this.realizacoes.conferirAcertos(usuario, criancaId, atividadeId, respostas);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post('criancas/:criancaId/atividades/:atividadeId')
  async registrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Param('atividadeId', ParseIntPipe) atividadeId: number,
    @Body() dados: RegistrarRealizacaoDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.realizacoes.registrar(usuario, criancaId, atividadeId, dados) };
    } catch (erro) {
      converter(erro);
    }
  }
}
