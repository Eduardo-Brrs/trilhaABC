import type { Situacao } from '@/lib/rotulos';
import { api } from './cliente';
import type { Opcao, Pagina } from './profissionais';

export interface ConteudoTurma {
  id: number;
  turmaId: number;
  turma: string;
  conteudoId: number;
  conteudo: string;
  descricao: string | null;
  dataInicio: string;
  dataTermino: string;
  situacao: Situacao;
}

export interface FiltrosDeConteudos {
  turmaId: string;
  conteudoId: string;
  situacao: Situacao | 'TODAS';
}

export function listarConteudosTurma(
  filtros: FiltrosDeConteudos,
  pagina: number,
): Promise<Pagina<ConteudoTurma>> {
  const parametros = new URLSearchParams({ pagina: String(pagina) });
  if (filtros.turmaId !== 'TODAS') parametros.set('turmaId', filtros.turmaId);
  if (filtros.conteudoId !== 'TODOS') parametros.set('conteudoId', filtros.conteudoId);
  if (filtros.situacao !== 'TODAS') parametros.set('situacao', filtros.situacao);
  return api(`/conteudos-turma?${parametros.toString()}`);
}

export function buscarConteudoTurma(id: number): Promise<ConteudoTurma> {
  return api(`/conteudos-turma/${id}`);
}

export function opcoesDeConteudosTurma(): Promise<{
  turmas: (Opcao & { anoLetivo: number })[];
  conteudos: Opcao[];
}> {
  return api('/conteudos-turma/opcoes');
}

export function cadastrarConteudoTurma(dados: unknown): Promise<{ id: number }> {
  return api('/conteudos-turma', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarConteudoTurma(id: number, dados: unknown): Promise<void> {
  return api(`/conteudos-turma/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function excluirConteudoTurma(id: number): Promise<void> {
  return api(`/conteudos-turma/${id}`, { method: 'DELETE' });
}
