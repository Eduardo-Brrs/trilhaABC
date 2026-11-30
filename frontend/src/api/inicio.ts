import { api } from './cliente';
import type { Perfil } from '@/auth/autenticacao';

export interface Quadro {
  perfil: Perfil;
  titulo: string;
  avisos: { texto: string; caminho: string }[];
  atalhos: { rotulo: string; caminho: string }[];
}

/** Quadros dos perfis do usuário (GET /api/inicio, Spec 0013). */
export function quadrosDoInicio(): Promise<Quadro[]> {
  return api('/inicio');
}
