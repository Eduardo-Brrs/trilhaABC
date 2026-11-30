import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Responsável desativado ou de outra escola (RF-05.3): mensagem da RG01.
export class ResponsavelInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
