import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Início no futuro: mensagem da RG01.
export class InicioInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
