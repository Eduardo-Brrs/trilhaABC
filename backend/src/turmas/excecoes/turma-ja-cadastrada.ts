import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Mesmo nome no mesmo ano letivo da escola (RF-03.2).
export class TurmaJaCadastrada extends ErroDeDominio {
  constructor() {
    super('Já existe uma turma com esse nome neste ano letivo');
  }
}
