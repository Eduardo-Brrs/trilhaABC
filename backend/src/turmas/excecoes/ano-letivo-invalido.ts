import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Fora do ano anterior ao seguinte ao atual (RF-03.3): mensagem da RG01.
export class AnoLetivoInvalido extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
