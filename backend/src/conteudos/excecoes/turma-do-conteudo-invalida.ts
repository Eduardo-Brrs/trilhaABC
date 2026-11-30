import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Turma desativada, de outra escola ou de outro professor: mensagem da RG01.
export class TurmaDoConteudoInvalida extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
