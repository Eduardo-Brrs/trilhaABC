import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Vínculo com realização não pode ser removido (RF-08.4).
export class VinculoJaRealizado extends ErroDeDominio {
  constructor() {
    super('Esta atividade já foi realizada e não pode ser removida');
  }
}
