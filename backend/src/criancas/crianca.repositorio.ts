import type { Pagina } from '../compartilhado/pagina';
import type {
  CriancaDaLista,
  CriancaDetalhada,
  MotivoDesativacaoCrianca,
  NivelAlfabetizacao,
  StatusCrianca,
} from './tipos';
import type { FiltroDeVisibilidade } from './visibilidade/visibilidade-de-criancas';

export interface FiltrosDeCriancas {
  nome?: string;
  /** Sem status: todas. */
  status?: StatusCrianca;
}

export interface DadosDaCrianca {
  escolaId: number;
  nome: string;
  dataNascimento: string;
  turmaId: number;
  nivelAlfabetizacao: NivelAlfabetizacao;
  responsaveis: number[];
  cuidadores: number[];
}

export interface AlteracaoDaCrianca {
  nome: string;
  dataNascimento: string;
  nivelAlfabetizacao: NivelAlfabetizacao;
  novosResponsaveis: number[];
  cuidadores: number[];
  status: StatusCrianca;
  motivoDesativacao: MotivoDesativacaoCrianca | null;
}

// Contrato do repositório de crianças (ADR 0010). As gravações que podem
// mudar o nível informam quem alterou, para a trigger registrar o histórico.
export abstract class CriancaRepositorio {
  abstract listar(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    filtros: FiltrosDeCriancas,
    pagina: number,
  ): Promise<Pagina<CriancaDaLista>>;
  abstract buscarVisivel(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    id: number,
  ): Promise<CriancaDetalhada | null>;
  /** Lista sem paginação, para os campos de escolha (Specs 0010 a 0012). */
  abstract listarVisiveis(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    somenteAtivas: boolean,
  ): Promise<{ id: number; nome: string; turma: string }[]>;
  abstract cadastrar(dados: DadosDaCrianca, usuarioId: number): Promise<number>;
  abstract alterar(id: number, dados: AlteracaoDaCrianca, usuarioId: number): Promise<void>;
  abstract alterarNivel(id: number, nivel: NivelAlfabetizacao, usuarioId: number): Promise<void>;
  /** Responsáveis ativos entre os vinculados e os informados. */
  abstract contarResponsaveisAtivos(id: number, extras: number[]): Promise<number>;
  /** Cuidadores ativos, com o perfil, entre os informados. */
  abstract contarCuidadoresAtivos(cuidadores: number[]): Promise<number>;
}
