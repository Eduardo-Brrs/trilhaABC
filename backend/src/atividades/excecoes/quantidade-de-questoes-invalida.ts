import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Fora de 1 a 5 questões ou de 2 a 4 alternativas (RF-06.5): mensagem da RG01.
export class QuantidadeDeQuestoesInvalida extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
