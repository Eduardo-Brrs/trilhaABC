import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../compartilhado/datas';
import { CriancaRepositorio } from '../criancas/crianca.repositorio';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import type { CriancaDetalhada } from '../criancas/tipos';
import { VISIBILIDADES_DE_CRIANCAS } from '../criancas/visibilidade';
import type {
  FiltroDeVisibilidade,
  VisibilidadeDeCriancas,
} from '../criancas/visibilidade/visibilidade-de-criancas';
import { AtividadeIndisponivel } from './excecoes/atividade-indisponivel';
import { AtividadeJaVinculada } from './excecoes/atividade-ja-vinculada';
import { ConteudoDaTurmaIndisponivel } from './excecoes/conteudo-da-turma-indisponivel';
import { VinculoJaRealizado } from './excecoes/vinculo-ja-realizado';
import { VinculoNaoEncontrado } from './excecoes/vinculo-nao-encontrado';
import type {
  AtividadeDoCatalogo,
  ConteudoDisponivel,
  FiltrosDoCatalogo,
  VinculoDaCrianca,
} from './tipos';
import { VinculoRepositorio } from './vinculo.repositorio';

export interface Painel {
  crianca: { id: number; nome: string; turma: string };
  conteudos: ConteudoDisponivel[];
  catalogo: AtividadeDoCatalogo[];
  vinculos: VinculoDaCrianca[];
}

// Vinculação de atividades à criança pelo cuidador/pedagogo (RF-08). Usa a
// regra de visibilidade do cuidador (Spec 0007) para conferir que a criança é
// vinculada a ele.
@Injectable()
export class VinculoService {
  constructor(
    private readonly vinculos: VinculoRepositorio,
    private readonly criancas: CriancaRepositorio,
    @Inject(VISIBILIDADES_DE_CRIANCAS) private readonly visibilidades: VisibilidadeDeCriancas[],
  ) {}

  /** Crianças ativas vinculadas ao cuidador. */
  listarCriancas(usuario: UsuarioAutenticado) {
    return this.criancas.listarVisiveis(usuario.escolaId, this.doCuidador(usuario), true);
  }

  async painel(
    usuario: UsuarioAutenticado,
    criancaId: number,
    filtros: FiltrosDoCatalogo,
  ): Promise<Painel> {
    const crianca = await this.criancaDoCuidador(usuario, criancaId);
    return {
      crianca: { id: crianca.id, nome: crianca.nome, turma: crianca.turma },
      conteudos: await this.vinculos.conteudosDisponiveis(crianca.turmaId, hojeEmBrasilia()),
      catalogo: await this.vinculos.catalogoParaCrianca(usuario.escolaId, crianca.id, filtros),
      vinculos: await this.vinculos.listarDaCrianca(crianca.id),
    };
  }

  /** RF-08.1 a RF-08.3. */
  async vincular(
    usuario: UsuarioAutenticado,
    criancaId: number,
    atividades: number[],
    conteudoTurmaId: number | null,
  ): Promise<void> {
    const crianca = await this.criancaDoCuidador(usuario, criancaId);

    // Cada atividade está no catálogo da criança (ativa, da escola, geral ou
    // exclusiva dela e ainda não vinculada).
    const catalogo = await this.vinculos.catalogoParaCrianca(usuario.escolaId, crianca.id, {});
    const disponiveis = new Set(catalogo.map((a) => a.id));
    const vinculos = await this.vinculos.listarDaCrianca(crianca.id);
    const jaVinculadas = new Set(vinculos.map((v) => v.atividadeId));
    for (const atividade of atividades) {
      if (disponiveis.has(atividade)) continue;
      throw jaVinculadas.has(atividade) ? new AtividadeJaVinculada() : new AtividadeIndisponivel();
    }

    // RF-08.2: conteúdo da turma da criança, Previsto ou Em andamento.
    if (conteudoTurmaId !== null) {
      const conteudos = await this.vinculos.conteudosDisponiveis(crianca.turmaId, hojeEmBrasilia());
      if (!conteudos.some((c) => c.id === conteudoTurmaId)) throw new ConteudoDaTurmaIndisponivel();
    }

    await this.vinculos.vincular(
      usuario.escolaId,
      crianca.id,
      atividades,
      conteudoTurmaId,
      usuario.profissionalId!,
    );
  }

  /** RF-08.4: só vínculo de criança do cuidador e ainda não realizado. */
  async remover(usuario: UsuarioAutenticado, vinculoId: number): Promise<void> {
    const vinculo = await this.vinculos.buscar(usuario.escolaId, vinculoId);
    const crianca = vinculo
      ? await this.criancas.buscarVisivel(
          usuario.escolaId,
          this.doCuidador(usuario),
          vinculo.criancaId,
        )
      : null;
    if (!vinculo || !crianca) throw new VinculoNaoEncontrado();
    if (await this.vinculos.foiRealizado(vinculoId)) throw new VinculoJaRealizado();
    await this.vinculos.remover(vinculoId);
  }

  private doCuidador(usuario: UsuarioAutenticado): FiltroDeVisibilidade[] {
    return this.visibilidades.filter((v) => v.perfil === 'CUIDADOR').map((v) => v.filtro(usuario));
  }

  private async criancaDoCuidador(
    usuario: UsuarioAutenticado,
    criancaId: number,
  ): Promise<CriancaDetalhada> {
    const crianca = await this.criancas.buscarVisivel(
      usuario.escolaId,
      this.doCuidador(usuario),
      criancaId,
    );
    if (!crianca || crianca.status !== 'ATIVO') throw new CriancaNaoEncontrada();
    return crianca;
  }
}
