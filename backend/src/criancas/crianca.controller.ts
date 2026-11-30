import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Perfis } from '../auth/decorators/perfis.decorator';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import { CriancaService, type OpcoesDoCadastro } from './crianca.service';
import {
  AlterarCriancaDto,
  AlterarNivelDto,
  CadastrarCriancaDto,
  FiltroCriancasDto,
} from './dto/crianca.dto';
import { CriancaNaoEncontrada } from './excecoes/crianca-nao-encontrada';
import { CriancaSemCuidadorAtivo } from './excecoes/crianca-sem-cuidador-ativo';
import { CriancaSemResponsavelAtivo } from './excecoes/crianca-sem-responsavel-ativo';
import { CuidadorInvalido } from './excecoes/cuidador-invalido';
import { IdadeForaDaFaixa } from './excecoes/idade-fora-da-faixa';
import { ResponsavelInvalido } from './excecoes/responsavel-invalido';
import { TurmaInvalida } from './excecoes/turma-invalida';
import type { CriancaDaLista, CriancaDetalhada } from './tipos';

// Converte as exceções de domínio do cadastro de criança em HTTP (ADR 0015).
function converter(erro: unknown): never {
  if (erro instanceof CriancaNaoEncontrada) throw new NotFoundException({ cause: erro });
  if (erro instanceof CriancaSemResponsavelAtivo || erro instanceof CriancaSemCuidadorAtivo) {
    throw new ConflictException(erro.message, { cause: erro });
  }
  if (
    erro instanceof IdadeForaDaFaixa ||
    erro instanceof TurmaInvalida ||
    erro instanceof ResponsavelInvalido ||
    erro instanceof CuidadorInvalido
  ) {
    throw new BadRequestException(erro.message, { cause: erro });
  }
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-05).
@Controller('criancas')
export class CriancaController {
  constructor(private readonly criancas: CriancaService) {}

  @Perfis('GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL')
  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroCriancasDto,
  ): Promise<Pagina<CriancaDaLista>> {
    const status = filtro.status === 'TODOS' ? undefined : (filtro.status ?? 'ATIVO');
    return this.criancas.listar(
      usuario,
      { nome: filtro.nome || undefined, status },
      filtro.pagina ?? 1,
    );
  }

  @Perfis('GESTOR')
  @Get('opcoes')
  listarOpcoes(@Usuario() usuario: UsuarioAutenticado): Promise<OpcoesDoCadastro> {
    return this.criancas.listarOpcoes(usuario);
  }

  @Perfis('GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL')
  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CriancaDetalhada> {
    try {
      return await this.criancas.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }

  @Perfis('GESTOR')
  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarCriancaDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.criancas.cadastrar(usuario, dados) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Perfis('GESTOR')
  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: AlterarCriancaDto,
  ): Promise<void> {
    try {
      await this.criancas.alterar(usuario, id, dados);
    } catch (erro) {
      converter(erro);
    }
  }

  @Perfis('CUIDADOR')
  @Patch(':id/nivel')
  async alterarNivel(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() { nivelAlfabetizacao }: AlterarNivelDto,
  ): Promise<void> {
    try {
      await this.criancas.alterarNivel(usuario, id, nivelAlfabetizacao);
    } catch (erro) {
      converter(erro);
    }
  }
}
