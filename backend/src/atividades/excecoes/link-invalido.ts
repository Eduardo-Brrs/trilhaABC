import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Link de vídeo que não começa com https:// (RF-06.4).
export class LinkInvalido extends ErroDeDominio {
  constructor() {
    super('Informe um link válido, iniciando com https://');
  }
}
