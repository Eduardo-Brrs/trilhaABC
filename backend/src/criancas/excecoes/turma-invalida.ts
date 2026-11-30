import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Turma desativada, de outro ano letivo ou de outra escola (RF-05.3): mensagem da RG01.
export class TurmaInvalida extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
