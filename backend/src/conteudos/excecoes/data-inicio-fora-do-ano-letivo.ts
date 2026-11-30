import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Data de início fora do ano letivo da turma (RF-07.2).
export class DataInicioForaDoAnoLetivo extends ErroDeDominio {
  constructor() {
    super('A data de início deve estar dentro do ano letivo da turma');
  }
}
