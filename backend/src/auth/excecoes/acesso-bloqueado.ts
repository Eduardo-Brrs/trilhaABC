import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Cinco tentativas erradas seguidas: bloqueio de 15 minutos (RF-01.3).
export class AcessoBloqueado extends ErroDeDominio {
  constructor() {
    super(
      'Acesso bloqueado temporariamente por excesso de tentativas. Tente novamente em 15 minutos',
    );
  }
}
