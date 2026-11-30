import type { MotivoResponsavel, Parentesco } from '@/lib/rotulos';
import { api } from './cliente';
import type { Acesso, Opcao, Pagina, StatusUsuario } from './profissionais';

export interface ResponsavelDaLista {
  id: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  criancas: string[];
  acesso: Acesso;
}

export interface ResponsavelDetalhado {
  id: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  telefone: string;
  status: StatusUsuario;
  motivoDesativacao: MotivoResponsavel | null;
}

export interface FiltrosDeResponsaveis {
  nome: string;
  cpf: string;
  email: string;
  status: StatusUsuario | 'TODOS';
}

export interface DadosDoResponsavel {
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  telefone: string;
  senhaProvisoria?: string;
  status?: StatusUsuario;
  motivoDesativacao?: MotivoResponsavel;
  confirmarAlteracaoDeGuarda?: boolean;
  novaSenhaProvisoria?: string;
}

export function listarResponsaveis(
  filtros: FiltrosDeResponsaveis,
  pagina: number,
): Promise<Pagina<ResponsavelDaLista>> {
  const parametros = new URLSearchParams({ pagina: String(pagina), status: filtros.status });
  if (filtros.nome.trim()) parametros.set('nome', filtros.nome.trim());
  if (filtros.cpf.trim()) parametros.set('cpf', filtros.cpf.trim());
  if (filtros.email.trim()) parametros.set('email', filtros.email.trim());
  return api(`/responsaveis?${parametros.toString()}`);
}

export function buscarResponsavel(id: number): Promise<ResponsavelDetalhado> {
  return api(`/responsaveis/${id}`);
}

export function opcoesDeResponsaveis(): Promise<Opcao[]> {
  return api('/responsaveis/opcoes');
}

export function cadastrarResponsavel(dados: DadosDoResponsavel): Promise<{ id: number }> {
  return api('/responsaveis', { method: 'POST', body: JSON.stringify(dados) });
}

export function alterarResponsavel(id: number, dados: DadosDoResponsavel): Promise<void> {
  return api(`/responsaveis/${id}`, { method: 'PUT', body: JSON.stringify(dados) });
}
