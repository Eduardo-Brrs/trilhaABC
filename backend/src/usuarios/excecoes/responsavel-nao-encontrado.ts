import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Responsável inexistente ou de outra escola: a tela mostra o erro inesperado (RG13).
export class ResponsavelNaoEncontrado extends ErroDeDominio {
  constructor() {
    super('Responsável não encontrado');
  }
}
