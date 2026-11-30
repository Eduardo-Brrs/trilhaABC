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
  Put,
  Query,
} from '@nestjs/common';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { ErroDeDominio } from '../compartilhado/erros/erro-de-dominio';
import type { Pagina } from '../compartilhado/pagina';
import { ConteudoTurmaService } from './conteudo-turma.service';
import { FiltroConteudosTurmaDto, SalvarConteudoTurmaDto } from './dto/conteudo-turma.dto';
import { ConteudoComAtividadesRealizadas } from './excecoes/conteudo-com-atividades-realizadas';
import { ConteudoDaTurmaNaoEncontrado } from './excecoes/conteudo-da-turma-nao-encontrado';
import type { ConteudoTurmaDaLista, Opcao } from './tipos';

// Converte as exceções de domínio do conteúdo da turma em HTTP (ADR 0015). As
// demais exceções do módulo são de validação do pedido (400).
function converter(erro: unknown): never {
  if (erro instanceof ConteudoDaTurmaNaoEncontrado) throw new NotFoundException({ cause: erro });
  if (erro instanceof ConteudoComAtividadesRealizadas) {
    throw new ConflictException(erro.message, { cause: erro });
  }
  if (erro instanceof ErroDeDominio) throw new BadRequestException(erro.message, { cause: erro });
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-07).
@Perfis('PROFESSOR')
@Controller('conteudos-turma')
export class ConteudoTurmaController {
  constructor(private readonly conteudos: ConteudoTurmaService) {}

  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroConteudosTurmaDto,
  ): Promise<Pagina<ConteudoTurmaDaLista>> {
    return this.conteudos.listar(
      usuario,
      { turmaId: filtro.turmaId, conteudoId: filtro.conteudoId, situacao: filtro.situacao },
      filtro.pagina ?? 1,
    );
  }

  @Get('opcoes')
  listarOpcoes(
    @Usuario() usuario: UsuarioAutenticado,
  ): Promise<{ turmas: (Opcao & { anoLetivo: number })[]; conteudos: Opcao[] }> {
    return this.conteudos.listarOpcoes(usuario);
  }

  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ConteudoTurmaDaLista> {
    try {
      return await this.conteudos.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: SalvarConteudoTurmaDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.conteudos.cadastrar(usuario, dados) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: SalvarConteudoTurmaDto,
  ): Promise<void> {
    try {
      await this.conteudos.alterar(usuario, id, dados);
    } catch (erro) {
      converter(erro);
    }
  }

  @Delete(':id')
  @HttpCode(204)
  async excluir(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<void> {
    try {
      await this.conteudos.excluir(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }
}
