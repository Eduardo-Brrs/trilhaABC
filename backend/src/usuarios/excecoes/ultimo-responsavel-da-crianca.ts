import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Alguma criança ficaria sem responsável ativo (RF-04.5).
export class UltimoResponsavelDaCrianca extends ErroDeDominio {
  constructor() {
    super(
      'A criança precisa ter ao menos um responsável ativo. Cadastre outro responsável antes de desativar ou informe o motivo Alteração de guarda',
    );
  }
}
