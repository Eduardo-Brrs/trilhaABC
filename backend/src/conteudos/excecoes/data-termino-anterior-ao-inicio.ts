import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Término anterior ao início (RF-07.3): mensagem da RG01.
export class DataTerminoAnteriorAoInicio extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
