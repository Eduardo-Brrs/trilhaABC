import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Data futura ou idade fora de 4 a 8 anos na data de hoje (RF-05.2).
export class IdadeForaDaFaixa extends ErroDeDominio {
  constructor() {
    super('Informe uma data de nascimento válida (idade entre 4 e 8 anos)');
  }
}
