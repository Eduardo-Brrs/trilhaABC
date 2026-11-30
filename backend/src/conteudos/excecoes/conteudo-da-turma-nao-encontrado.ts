import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Conteúdo inexistente ou de turma de outro professor: a tela mostra o erro inesperado (RG13).
export class ConteudoDaTurmaNaoEncontrado extends ErroDeDominio {
  constructor() {
    super('Conteúdo da turma não encontrado');
  }
}
