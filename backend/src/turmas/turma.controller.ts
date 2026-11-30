import {
  BadRequestException,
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
import { AlterarTurmaDto, CadastrarTurmaDto, FiltroTurmasDto } from './dto/turma.dto';
import { AnoLetivoInvalido } from './excecoes/ano-letivo-invalido';
import { ProfessorInvalido } from './excecoes/professor-invalido';
import { TurmaComCriancasAtivas } from './excecoes/turma-com-criancas-ativas';
import { TurmaJaCadastrada } from './excecoes/turma-ja-cadastrada';
import { TurmaNaoEncontrada } from './excecoes/turma-nao-encontrada';
import type { TurmaDaLista } from './tipos';
import type { Turma } from './turma.entity';
import { TurmaService } from './turma.service';

// Converte as exceções de domínio do cadastro de turma em HTTP (ADR 0015).
function converter(erro: unknown): never {
  if (erro instanceof TurmaNaoEncontrada) throw new NotFoundException({ cause: erro });
  if (erro instanceof TurmaJaCadastrada || erro instanceof TurmaComCriancasAtivas) {
    throw new ConflictException(erro.message, { cause: erro });
  }
  if (erro instanceof AnoLetivoInvalido || erro instanceof ProfessorInvalido) {
    throw new BadRequestException(erro.message, { cause: erro });
  }
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-03).
@Perfis('GESTOR')
@Controller('turmas')
export class TurmaController {
  constructor(private readonly turmas: TurmaService) {}

  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroTurmasDto,
  ): Promise<Pagina<TurmaDaLista>> {
    const status = filtro.status === 'TODAS' ? undefined : (filtro.status ?? 'ATIVA');
    return this.turmas.listar(
      usuario,
      {
        nome: filtro.nome || undefined,
        professor: filtro.professor || undefined,
        serie: filtro.serie,
        anoLetivo: filtro.anoLetivo,
        status,
      },
      filtro.pagina ?? 1,
    );
  }

  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<Turma> {
    try {
      return await this.turmas.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarTurmaDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.turmas.cadastrar(usuario, dados) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: AlterarTurmaDto,
  ): Promise<void> {
    try {
      await this.turmas.alterar(usuario, id, dados);
    } catch (erro) {
      converter(erro);
    }
  }
}
