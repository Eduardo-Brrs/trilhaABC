import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Cuidador desativado, sem o perfil ou de outra escola (RF-05.3): mensagem da RG01.
export class CuidadorInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
