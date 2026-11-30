import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Conteúdo desativado ou de outra escola: mensagem da RG01.
export class ConteudoInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
