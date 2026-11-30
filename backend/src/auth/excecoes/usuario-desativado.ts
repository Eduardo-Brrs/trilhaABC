import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Usuário desativado, com a senha certa (RF-01.4).
export class UsuarioDesativado extends ErroDeDominio {
  constructor() {
    super('Seu acesso está desativado. Procure a gestão da escola');
  }
}
