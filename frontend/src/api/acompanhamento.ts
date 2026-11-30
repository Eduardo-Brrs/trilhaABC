import { api } from './cliente';
import type { Opcao } from './profissionais';
import type { CriancaDaLista } from './vinculos';

export interface AtividadeAcompanhada {
  atividadeId: number;
  titulo: string;
  conteudo: string;
  situacao: 'CONCLUIDA' | 'NAO_CONCLUIDA';
  concluidaEm: string | null;
  tempo: number | null;
  acertos: number | null;
  totalQuestoes: number | null;
  atencao: number | null;
  engajamento: number | null;
  interesse: number | null;
  estadoAntes: string | null;
  estadoDepois: string | null;
  observacoes: string | null;
  registradoPor: string | null;
}

export interface AcompanhamentoDaCrianca {
  atividades: AtividadeAcompanhada[];
  assuntosPendentes: string[];
  conteudos: Opcao[];
}

export function criancasAcompanhadas(): Promise<CriancaDaLista[]> {
  return api('/acompanhamento/criancas');
}

export function acompanhamentoDaCrianca(
  criancaId: number,
  filtros: { inicio?: string; fim?: string; conteudoId?: number },
): Promise<AcompanhamentoDaCrianca> {
  const parametros = new URLSearchParams();
  if (filtros.inicio) parametros.set('inicio', filtros.inicio);
  if (filtros.fim) parametros.set('fim', filtros.fim);
  if (filtros.conteudoId) parametros.set('conteudoId', String(filtros.conteudoId));
  return api(`/acompanhamento/criancas/${criancaId}?${parametros.toString()}`);
}
