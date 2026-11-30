import type { AtividadeParaRealizar, AtividadePendente, DadosDoRegistro } from './tipos';

// Contrato do repositório de realizações (ADR 0010).
export abstract class RealizacaoRepositorio {
  /** Atividades vinculadas à criança ainda não concluídas (RF-09.1). */
  abstract atividadesPendentes(criancaId: number): Promise<AtividadePendente[]>;
  /** Atividade vinculada e não concluída, com as questões, ou null. */
  abstract atividadeParaRealizar(
    criancaId: number,
    atividadeId: number,
  ): Promise<AtividadeParaRealizar | null>;
  abstract estadosAtivos(escolaId: number): Promise<{ id: number; nome: string }[]>;
  /** Grava a realização e as respostas numa transação. */
  abstract registrar(dados: DadosDoRegistro): Promise<number>;
}
