import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { CAMPO_INCORRETO } from '../compartilhado/validacao/mensagens';
import { AcompanhamentoService, type AcompanhamentoDaCrianca } from './acompanhamento.service';
import { FiltroAcompanhamentoDto } from './dto/acompanhamento.dto';

// Recebe a requisição, chama o service e devolve a resposta (RF-10).
@Perfis('GESTOR', 'PROFESSOR', 'CUIDADOR')
@Controller('acompanhamento')
export class AcompanhamentoController {
  constructor(private readonly acompanhamento: AcompanhamentoService) {}

  @Get('criancas')
  listarCriancas(@Usuario() usuario: UsuarioAutenticado) {
    return this.acompanhamento.listarCriancas(usuario);
  }

  @Get('criancas/:criancaId')
  async daCrianca(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('criancaId', ParseIntPipe) criancaId: number,
    @Query() filtro: FiltroAcompanhamentoDto,
  ): Promise<AcompanhamentoDaCrianca> {
    // O fim do período não pode ser anterior ao início (formato do pedido).
    if (filtro.inicio && filtro.fim && filtro.fim < filtro.inicio) {
      throw new BadRequestException(CAMPO_INCORRETO);
    }
    try {
      return await this.acompanhamento.daCrianca(usuario, criancaId, filtro);
    } catch (erro) {
      // Converte a exceção de domínio em HTTP (ADR 0015).
      if (erro instanceof CriancaNaoEncontrada) throw new NotFoundException({ cause: erro });
      throw erro;
    }
  }
}
