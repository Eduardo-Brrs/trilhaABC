import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Atividade inexistente ou não visível ao cuidador: a tela mostra o erro inesperado (RG13).
export class AtividadeNaoEncontrada extends ErroDeDominio {
  constructor() {
    super('Atividade não encontrada');
  }
}
