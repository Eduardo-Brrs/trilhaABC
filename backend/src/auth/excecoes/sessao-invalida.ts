import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Sessão inexistente, revogada, expirada ou de usuário ou escola desativados. Sem mensagem na tela: o frontend volta ao login.
export class SessaoInvalida extends ErroDeDominio {
  constructor() {
    super('Sessão inválida');
  }
}
