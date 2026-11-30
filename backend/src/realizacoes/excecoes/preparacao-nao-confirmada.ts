import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// A preparação da criança não foi confirmada (RF-09.2).
export class PreparacaoNaoConfirmada extends ErroDeDominio {
  constructor() {
    super('Confirme que a criança está preparada para iniciar a atividade');
  }
}
