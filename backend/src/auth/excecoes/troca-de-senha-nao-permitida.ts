import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// A troca de senha só existe no primeiro login. Sem mensagem na tela.
export class TrocaDeSenhaNaoPermitida extends ErroDeDominio {
  constructor() {
    super('Troca de senha não permitida');
  }
}
