import {
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import {
  AlterarResponsavelDto,
  CadastrarResponsavelDto,
  FiltroResponsaveisDto,
} from './dto/responsavel.dto';
import { ConfirmacaoDeAlteracaoDeGuarda } from './excecoes/confirmacao-de-alteracao-de-guarda';
import { CpfDeResponsavelJaCadastrado } from './excecoes/cpf-de-responsavel-ja-cadastrado';
import { EmailJaCadastrado } from './excecoes/email-ja-cadastrado';
import { ResponsavelNaoEncontrado } from './excecoes/responsavel-nao-encontrado';
import { UltimoResponsavelDaCrianca } from './excecoes/ultimo-responsavel-da-crianca';
import { ResponsavelService, type ResponsavelDaLista } from './responsavel.service';
import type { ItemPendente } from './tipos';

// Converte as exceções de domínio do cadastro em respostas HTTP (ADR 0015).
function converter(erro: unknown): never {
  if (erro instanceof ResponsavelNaoEncontrado) throw new NotFoundException({ cause: erro });
  if (erro instanceof ConfirmacaoDeAlteracaoDeGuarda) {
    throw new ConflictException(
      { message: erro.message, criancas: erro.criancas },
      { cause: erro },
    );
  }
  if (
    erro instanceof CpfDeResponsavelJaCadastrado ||
    erro instanceof EmailJaCadastrado ||
    erro instanceof UltimoResponsavelDaCrianca
  ) {
    throw new ConflictException(erro.message, { cause: erro });
  }
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-04).
@Perfis('GESTOR')
@Controller('responsaveis')
export class ResponsavelController {
  constructor(private readonly responsaveis: ResponsavelService) {}

  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroResponsaveisDto,
  ): Promise<Pagina<ResponsavelDaLista>> {
    const status = filtro.status === 'TODOS' ? undefined : (filtro.status ?? 'ATIVO');
    return this.responsaveis.listar(
      usuario,
      {
        nome: filtro.nome || undefined,
        cpf: filtro.cpf,
        email: filtro.email || undefined,
        status,
      },
      filtro.pagina ?? 1,
    );
  }

  @Get('opcoes')
  listarOpcoes(@Usuario() usuario: UsuarioAutenticado): Promise<ItemPendente[]> {
    return this.responsaveis.listarOpcoes(usuario);
  }

  @Get(':id')
  async buscar(@Usuario() usuario: UsuarioAutenticado, @Param('id', ParseIntPipe) id: number) {
    try {
      const r = await this.responsaveis.buscar(usuario, id);
      return {
        id: r.id,
        nome: r.nome,
        cpf: r.cpf,
        parentesco: r.parentesco,
        email: r.email,
        telefone: r.telefone,
        status: r.status,
        motivoDesativacao: r.motivoDesativacao,
      };
    } catch (erro) {
      converter(erro);
    }
  }

  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarResponsavelDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.responsaveis.cadastrar(usuario, dados) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: AlterarResponsavelDto,
  ): Promise<void> {
    try {
      await this.responsaveis.alterar(usuario, id, dados);
    } catch (erro) {
      converter(erro);
    }
  }
}
