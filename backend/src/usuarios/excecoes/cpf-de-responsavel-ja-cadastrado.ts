import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// CPF de outro responsável da mesma escola (RF-04.2).
export class CpfDeResponsavelJaCadastrado extends ErroDeDominio {
  constructor() {
    super('CPF já cadastrado nesta escola');
  }
}
