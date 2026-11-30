import type { Serie } from '@/lib/rotulos';
import { api } from './cliente';
import type { Pagina } from './profissionais';

export type StatusTurma = 'ATIVA' | 'DESATIVADA';

export interface TurmaDaLista {
  id: number;
  nome: string;
  serie: Serie;
  anoLetivo: number;
  professor: string;
  criancas: number;
  status: StatusTurma;
}

export interface Turma {
  id: number;
  nome: string;
  serie: Serie;
  anoLetivo: number;
  professorId: number;
  status: StatusTurma;
}

export interface FiltrosDeTurmas {
  nome: string;
  serie: Serie | 'TODAS';
  anoLetivo: string;
  professor: string;
  status: StatusTurma | 'TODAS';
}

export interface DadosDaTurma {
  nome: string;
  serie: Serie;
  anoLetivo: number;
  professorId: number;
  status?: StatusTurma;
}

export function listarTurmas(
  filtros: FiltrosDeTurmas,
  pagina: number,
): Promise<Pagina<TurmaDaLista>> {
  const parametros = new URLSearchParams({ pagina: String(pagina), status: filtros.status });
  if (filtros.nome.trim()) parametros.set('nome', filtros.nome.trim());
  if (filtros.professor.trim()) parametros.set('professor', filtros.professor.trim());
  if (filtros.serie !== 'TODAS') parametros.set('serie', filtros.serie);
  if (/^\d{4}$/.test(filtros.anoLetivo)) parametros.set('anoLetivo', filtros.anoLetivo);
  return api(`/turmas?${parametros.toString()}`);
}

export function buscarTurma(id: number): Promise<Turma> {
  return api(`/turmas/${id}`);
}

export function cadastrarTurma(dados: DadosDaTurma): Promise<{ id: number }> {
  return api('/turmas', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarTurma(id: number, dados: DadosDaTurma): Promise<void> {
  return api(`/turmas/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}
