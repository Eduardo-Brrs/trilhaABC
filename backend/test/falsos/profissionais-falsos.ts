import type { Pagina } from '../../src/compartilhado/pagina';
import {
  ProfissionalRepositorio,
  type AlteracaoDoProfissional,
  type DadosDoProfissional,
  type LinhaDeProfissional,
  type ProfissionalCompleto,
} from '../../src/usuarios/profissional.repositorio';
import type { ItemPendente, PerfilProfissional, Substituicoes } from '../../src/usuarios/tipos';

/** Profissional em memória, com o mínimo que os testes precisam. */
export function profissional(
  id: number,
  perfis: PerfilProfissional[],
  extra: Partial<ProfissionalCompleto> = {},
): ProfissionalCompleto {
  return {
    id,
    usuarioId: id + 100,
    escolaId: 1,
    nome: `Pessoa ${id}`,
    cpf: String(52998224000 + id),
    email: `p${id}@escola.br`,
    telefone: '(82) 99999-0000',
    perfis,
    status: 'ATIVO',
    deveTrocarSenha: false,
    ...extra,
  };
}

// Repositório falso: herda do mesmo contrato que a implementação TypeORM.
export class ProfissionaisFalsos extends ProfissionalRepositorio {
  turmasPorProfessor = new Map<number, ItemPendente[]>();
  criancasPorCuidador = new Map<number, ItemPendente[]>();
  cadastrados: (DadosDoProfissional & { senhaHash: string })[] = [];
  alteracoes: { dados: AlteracaoDoProfissional; substituicoes: Substituicoes }[] = [];

  constructor(readonly lista: ProfissionalCompleto[] = []) {
    super();
  }

  async listar(): Promise<Pagina<LinhaDeProfissional>> {
    return { itens: this.lista, total: this.lista.length, pagina: 1 };
  }
  async buscarPorId(escolaId: number, id: number): Promise<ProfissionalCompleto | null> {
    return this.lista.find((p) => p.id === id && p.escolaId === escolaId) ?? null;
  }
  async cpfEmUso(escolaId: number, cpf: string, excetoId?: number): Promise<boolean> {
    return this.lista.some((p) => p.cpf === cpf && p.escolaId === escolaId && p.id !== excetoId);
  }
  async listarOpcoes(): Promise<ItemPendente[]> {
    return [];
  }
  async contarGestoresAtivos(escolaId: number, excetoId: number): Promise<number> {
    return this.lista.filter(
      (p) =>
        p.escolaId === escolaId &&
        p.id !== excetoId &&
        p.status === 'ATIVO' &&
        p.perfis.includes('GESTOR'),
    ).length;
  }
  async turmasAtivasDoProfessor(id: number): Promise<ItemPendente[]> {
    return this.turmasPorProfessor.get(id) ?? [];
  }
  async criancasSoComEsteCuidador(id: number): Promise<ItemPendente[]> {
    return this.criancasPorCuidador.get(id) ?? [];
  }
  async cadastrar(dados: DadosDoProfissional & { senhaHash: string }): Promise<number> {
    this.cadastrados.push(dados);
    return 99;
  }
  async alterar(dados: AlteracaoDoProfissional, substituicoes: Substituicoes): Promise<void> {
    this.alteracoes.push({ dados, substituicoes });
  }
}
