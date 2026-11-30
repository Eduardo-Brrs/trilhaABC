import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Estado da criança fora da lista ativa da escola: mensagem da RG01.
export class EstadoInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
