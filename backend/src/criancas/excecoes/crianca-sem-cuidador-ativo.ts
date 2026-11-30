import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// A criança só fica ativa com um cuidador/pedagogo ativo (RF-05.10).
export class CriancaSemCuidadorAtivo extends ErroDeDominio {
  constructor() {
    super('A criança precisa ter ao menos um cuidador/pedagogo ativo');
  }
}
