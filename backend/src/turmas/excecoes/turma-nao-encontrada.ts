import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Turma inexistente ou de outra escola: a tela mostra o erro inesperado (RG13).
export class TurmaNaoEncontrada extends ErroDeDominio {
  constructor() {
    super('Turma não encontrada');
  }
}
