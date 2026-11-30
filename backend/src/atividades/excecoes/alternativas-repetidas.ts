import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Alternativas iguais na mesma questão, sem diferenciar maiúsculas e acentos (RF-06.5).
export class AlternativasRepetidas extends ErroDeDominio {
  constructor() {
    super('As alternativas de uma questão não podem ser iguais');
  }
}
