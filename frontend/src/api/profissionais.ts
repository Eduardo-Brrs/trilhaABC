import { api } from './cliente';

export type PerfilProfissional = 'GESTOR' | 'PROFESSOR' | 'CUIDADOR';
export type StatusUsuario = 'ATIVO' | 'DESATIVADO';
export type Acesso = 'ATIVO' | 'PRIMEIRO_ACESSO_PENDENTE' | 'DESATIVADO';

export interface Opcao {
  id: number;
  nome: string;
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
}

export interface ProfissionalDaLista {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  perfis: PerfilProfissional[];
  acesso: Acesso;
}

export interface ProfissionalDetalhado {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
  status: StatusUsuario;
}

export interface FiltrosDeProfissionais {
  nome: string;
  cpf: string;
  perfil: PerfilProfissional | 'TODOS';
  status: StatusUsuario | 'TODOS';
}

export interface Substituicoes {
  turmas: { turmaId: number; professorId: number }[];
  criancas: { criancaId: number; cuidadorId: number }[];
}

export interface DadosDoProfissional {
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
  senhaProvisoria?: string;
  status?: StatusUsuario;
  novaSenhaProvisoria?: string;
  substituicoes?: Substituicoes;
}

export function listarProfissionais(
  filtros: FiltrosDeProfissionais,
  pagina: number,
): Promise<Pagina<ProfissionalDaLista>> {
  const parametros = new URLSearchParams({ pagina: String(pagina), status: filtros.status });
  if (filtros.nome.trim()) parametros.set('nome', filtros.nome.trim());
  if (filtros.cpf.trim()) parametros.set('cpf', filtros.cpf.trim());
  if (filtros.perfil !== 'TODOS') parametros.set('perfil', filtros.perfil);
  return api(`/profissionais?${parametros.toString()}`);
}

export function buscarProfissional(id: number): Promise<ProfissionalDetalhado> {
  return api(`/profissionais/${id}`);
}

export function opcoesDeProfissionais(perfil: PerfilProfissional): Promise<Opcao[]> {
  return api(`/profissionais/opcoes?perfil=${perfil}`);
}

export function cadastrarProfissional(dados: DadosDoProfissional): Promise<{ id: number }> {
  return api('/profissionais', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarProfissional(id: number, dados: DadosDoProfissional): Promise<void> {
  return api(`/profissionais/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}
