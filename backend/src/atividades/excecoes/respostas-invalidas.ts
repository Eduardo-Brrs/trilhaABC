import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Resposta de questão de outra atividade, alternativa de outra questão, duas
// respostas na mesma questão, ou resposta num formato sem questões (RF-09.3):
// mensagem da RG01.
export class RespostasInvalidas extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
