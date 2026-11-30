import type { MotivoCrianca, Nivel, Serie } from '@/lib/rotulos';
import { api } from './cliente';
import type { Opcao, Pagina } from './profissionais';

export type StatusCrianca = 'ATIVO' | 'DESATIVADO';

export interface CriancaDaLista {
  id: number;
  nome: string;
  turma: string;
  serie: Serie;
  nivelAlfabetizacao: Nivel;
  status: StatusCrianca;
}

export interface CriancaDetalhada extends CriancaDaLista {
  dataNascimento: string;
  turmaId: number;
  motivoDesativacao: MotivoCrianca | null;
  responsaveis: Opcao[];
  cuidadores: Opcao[];
}

export interface OpcoesDoCadastro {
  turmas: (Opcao & { serie: Serie })[];
  responsaveis: Opcao[];
  cuidadores: Opcao[];
}

export interface FiltrosDeCriancas {
  nome: string;
  status: StatusCrianca | 'TODOS';
}

export function listarCriancas(
  filtros: FiltrosDeCriancas,
  pagina: number,
): Promise<Pagina<CriancaDaLista>> {
  const parametros = new URLSearchParams({ pagina: String(pagina), status: filtros.status });
  if (filtros.nome.trim()) parametros.set('nome', filtros.nome.trim());
  return api(`/criancas?${parametros.toString()}`);
}

export function buscarCrianca(id: number): Promise<CriancaDetalhada> {
  return api(`/criancas/${id}`);
}

export function opcoesDoCadastroDeCrianca(): Promise<OpcoesDoCadastro> {
  return api('/criancas/opcoes');
}

export function cadastrarCrianca(dados: unknown): Promise<{ id: number }> {
  return api('/criancas', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarCrianca(id: number, dados: unknown): Promise<void> {
  return api(`/criancas/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}

export function alterarNivel(id: number, nivelAlfabetizacao: Nivel): Promise<void> {
  return api(`/criancas/${id}/nivel`, {
    method: 'PATCH',
    body: JSON.stringify({ nivelAlfabetizacao }),
  });
}
