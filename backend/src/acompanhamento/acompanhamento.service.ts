import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../compartilhado/datas';
import { CriancaRepositorio } from '../criancas/crianca.repositorio';
import { CriancaNaoEncontrada } from '../criancas/excecoes/crianca-nao-encontrada';
import { VISIBILIDADES_DE_CRIANCAS } from '../criancas/visibilidade';
import type {
  FiltroDeVisibilidade,
  VisibilidadeDeCriancas,
} from '../criancas/visibilidade/visibilidade-de-criancas';
import { AcompanhamentoRepositorio } from './acompanhamento.repositorio';
import type { AtividadeAcompanhada, FiltrosDoAcompanhamento, Opcao } from './tipos';

export interface AcompanhamentoDaCrianca {
  atividades: AtividadeAcompanhada[];
  assuntosPendentes: string[];
  conteudos: Opcao[];
}

// Acompanhamento pela escola (RF-10). Reaproveita a visibilidade por perfil
// (Spec 0007): o gestor vê todas as crianças, o professor as das suas turmas
// e o cuidador as vinculadas a ele.
@Injectable()
export class AcompanhamentoService {
  constructor(
    private readonly acompanhamento: AcompanhamentoRepositorio,
    private readonly criancas: CriancaRepositorio,
    @Inject(VISIBILIDADES_DE_CRIANCAS) private readonly visibilidades: VisibilidadeDeCriancas[],
  ) {}

  /** RF-10.3. */
  listarCriancas(usuario: UsuarioAutenticado) {
    return this.criancas.listarVisiveis(usuario.escolaId, this.filtros(usuario), false);
  }

  /** RF-10.1, RF-10.2, RF-10.5 e RF-10.6. */
  async daCrianca(
    usuario: UsuarioAutenticado,
    criancaId: number,
    filtros: FiltrosDoAcompanhamento,
  ): Promise<AcompanhamentoDaCrianca> {
    const crianca = await this.criancas.buscarVisivel(
      usuario.escolaId,
      this.filtros(usuario),
      criancaId,
    );
    if (!crianca) throw new CriancaNaoEncontrada();
    return {
      atividades: await this.acompanhamento.atividadesDaCrianca(criancaId, filtros),
      assuntosPendentes: await this.acompanhamento.assuntosPendentes(criancaId, hojeEmBrasilia()),
      conteudos: await this.acompanhamento.conteudosDaCrianca(criancaId),
    };
  }

  /** Só os perfis da escola: o responsável não acompanha por aqui. */
  private filtros(usuario: UsuarioAutenticado): FiltroDeVisibilidade[] {
    return this.visibilidades
      .filter((v) => v.perfil !== 'RESPONSAVEL' && usuario.temPerfil(v.perfil))
      .map((v) => v.filtro(usuario));
  }
}
