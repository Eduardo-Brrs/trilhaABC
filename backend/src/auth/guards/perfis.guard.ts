import {
  ForbiddenException,
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CHAVE_PERFIS } from '../decorators/perfis.decorator';
import type { RequisicaoAutenticada } from '../decorators/usuario.decorator';
import type { Perfil } from '../perfil';

// Segundo Guard global (ADR 0011): roda depois do SessaoGuard. Se a rota tem
// @Perfis(...), responde 403 quando o usuário não tem nenhum deles. Rota sem
// o decorator fica aberta a qualquer usuário autenticado.
@Injectable()
export class PerfisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(contexto: ExecutionContext): boolean {
    const exigidos = this.reflector.getAllAndOverride<Perfil[] | undefined>(CHAVE_PERFIS, [
      contexto.getHandler(),
      contexto.getClass(),
    ]);
    if (!exigidos || exigidos.length === 0) return true;

    const { usuario } = contexto.switchToHttp().getRequest<Partial<RequisicaoAutenticada>>();
    if (!usuario || !usuario.temAlgumPerfil(exigidos)) throw new ForbiddenException();
    return true;
  }
}
