import { SetMetadata } from '@nestjs/common';

export const CHAVE_PUBLICO = 'publico';

/** Rota sem login (só o POST /auth/login). */
export const Publico = (): MethodDecorator & ClassDecorator => SetMetadata(CHAVE_PUBLICO, true);
