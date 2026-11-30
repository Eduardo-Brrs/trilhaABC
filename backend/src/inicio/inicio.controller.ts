import { Controller, Get } from '@nestjs/common';
import { Usuario } from '../auth/decorators/usuario.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { InicioService } from './inicio.service';
import type { Quadro } from './tipos';

// Recebe a requisição, chama o service e devolve a resposta (RF-11). Sem
// @Perfis: qualquer usuário autenticado vê os quadros dos seus perfis.
@Controller('inicio')
export class InicioController {
  constructor(private readonly inicio: InicioService) {}

  @Get()
  quadros(@Usuario() usuario: UsuarioAutenticado): Promise<Quadro[]> {
    return this.inicio.quadros(usuario);
  }
}
