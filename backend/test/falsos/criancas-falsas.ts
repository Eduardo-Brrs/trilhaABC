import type { Pagina } from '../../src/compartilhado/pagina';
import { CriancaRepositorio } from '../../src/criancas/crianca.repositorio';
import type { CriancaDaLista, CriancaDetalhada } from '../../src/criancas/tipos';
import type { FiltroDeVisibilidade } from '../../src/criancas/visibilidade/visibilidade-de-criancas';

/** Criança em memória, com os ids de cuidadores e responsáveis que a enxergam. */
export interface CriancaFalsa {
  detalhe: CriancaDetalhada;
  cuidadores: number[];
  responsaveis: number[];
}

export function criancaFalsa(
  id: number,
  extra: Partial<CriancaDetalhada> = {},
  cuidadores: number[] = [3],
  responsaveis: number[] = [8],
): CriancaFalsa {
  return {
    detalhe: {
      id,
      nome: `Criança ${id}`,
      dataNascimento: '2020-05-10',
      turmaId: 1,
      turma: 'Pré II A',
      serie: 'PRE_ESCOLA_II',
      nivelAlfabetizacao: 'SILABICO',
      status: 'ATIVO',
      motivoDesativacao: null,
      responsaveis: [],
      cuidadores: [],
      ...extra,
    },
    cuidadores,
    responsaveis,
  };
}

function enxerga(crianca: CriancaFalsa, filtro: FiltroDeVisibilidade): boolean {
  switch (filtro.tipo) {
    case 'ESCOLA':
      return true;
    case 'VINCULADAS_AO_CUIDADOR':
      return crianca.cuidadores.includes(filtro.profissionalId);
    case 'DO_RESPONSAVEL':
      return crianca.responsaveis.includes(filtro.responsavelId);
    case 'TURMAS_DO_PROFESSOR':
      return filtro.profissionalId === 6;
  }
}

// Repositório falso: herda do mesmo contrato que a implementação TypeORM.
export class CriancasFalsas extends CriancaRepositorio {
  constructor(readonly lista: CriancaFalsa[]) {
    super();
  }
  private visiveis(filtros: FiltroDeVisibilidade[]): CriancaFalsa[] {
    return this.lista.filter((c) => filtros.some((f) => enxerga(c, f)));
  }
  async listar(): Promise<Pagina<CriancaDaLista>> {
    return { itens: [], total: 0, pagina: 1 };
  }
  async buscarVisivel(_e: number, filtros: FiltroDeVisibilidade[], id: number) {
    return this.visiveis(filtros).find((c) => c.detalhe.id === id)?.detalhe ?? null;
  }
  async listarVisiveis(_e: number, filtros: FiltroDeVisibilidade[], somenteAtivas: boolean) {
    return this.visiveis(filtros)
      .filter((c) => !somenteAtivas || c.detalhe.status === 'ATIVO')
      .map((c) => ({ id: c.detalhe.id, nome: c.detalhe.nome, turma: c.detalhe.turma }));
  }
  async cadastrar(): Promise<number> {
    return 0;
  }
  async alterar(): Promise<void> {}
  async alterarNivel(): Promise<void> {}
  async contarResponsaveisAtivos(): Promise<number> {
    return 1;
  }
  async contarCuidadoresAtivos(): Promise<number> {
    return 1;
  }
}
