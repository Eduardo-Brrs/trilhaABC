import { queryOptions } from '@tanstack/react-query';
import { api } from '@/api/cliente';

export type Perfil = 'GESTOR' | 'PROFESSOR' | 'CUIDADOR' | 'RESPONSAVEL';

export interface UsuarioLogado {
  nome: string;
  perfis: Perfil[];
  deveTrocarSenha: boolean;
}

/** Consulta do usuário da sessão (GET /api/auth/eu), pelo TanStack Query (ADR 0012). */
export const consultaEu = queryOptions({
  queryKey: ['auth', 'eu'],
  queryFn: () => api<UsuarioLogado>('/auth/eu'),
  retry: false,
  staleTime: 60_000,
});

export function entrar(email: string, senha: string): Promise<UsuarioLogado> {
  return api<UsuarioLogado>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });
}

export function sair(): Promise<void> {
  return api<void>('/auth/logout', { method: 'POST' });
}

export function trocarSenhaInicial(novaSenha: string, confirmacao: string): Promise<void> {
  return api<void>('/auth/trocar-senha-inicial', {
    method: 'POST',
    body: JSON.stringify({ novaSenha, confirmacao }),
  });
}
