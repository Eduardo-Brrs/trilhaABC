import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// A escola ficaria sem gestor ativo (RF-02.6).
export class UltimoGestorAtivo extends ErroDeDominio {
  constructor() {
    super('A escola precisa ter ao menos um gestor ativo');
  }
}
