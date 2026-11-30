import type { Formato } from '@/lib/rotulos';
import { api } from './cliente';

export interface CriancaDaLista {
  id: number;
  nome: string;
  turma: string;
}

export interface Painel {
  crianca: CriancaDaLista;
  conteudos: {
    id: number;
    conteudoId: number;
    conteudo: string;
    dataInicio: string;
    dataTermino: string;
  }[];
  catalogo: {
    id: number;
    titulo: string;
    conteudoId: number;
    conteudo: string;
    formato: Formato;
    duracaoMinutos: number;
    exclusiva: boolean;
  }[];
  vinculos: {
    id: number;
    atividadeId: number;
    atividade: string;
    conteudoTurma: string | null;
    situacao: 'CONCLUIDA' | 'NAO_REALIZADA';
  }[];
}

export function criancasDoCuidador(): Promise<CriancaDaLista[]> {
  return api('/vinculos/criancas');
}

export function painelDaCrianca(
  criancaId: number,
  filtros: { conteudoId?: number; formato?: Formato },
): Promise<Painel> {
  const parametros = new URLSearchParams();
  if (filtros.conteudoId) parametros.set('conteudoId', String(filtros.conteudoId));
  if (filtros.formato) parametros.set('formato', filtros.formato);
  return api(`/vinculos/criancas/${criancaId}?${parametros.toString()}`);
}

export function vincularAtividades(
  criancaId: number,
  atividades: number[],
  conteudoTurmaId: number | null,
): Promise<void> {
  return api(`/vinculos/criancas/${criancaId}`, {
    method: 'POST',
    body: JSON.stringify({ atividades, conteudoTurmaId: conteudoTurmaId ?? undefined }),
  });
}

export function removerVinculo(id: number): Promise<void> {
  return api(`/vinculos/${id}`, { method: 'DELETE' });
}
