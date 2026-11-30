import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Atividade já vinculada à criança (RF-08.3): mensagem da RG01.
export class AtividadeJaVinculada extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
