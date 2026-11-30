import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../compartilhado/datas';
import type { Pagina } from '../compartilhado/pagina';
import { ConteudoTurmaRepositorio, type FiltrosDeConteudos } from './conteudo-turma.repositorio';
import { ConteudoComAtividadesRealizadas } from './excecoes/conteudo-com-atividades-realizadas';
import { ConteudoDaTurmaNaoEncontrado } from './excecoes/conteudo-da-turma-nao-encontrado';
import { ConteudoInvalido } from './excecoes/conteudo-invalido';
import { DataInicioForaDoAnoLetivo } from './excecoes/data-inicio-fora-do-ano-letivo';
import { DataTerminoAnteriorAoInicio } from './excecoes/data-termino-anterior-ao-inicio';
import { TurmaDoConteudoInvalida } from './excecoes/turma-do-conteudo-invalida';
import type { ConteudoTurmaDaLista, Opcao } from './tipos';

export interface DadosDoPedido {
  turmaId: number;
  conteudoId: number;
  descricao?: string;
  dataInicio: string;
  dataTermino?: string;
}

/** Soma dias a uma data AAAA-MM-DD. */
function somarDias(data: string, dias: number): string {
  const [a, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

// Conteúdos das turmas, informados pelo professor (RF-07). Trabalha só nas
// turmas em que o usuário é o professor responsável.
@Injectable()
export class ConteudoTurmaService {
  constructor(private readonly conteudos: ConteudoTurmaRepositorio) {}

  /** RF-07.4 e RF-07.5. */
  listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeConteudos,
    pagina: number,
  ): Promise<Pagina<ConteudoTurmaDaLista>> {
    return this.conteudos.listar(
      usuario.escolaId,
      usuario.profissionalId!,
      filtros,
      hojeEmBrasilia(),
      pagina,
    );
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<ConteudoTurmaDaLista> {
    const conteudo = await this.conteudos.buscarDoProfessor(
      usuario.escolaId,
      usuario.profissionalId!,
      id,
      hojeEmBrasilia(),
    );
    if (!conteudo) throw new ConteudoDaTurmaNaoEncontrado();
    return conteudo;
  }

  async listarOpcoes(
    usuario: UsuarioAutenticado,
  ): Promise<{ turmas: (Opcao & { anoLetivo: number })[]; conteudos: Opcao[] }> {
    return {
      turmas: await this.conteudos.turmasAtivasDoProfessor(
        usuario.escolaId,
        usuario.profissionalId!,
      ),
      conteudos: await this.conteudos.conteudosAtivos(usuario.escolaId),
    };
  }

  /** RF-07.1 a RF-07.3. */
  async cadastrar(usuario: UsuarioAutenticado, dados: DadosDoPedido): Promise<number> {
    return this.conteudos.cadastrar(usuario.escolaId, await this.conferir(usuario, dados));
  }

  async alterar(usuario: UsuarioAutenticado, id: number, dados: DadosDoPedido): Promise<void> {
    await this.buscar(usuario, id);
    await this.conteudos.alterar(id, await this.conferir(usuario, dados));
  }

  /** RF-07.6 e RF-07.7. */
  async excluir(usuario: UsuarioAutenticado, id: number): Promise<void> {
    await this.buscar(usuario, id);
    if (await this.conteudos.temAtividadeRealizada(id)) throw new ConteudoComAtividadesRealizadas();
    await this.conteudos.excluir(id);
  }

  private async conferir(usuario: UsuarioAutenticado, dados: DadosDoPedido) {
    // Turma ativa da escola, do próprio professor.
    const turmas = await this.conteudos.turmasAtivasDoProfessor(
      usuario.escolaId,
      usuario.profissionalId!,
    );
    const turma = turmas.find((t) => t.id === dados.turmaId);
    if (!turma) throw new TurmaDoConteudoInvalida();

    const conteudos = await this.conteudos.conteudosAtivos(usuario.escolaId);
    if (!conteudos.some((c) => c.id === dados.conteudoId)) throw new ConteudoInvalido();

    // RF-07.2: o ano da data de início é o ano letivo da turma.
    if (Number(dados.dataInicio.slice(0, 4)) !== turma.anoLetivo) {
      throw new DataInicioForaDoAnoLetivo();
    }
    // RF-07.3: término não anterior ao início; sem término, início + 6 dias.
    if (dados.dataTermino && dados.dataTermino < dados.dataInicio) {
      throw new DataTerminoAnteriorAoInicio();
    }
    return {
      turmaId: dados.turmaId,
      conteudoId: dados.conteudoId,
      descricao: dados.descricao || null,
      dataInicio: dados.dataInicio,
      dataTermino: dados.dataTermino ?? somarDias(dados.dataInicio, 6),
    };
  }
}
