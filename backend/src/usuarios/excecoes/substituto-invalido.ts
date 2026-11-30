import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Substituto desativado, de outra escola, sem o perfil ou igual ao profissional alterado.
export class SubstitutoInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
