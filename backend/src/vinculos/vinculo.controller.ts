import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { ErroDeDominio } from '../compartilhado/erros/erro-de-dominio';
import { FiltroCatalogoDto, VincularAtividadesDto } from './dto/vinculo.dto';
import { VinculoJaRealizado } from './excecoes/vinculo-ja-realizado';
import { VinculoNaoEncontrado } from './excecoes/vinculo-nao-encontrado';
import { VinculoService, type Painel } from './vinculo.service';

// Converte as exceções de domínio da vinculação em HTTP (ADR 0015). As demais
// exceções são de validação do pedido (400).
function converter(erro: unknown): never {
  if (erro instanceof CriancaNaoEncontrada || erro instanceof VinculoNaoEncontrado) {
    throw new NotFoundException({ cause: erro });
  }
  if (erro instanceof VinculoJaRealizado)
    throw new ConflictException(erro.message, { cause: erro });
  if (erro instanceof ErroDeDominio) throw new BadRequestException(erro.message, { cause: erro });
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-08).
@Perfis('CUIDADOR')
@Controller('vinculos')
export class VinculoController {
  constructor(private readonly vinculos: VinculoService) {}

  @Get('criancas')
  listarCriancas(@Usuario() usuario: UsuarioAutenticado) {
    return this.vinculos.listarCriancas(usuario);
  }

  @Get('criancas/:criancaId')
  async painel(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Query() filtro: FiltroCatalogoDto,
  ): Promise<Painel> {
    try {
      return await this.vinculos.painel(usuario, criancaId, filtro);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post('criancas/:criancaId')
  async vincular(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Body() dados: VincularAtividadesDto,
  ): Promise<void> {
    try {
      await this.vinculos.vincular(
        usuario,
        criancaId,
        dados.atividades,
        dados.conteudoTurmaId ?? null,
      );
    } catch (erro) {
      converter(erro);
    }
  }

  @Delete(':id')
  @HttpCode(204)
  async remover(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    try {
      await this.vinculos.remover(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }
}
