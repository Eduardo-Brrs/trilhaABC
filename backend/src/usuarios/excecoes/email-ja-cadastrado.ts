import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// E-mail de outro usuário do sistema (RF-02.3 e RF-04.2).
export class EmailJaCadastrado extends ErroDeDominio {
  constructor() {
    super('E-mail já cadastrado');
  }
}
