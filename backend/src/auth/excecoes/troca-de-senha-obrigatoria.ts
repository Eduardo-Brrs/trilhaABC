import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Usuário com senha provisória numa rota não liberada (RF-01.9). Sem mensagem na tela.
export class TrocaDeSenhaObrigatoria extends ErroDeDominio {
  constructor() {
    super('Troca de senha obrigatória');
  }
}
