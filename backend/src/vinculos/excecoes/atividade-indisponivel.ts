import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Atividade desativada, exclusiva de outra criança ou de outra escola (RF-08.1 e RF-06.9): mensagem da RG01.
export class AtividadeIndisponivel extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
