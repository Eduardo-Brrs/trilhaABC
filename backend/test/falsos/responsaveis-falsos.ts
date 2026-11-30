import type { Pagina } from '../../src/compartilhado/pagina';
import {
  ResponsavelRepositorio,
  type AlteracaoDoResponsavel,
  type DadosDoResponsavel,
  type LinhaDeResponsavel,
  type ResponsavelCompleto,
} from '../../src/usuarios/responsavel.repositorio';
import type { ItemPendente } from '../../src/usuarios/tipos';

export function responsavel(
  id: number,
  extra: Partial<ResponsavelCompleto> = {},
): ResponsavelCompleto {
  return {
    id,
    usuarioId: id + 200,
    escolaId: 1,
    nome: `Responsável ${id}`,
    cpf: String(52998225000 + id),
    parentesco: 'MAE',
    email: `r${id}@escola.br`,
    telefone: '(82) 99999-0000',
    status: 'ATIVO',
    motivoDesativacao: null,
    ...extra,
  };
}

// Repositório falso: herda do mesmo contrato que a implementação TypeORM.
export class ResponsaveisFalsos extends ResponsavelRepositorio {
  criancasSozinhas = new Map<number, ItemPendente[]>();
  cadastrados: (DadosDoResponsavel & { senhaHash: string })[] = [];
  alteracoes: { dados: AlteracaoDoResponsavel; criancas: number[] }[] = [];

  constructor(readonly lista: ResponsavelCompleto[] = []) {
    super();
  }

  async listar(): Promise<Pagina<LinhaDeResponsavel>> {
    return {
      itens: this.lista.map((r) => ({ ...r, criancas: [], deveTrocarSenha: false })),
      total: this.lista.length,
      pagina: 1,
    };
  }
  async buscarPorId(escolaId: number, id: number): Promise<ResponsavelCompleto | null> {
    return this.lista.find((r) => r.id === id && r.escolaId === escolaId) ?? null;
  }
  async cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean> {
    return this.lista.some((r) => r.cpf === cpf && r.escolaId === escolaId && r.id !== excetoId);
  }
  async criancasSoComEsteResponsavel(id: number): Promise<ItemPendente[]> {
    return this.criancasSozinhas.get(id) ?? [];
  }
  async listarOpcoes(): Promise<ItemPendente[]> {
    return [];
  }
  async cadastrar(dados: DadosDoResponsavel & { senhaHash: string }): Promise<number> {
    this.cadastrados.push(dados);
    return 77;
  }
  async alterar(dados: AlteracaoDoResponsavel, criancas: number[]): Promise<void> {
    this.alteracoes.push({ dados, criancas });
  }
}
