import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Professor desativado, sem o perfil Professor ou de outra escola (RF-03.4): mensagem da RG01.
export class ProfessorInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
