import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Vínculo inexistente ou de criança que não é do cuidador: a tela mostra o erro inesperado (RG13).
export class VinculoNaoEncontrado extends ErroDeDominio {
  constructor() {
    super('Vínculo não encontrado');
  }
}
