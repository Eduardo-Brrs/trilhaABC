import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Criança inexistente ou não visível ao usuário: a tela mostra o erro inesperado (RG13).
export class CriancaNaoEncontrada extends ErroDeDominio {
  constructor() {
    super('Criança não encontrada');
  }
}
