import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Nova senha e confirmação diferentes: mensagem padrão da RG01.
export class SenhasNaoConferem extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
