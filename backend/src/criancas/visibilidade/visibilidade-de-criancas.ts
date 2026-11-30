import type { Perfil } from '../../auth/perfil';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';

/**
 * Descrição simples, sem TypeORM, das crianças que um perfil enxerga. O
 * repositório transforma cada filtro numa condição da consulta.
 */
export type FiltroDeVisibilidade =
  | { tipo: 'ESCOLA' }
  | { tipo: 'TURMAS_DO_PROFESSOR'; profissionalId: number }
  | { tipo: 'VINCULADAS_AO_CUIDADOR'; profissionalId: number }
  | { tipo: 'DO_RESPONSAVEL'; responsavelId: number };

// Quais crianças cada perfil enxerga (RF-05.8). Classe abstrata com uma
// subclasse por perfil: o service junta o filtro de cada perfil do usuário,
// sem if ou switch no perfil (polimorfismo).
export abstract class VisibilidadeDeCriancas {
  abstract readonly perfil: Perfil;
  abstract filtro(usuario: UsuarioAutenticado): FiltroDeVisibilidade;
}
