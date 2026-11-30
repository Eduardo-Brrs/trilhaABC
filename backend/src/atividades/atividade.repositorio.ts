import type { Pagina } from '../compartilhado/pagina';
import type {
  AtividadeCompleta,
  AtividadeDaLista,
  DadosDaAtividade,
  Formato,
  Opcao,
  StatusAtividade,
} from './tipos';

export interface FiltrosDeAtividades {
  titulo?: string;
  conteudoId?: number;
  formato?: Formato;
  /** Sem status: todas. */
  status?: StatusAtividade;
}

// Contrato do repositório de atividades (ADR 0010). As consultas de
// visibilidade recebem o profissional: as exclusivas só aparecem para os
// cuidadores da criança e para o autor (RF-06.10).
export abstract class AtividadeRepositorio {
  abstract listar(
    escolaId: number,
    profissionalId: number,
    filtros: FiltrosDeAtividades,
    pagina: number,
  ): Promise<Pagina<AtividadeDaLista>>;
  abstract buscarVisivel(
    escolaId: number,
    profissionalId: number,
    id: number,
  ): Promise<AtividadeCompleta | null>;
  abstract foiRealizada(id: number): Promise<boolean>;
  abstract conteudoAtivo(escolaId: number, conteudoId: number): Promise<boolean>;
  abstract criancaAtivaDoCuidador(profissionalId: number, criancaId: number): Promise<boolean>;
  abstract listarConteudos(escolaId: number): Promise<Opcao[]>;
  abstract listarCriancasDoCuidador(profissionalId: number): Promise<Opcao[]>;
  abstract cadastrar(escolaId: number, criadoPor: number, dados: DadosDaAtividade): Promise<number>;
  abstract alterar(
    id: number,
    dados: DadosDaAtividade & { status: StatusAtividade },
  ): Promise<void>;
}
