import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Só o autor altera a atividade (RF-06.10). Sem mensagem na tela: a ação só aparece para o autor.
export class AtividadeDeOutroAutor extends ErroDeDominio {
  constructor() {
    super('Atividade de outro autor');
  }
}
