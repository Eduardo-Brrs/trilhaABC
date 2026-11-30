import {
  BadRequestException,
  Body,
  ConflictException,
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
import type { Pagina } from '../compartilhado/pagina';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import {
  AlterarProfissionalDto,
  CadastrarProfissionalDto,
  FiltroProfissionaisDto,
  OpcoesDto,
} from './dto/profissional.dto';
import { AlteracaoDoProprioCadastro } from './excecoes/alteracao-do-proprio-cadastro';
import { CpfJaCadastrado } from './excecoes/cpf-ja-cadastrado';
import { CriancasSemCuidador } from './excecoes/criancas-sem-cuidador';
import { EmailJaCadastrado } from './excecoes/email-ja-cadastrado';
import { ProfessorComTurmasAtivas } from './excecoes/professor-com-turmas-ativas';
import { ProfissionalNaoEncontrado } from './excecoes/profissional-nao-encontrado';
import { SubstitutoInvalido } from './excecoes/substituto-invalido';
import { UltimoGestorAtivo } from './excecoes/ultimo-gestor-ativo';
import {
  ProfissionalService,
  type ProfissionalDaLista,
  type ProfissionalDetalhado,
} from './profissional.service';
import type { ItemPendente } from './tipos';

// Converte as exceções de domínio do cadastro em respostas HTTP (ADR 0015).
function converter(erro: unknown): never {
  if (erro instanceof ProfissionalNaoEncontrado) throw new NotFoundException({ cause: erro });
  if (erro instanceof ProfessorComTurmasAtivas) {
    throw new ConflictException({ message: erro.message, turmas: erro.turmas }, { cause: erro });
  }
  if (erro instanceof CriancasSemCuidador) {
    throw new ConflictException(
      { message: erro.message, criancas: erro.criancas },
      { cause: erro },
    );
  }
  if (
    erro instanceof CpfJaCadastrado ||
    erro instanceof EmailJaCadastrado ||
    erro instanceof UltimoGestorAtivo
  ) {
    throw new ConflictException(erro.message, { cause: erro });
  }
  if (erro instanceof SubstitutoInvalido)
    throw new BadRequestException(erro.message, { cause: erro });
  if (erro instanceof AlteracaoDoProprioCadastro) {
    throw new ForbiddenException(erro.message, { cause: erro });
  }
  throw erro;
}

// Recebe a requisição, chama o service e devolve a resposta (RF-02).
@Perfis('GESTOR')
@Controller('profissionais')
export class ProfissionalController {
  constructor(private readonly profissionais: ProfissionalService) {}

  @Get()
  listar(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() filtro: FiltroProfissionaisDto,
  ): Promise<Pagina<ProfissionalDaLista>> {
    const status = filtro.status === 'TODOS' ? undefined : (filtro.status ?? 'ATIVO');
    return this.profissionais.listar(
      usuario,
      { nome: filtro.nome || undefined, cpf: filtro.cpf, perfil: filtro.perfil, status },
      filtro.pagina ?? 1,
    );
  }

  @Get('opcoes')
  listarOpcoes(
    @Usuario() usuario: UsuarioAutenticado,
    @Query() { perfil }: OpcoesDto,
  ): Promise<ItemPendente[]> {
    return this.profissionais.listarOpcoes(usuario, perfil);
  }

  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ProfissionalDetalhado> {
    try {
      return await this.profissionais.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }

  @Post()
  async cadastrar(
    @Usuario() usuario: UsuarioAutenticado,
    @Body() dados: CadastrarProfissionalDto,
  ): Promise<{ id: number }> {
    try {
      return { id: await this.profissionais.cadastrar(usuario, dados) };
    } catch (erro) {
      converter(erro);
    }
  }

  @Put(':id')
  async alterar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
    @Body() dados: AlterarProfissionalDto,
  ): Promise<void> {
    try {
      await this.profissionais.alterar(usuario, id, dados);
    } catch (erro) {
      converter(erro);
    }
  }
}
