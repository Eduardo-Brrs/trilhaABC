import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// E-mail inexistente ou senha errada (RF-01.2).
export class CredenciaisInvalidas extends ErroDeDominio {
  constructor() {
    super('E-mail ou senha incorretos');
  }
}
