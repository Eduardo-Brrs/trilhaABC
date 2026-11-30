import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { UsuarioAutenticado } from '../usuario-autenticado';

/** Requisição já autenticada pelo SessaoGuard. */
export interface RequisicaoAutenticada extends Request {
  usuario: UsuarioAutenticado;
  sessaoId: number;
}

/** Parâmetro do controller que recebe o UsuarioAutenticado. */
export const Usuario = createParamDecorator(
  (_dado: unknown, contexto: ExecutionContext): UsuarioAutenticado =>
    contexto.switchToHttp().getRequest<RequisicaoAutenticada>().usuario,
);
