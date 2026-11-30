import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Questão ou alternativa existente deixada de fora (RF-06.11): mensagem da RG01.
export class QuestaoNaoPodeSerRetirada extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
