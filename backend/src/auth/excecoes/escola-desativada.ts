import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Escola desativada, com a senha certa (RF-01.4).
export class EscolaDesativada extends ErroDeDominio {
  constructor() {
    super('O acesso desta escola está desativado. Procure a gestão da escola');
  }
}
