import { SetMetadata } from '@nestjs/common';

export const CHAVE_LIBERADO_NA_TROCA = 'liberadoNaTrocaDeSenha';

/** Rota que o usuário com senha provisória pode usar (RF-01.9). */
export const LiberadoNaTrocaDeSenha = (): MethodDecorator & ClassDecorator =>
  SetMetadata(CHAVE_LIBERADO_NA_TROCA, true);
