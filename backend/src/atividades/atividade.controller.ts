import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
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
import { ErroDeDominio } from '../compartilhado/erros/erro-de-dominio';
import type { Pagina } from '../compartilhado/pagina';
import {
  AtividadeService,
  type AtividadeParaLista,
  type AtividadeParaTela,
} from './atividade.service';
import {
  AlterarAtividadeDto,
  CadastrarAtividadeDto,
  FiltroAtividadesDto,
} from './dto/atividade.dto';
import { AtividadeDeOutroAutor } from './excecoes/atividade-de-outro-autor';
import { AtividadeNaoEncontrada } from './excecoes/atividade-nao-encontrada';
import type { DadosDaAtividade, Opcao } from './tipos';

// Converte as exceções de domínio do catálogo em HTTP (ADR 0015). As demais
// exceções do módulo são de validação do pedido (400).
function converter(erro: unknown): never {
  if (erro instanceof AtividadeNaoEncontrada) throw new NotFoundException({ cause: erro });
  if (erro instanceof AtividadeDeOutroAutor) {
    throw new ForbiddenException(erro.message, { cause: erro });
  }
  if (erro instanceof ErroDeDominio) throw new BadRequestException(erro.message, { cause: erro });
  throw erro;
}

function paraDados(dto: CadastrarAtividadeDto): DadosDaAtividade {
  return {
    titulo: dto.titulo,
    conteudoId: dto.conteudoId,
    formato: dto.formato,
    enunciado: dto.enunciado,
    texto: dto.texto || null,
    linkVideo: dto.linkVideo || null,
    questoes: dto.questoes ?? [],
    duracaoMinutos: dto.duracaoMinutos,
    orientacoes: dto.orientacoes || null,
    visibilidade: dto.visibilidade,
    criancaId: dto.criancaId ?? null,
  };
}

// Recebe a requisição, chama o service e devolve a resposta (RF-06).
@Perfis('CUIDADOR')
@Controller('atividades')
export class AtividadeController {
  constructor(private readonly atividades: AtividadeService) {}

  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroAtividadesDto,
  ): Promise<Pagina<AtividadeParaLista>> {
    const status = filtro.status === 'TODAS' ? undefined : (filtro.status ?? 'ATIVA');
    return this.atividades.listar(
      usuario,
      {
        titulo: filtro.titulo || undefined,
        conteudoId: filtro.conteudoId,
        formato: filtro.formato,
        status,
      },
      filtro.pagina ?? 1,
    );
  }

  @Get('opcoes')
  listarOpcoes(
    @Usuario() usuario: UsuarioAutenticado,
  ): Promise<{ conteudos: Opcao[]; criancas: Opcao[] }> {
    return this.atividades.listarOpcoes(usuario);
  }

  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<AtividadeParaTela> {
    try {
      return await this.atividades.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarAtividadeDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.atividades.cadastrar(usuario, paraDados(dados)) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: AlterarAtividadeDto,
  ): Promise<void> {
    try {
      await this.atividades.alterar(usuario, id, { ...paraDados(dados), status: dados.status });
    } catch (erro) {
      converter(erro);
    }
  }
}
