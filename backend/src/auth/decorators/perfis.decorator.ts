import { SetMetadata } from '@nestjs/common';
import type { Perfil } from '../perfil';

export const CHAVE_PERFIS = 'perfis';

/** Perfis exigidos pela rota, conferidos pelo PerfisGuard (ADR 0011). */
export const Perfis = (...perfis: Perfil[]): MethodDecorator & ClassDecorator =>
  SetMetadata(CHAVE_PERFIS, perfis);
