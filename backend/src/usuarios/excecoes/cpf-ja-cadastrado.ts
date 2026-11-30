import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// CPF de outro profissional da mesma escola (RF-02.2).
export class CpfJaCadastrado extends ErroDeDominio {
  constructor() {
    super('CPF já cadastrado nesta escola');
  }
}
