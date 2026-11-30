import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Profissional inexistente ou de outra escola: a tela mostra o erro inesperado (RG13).
export class ProfissionalNaoEncontrado extends ErroDeDominio {
  constructor() {
    super('Profissional não encontrado');
  }
}
