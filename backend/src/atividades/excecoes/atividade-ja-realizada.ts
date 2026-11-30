import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Mudança no formato ou nas questões de atividade já realizada (RF-06.11): mensagem da RG01.
export class AtividadeJaRealizada extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
