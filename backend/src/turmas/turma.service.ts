import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { anoAtualEmBrasilia } from '../compartilhado/datas';
import type { Pagina } from '../compartilhado/pagina';
import { ProfissionalRepositorio } from '../usuarios/profissional.repositorio';
import { AnoLetivoInvalido } from './excecoes/ano-letivo-invalido';
import { ProfessorInvalido } from './excecoes/professor-invalido';
import { TurmaComCriancasAtivas } from './excecoes/turma-com-criancas-ativas';
import { TurmaJaCadastrada } from './excecoes/turma-ja-cadastrada';
import { TurmaNaoEncontrada } from './excecoes/turma-nao-encontrada';
import type { DadosDaTurma, StatusTurma, TurmaDaLista } from './tipos';
import type { Turma } from './turma.entity';
import { TurmaRepositorio, type FiltrosDeTurmas } from './turma.repositorio';

// Cadastro de turma (RF-03). Recebe também o repositório de profissionais,
// injetado, para conferir o professor sem duplicar a consulta.
@Injectable()
export class TurmaService {
  constructor(
    private readonly turmas: TurmaRepositorio,
    private readonly profissionais: ProfissionalRepositorio,
  ) {}

  listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeTurmas,
    pagina: number,
  ): Promise<Pagina<TurmaDaLista>> {
    return this.turmas.listar(usuario.escolaId, filtros, pagina);
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<Turma> {
    const turma = await this.turmas.buscarPorId(usuario.escolaId, id);
    if (!turma) throw new TurmaNaoEncontrada();
    return turma;
  }

  /** RF-03.1 a RF-03.4. */
  async cadastrar(usuario: UsuarioAutenticado, dados: DadosDaTurma): Promise<number> {
    this.conferirAnoLetivo(dados.anoLetivo);
    await this.conferirProfessor(usuario.escolaId, dados.professorId);
    if (await this.turmas.nomeEmUso(usuario.escolaId, dados.nome, dados.anoLetivo)) {
      throw new TurmaJaCadastrada();
    }
    return this.turmas.cadastrar(usuario.escolaId, dados);
  }

  /** RF-03.2 a RF-03.4 e RF-03.6. */
  async alterar(
    usuario: UsuarioAutenticado,
    id: number,
    dados: DadosDaTurma & { status: StatusTurma },
  ): Promise<void> {
    const atual = await this.buscar(usuario, id);
    // Só confere o ano se ele mudou: uma turma de ano encerrado continua
    // podendo ser desativada ou corrigida.
    if (dados.anoLetivo !== atual.anoLetivo) this.conferirAnoLetivo(dados.anoLetivo);
    await this.conferirProfessor(usuario.escolaId, dados.professorId);
    if (await this.turmas.nomeEmUso(usuario.escolaId, dados.nome, dados.anoLetivo, id)) {
      throw new TurmaJaCadastrada();
    }
    if (atual.status === 'ATIVA' && dados.status === 'DESATIVADA') {
      if ((await this.turmas.contarCriancasAtivas(id)) > 0) throw new TurmaComCriancasAtivas();
    }
    await this.turmas.alterar(id, dados);
  }

  /** Entre o ano anterior e o seguinte ao atual, no horário de Brasília (RF-03.3). */
  private conferirAnoLetivo(anoLetivo: number): void {
    const atual = anoAtualEmBrasilia();
    if (anoLetivo < atual - 1 || anoLetivo > atual + 1) throw new AnoLetivoInvalido();
  }

  /** Profissional ativo da mesma escola, com o perfil Professor (RF-03.4). */
  private async conferirProfessor(escolaId: number, professorId: number): Promise<void> {
    const professor = await this.profissionais.buscarPorId(escolaId, professorId);
    if (!professor || professor.status !== 'ATIVO' || !professor.perfis.includes('PROFESSOR')) {
      throw new ProfessorInvalido();
    }
  }
}
