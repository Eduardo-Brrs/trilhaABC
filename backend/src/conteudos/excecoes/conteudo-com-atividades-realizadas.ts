import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Exclusão de conteúdo com atividade realizada (RF-07.6).
export class ConteudoComAtividadesRealizadas extends ErroDeDominio {
  constructor() {
    super(
      'Este conteúdo já possui atividades realizadas e não pode ser excluído. Você pode alterar a data de término',
    );
  }
}
