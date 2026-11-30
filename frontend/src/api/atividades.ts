import type { Formato } from '@/lib/rotulos';
import { api } from './cliente';
import type { Opcao, Pagina } from './profissionais';

export type Visibilidade = 'GERAL' | 'EXCLUSIVA';
export type StatusAtividade = 'ATIVA' | 'DESATIVADA';

export interface AtividadeDaLista {
  id: number;
  titulo: string;
  conteudo: string;
  formato: Formato;
  duracaoMinutos: number;
  visibilidade: Visibilidade;
  crianca: string | null;
  autor: string;
  status: StatusAtividade;
  podeEditar: boolean;
}

export interface Alternativa {
  id?: number;
  texto: string;
  correta: boolean;
}

export interface Questao {
  id?: number;
  pergunta: string;
  alternativas: Alternativa[];
}

export interface Atividade {
  id: number;
  titulo: string;
  conteudoId: number;
  formato: Formato;
  enunciado: string;
  texto: string | null;
  linkVideo: string | null;
  questoes: Questao[];
  duracaoMinutos: number;
  orientacoes: string | null;
  visibilidade: Visibilidade;
  criancaId: number | null;
  status: StatusAtividade;
  realizada: boolean;
  podeEditar: boolean;
}

export interface FiltrosDeAtividades {
  titulo: string;
  conteudoId: string;
  formato: Formato | 'TODOS';
  status: StatusAtividade | 'TODAS';
}

export function listarAtividades(
  filtros: FiltrosDeAtividades,
  pagina: number,
): Promise<Pagina<AtividadeDaLista>> {
  const parametros = new URLSearchParams({ pagina: String(pagina), status: filtros.status });
  if (filtros.titulo.trim()) parametros.set('titulo', filtros.titulo.trim());
  if (filtros.conteudoId !== 'TODOS') parametros.set('conteudoId', filtros.conteudoId);
  if (filtros.formato !== 'TODOS') parametros.set('formato', filtros.formato);
  return api(`/atividades?${parametros.toString()}`);
}

export function buscarAtividade(id: number): Promise<Atividade> {
  return api(`/atividades/${id}`);
}

export function opcoesDeAtividades(): Promise<{ conteudos: Opcao[]; criancas: Opcao[] }> {
  return api('/atividades/opcoes');
}

export function cadastrarAtividade(dados: unknown): Promise<{ id: number }> {
  return api('/atividades', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarAtividade(id: number, dados: unknown): Promise<void> {
  return api(`/atividades/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}
