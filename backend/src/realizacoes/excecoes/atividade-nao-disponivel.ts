import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Atividade não vinculada à criança ou já concluída: a tela mostra o erro inesperado (RG13).
export class AtividadeNaoDisponivel extends ErroDeDominio {
  constructor() {
    super('Atividade não disponível');
  }
}
