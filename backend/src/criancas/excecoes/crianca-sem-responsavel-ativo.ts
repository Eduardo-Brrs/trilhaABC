import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// A criança só fica ativa com um responsável ativo (RF-05.10).
export class CriancaSemResponsavelAtivo extends ErroDeDominio {
  constructor() {
    super('A criança precisa ter ao menos um responsável ativo');
  }
}
