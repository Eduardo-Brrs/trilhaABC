import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { anoAtualEmBrasilia, hojeEmBrasilia, idadeEm } from '../compartilhado/datas';
import type { Pagina } from '../compartilhado/pagina';
import { TurmaRepositorio } from '../turmas/turma.repositorio';
import type { Serie } from '../turmas/tipos';
import { ProfissionalRepositorio } from '../usuarios/profissional.repositorio';
import { ResponsavelRepositorio } from '../usuarios/responsavel.repositorio';
import { CriancaRepositorio, type FiltrosDeCriancas } from './crianca.repositorio';
import { CriancaNaoEncontrada } from './excecoes/crianca-nao-encontrada';
import { CriancaSemCuidadorAtivo } from './excecoes/crianca-sem-cuidador-ativo';
import { CriancaSemResponsavelAtivo } from './excecoes/crianca-sem-responsavel-ativo';
import { CuidadorInvalido } from './excecoes/cuidador-invalido';
import { IdadeForaDaFaixa } from './excecoes/idade-fora-da-faixa';
import { ResponsavelInvalido } from './excecoes/responsavel-invalido';
import { TurmaInvalida } from './excecoes/turma-invalida';
import type {
  CriancaDaLista,
  CriancaDetalhada,
  MotivoDesativacaoCrianca,
  NivelAlfabetizacao,
  StatusCrianca,
} from './tipos';
import { VISIBILIDADES_DE_CRIANCAS } from './visibilidade';
import type {
  FiltroDeVisibilidade,
  VisibilidadeDeCriancas,
} from './visibilidade/visibilidade-de-criancas';

export interface DadosDeCadastroDeCrianca {
  nome: string;
  dataNascimento: string;
  turmaId: number;
  nivelAlfabetizacao: NivelAlfabetizacao;
  responsaveis: number[];
  cuidadores: number[];
}

export interface DadosDeAlteracaoDeCrianca {
  nome: string;
  dataNascimento: string;
  nivelAlfabetizacao: NivelAlfabetizacao;
  novosResponsaveis?: number[];
  cuidadores: number[];
  status: StatusCrianca;
  motivoDesativacao?: MotivoDesativacaoCrianca;
}

export interface OpcoesDoCadastro {
  turmas: { id: number; nome: string; serie: Serie }[];
  responsaveis: { id: number; nome: string }[];
  cuidadores: { id: number; nome: string }[];
}

// Cadastro de criança (RF-05). A lista de crianças de cada perfil vem das
// regras de visibilidade injetadas: o service junta o filtro de cada perfil
// do usuário, sem saber qual subclasse é cada uma.
@Injectable()
export class CriancaService {
  constructor(
    private readonly criancas: CriancaRepositorio,
    private readonly turmas: TurmaRepositorio,
    private readonly responsaveis: ResponsavelRepositorio,
    private readonly profissionais: ProfissionalRepositorio,
    @Inject(VISIBILIDADES_DE_CRIANCAS) private readonly visibilidades: VisibilidadeDeCriancas[],
  ) {}

  /** RF-05.8: as crianças que os perfis do usuário enxergam. */
  listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeCriancas,
    pagina: number,
  ): Promise<Pagina<CriancaDaLista>> {
    return this.criancas.listar(usuario.escolaId, this.filtros(usuario), filtros, pagina);
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<CriancaDetalhada> {
    const crianca = await this.criancas.buscarVisivel(usuario.escolaId, this.filtros(usuario), id);
    if (!crianca) throw new CriancaNaoEncontrada();
    return crianca;
  }

  /** RF-05.3: turmas ativas do ano atual, responsáveis e cuidadores ativos. */
  async listarOpcoes(usuario: UsuarioAutenticado): Promise<OpcoesDoCadastro> {
    return {
      turmas: await this.turmas.listarOpcoes(usuario.escolaId, anoAtualEmBrasilia()),
      responsaveis: await this.responsaveis.listarOpcoes(usuario.escolaId),
      cuidadores: await this.profissionais.listarOpcoes(usuario.escolaId, 'CUIDADOR'),
    };
  }

  /** RF-05.1 a RF-05.5. */
  async cadastrar(usuario: UsuarioAutenticado, dados: DadosDeCadastroDeCrianca): Promise<number> {
    this.conferirIdade(dados.dataNascimento);
    await this.conferirTurma(usuario.escolaId, dados.turmaId);
    await this.conferirResponsaveis(usuario.escolaId, dados.responsaveis);
    await this.conferirCuidadores(usuario.escolaId, dados.cuidadores);
    return this.criancas.cadastrar({ escolaId: usuario.escolaId, ...dados }, usuario.id);
  }

  /** RF-05.9 e RF-05.10. */
  async alterar(
    usuario: UsuarioAutenticado,
    id: number,
    dados: DadosDeAlteracaoDeCrianca,
  ): Promise<void> {
    const atual = await this.buscar(usuario, id);
    if (dados.dataNascimento !== atual.dataNascimento) this.conferirIdade(dados.dataNascimento);

    // Os já vinculados continuam; só os novos são conferidos.
    const vinculados = atual.responsaveis.map((r) => r.id);
    const novosResponsaveis = (dados.novosResponsaveis ?? []).filter(
      (r) => !vinculados.includes(r),
    );
    await this.conferirResponsaveis(usuario.escolaId, novosResponsaveis);
    const cuidadoresAtuais = atual.cuidadores.map((c) => c.id);
    await this.conferirCuidadores(
      usuario.escolaId,
      dados.cuidadores.filter((c) => !cuidadoresAtuais.includes(c)),
    );

    // Ativa (ou reativada): pelo menos um responsável e um cuidador ativos.
    if (dados.status === 'ATIVO') {
      if ((await this.criancas.contarResponsaveisAtivos(id, novosResponsaveis)) === 0) {
        throw new CriancaSemResponsavelAtivo();
      }
      if ((await this.criancas.contarCuidadoresAtivos(dados.cuidadores)) === 0) {
        throw new CriancaSemCuidadorAtivo();
      }
    }

    await this.criancas.alterar(
      id,
      {
        nome: dados.nome,
        dataNascimento: dados.dataNascimento,
        nivelAlfabetizacao: dados.nivelAlfabetizacao,
        novosResponsaveis,
        cuidadores: dados.cuidadores,
        status: dados.status,
        // Na reativação, o motivo é apagado.
        motivoDesativacao: dados.status === 'DESATIVADO' ? (dados.motivoDesativacao ?? null) : null,
      },
      usuario.id,
    );
  }

  /** RF-05.6: o cuidador altera o nível só das crianças vinculadas a ele. */
  async alterarNivel(
    usuario: UsuarioAutenticado,
    id: number,
    nivel: NivelAlfabetizacao,
  ): Promise<void> {
    const doCuidador = this.visibilidades
      .filter((v) => v.perfil === 'CUIDADOR')
      .map((v) => v.filtro(usuario));
    const crianca = await this.criancas.buscarVisivel(usuario.escolaId, doCuidador, id);
    if (!crianca) throw new CriancaNaoEncontrada();
    await this.criancas.alterarNivel(id, nivel, usuario.id);
  }

  private filtros(usuario: UsuarioAutenticado): FiltroDeVisibilidade[] {
    return this.visibilidades
      .filter((visibilidade) => usuario.temPerfil(visibilidade.perfil))
      .map((visibilidade) => visibilidade.filtro(usuario));
  }

  /** RF-05.2: não futura, e idade entre 4 e 8 anos hoje, em Brasília. */
  private conferirIdade(dataNascimento: string): void {
    const hoje = hojeEmBrasilia();
    const idade = idadeEm(dataNascimento, hoje);
    if (dataNascimento > hoje || idade < 4 || idade > 8) throw new IdadeForaDaFaixa();
  }

  /** RF-05.3: turma ativa da escola, do ano letivo atual. */
  private async conferirTurma(escolaId: number, turmaId: number): Promise<void> {
    const turma = await this.turmas.buscarPorId(escolaId, turmaId);
    if (!turma || turma.status !== 'ATIVA' || turma.anoLetivo !== anoAtualEmBrasilia()) {
      throw new TurmaInvalida();
    }
  }

  private async conferirResponsaveis(escolaId: number, ids: number[]): Promise<void> {
    for (const id of ids) {
      const responsavel = await this.responsaveis.buscarPorId(escolaId, id);
      if (!responsavel || responsavel.status !== 'ATIVO') throw new ResponsavelInvalido();
    }
  }

  private async conferirCuidadores(escolaId: number, ids: number[]): Promise<void> {
    for (const id of ids) {
      const cuidador = await this.profissionais.buscarPorId(escolaId, id);
      if (!cuidador || cuidador.status !== 'ATIVO' || !cuidador.perfis.includes('CUIDADOR')) {
        throw new CuidadorInvalido();
      }
    }
  }
}
