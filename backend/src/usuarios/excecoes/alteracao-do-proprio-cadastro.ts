import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// O gestor não desativa nem retira de si o perfil Gestor (RF-02.10).
export class AlteracaoDoProprioCadastro extends ErroDeDominio {
  constructor() {
    super('Você não pode desativar o próprio cadastro nem retirar de si o perfil Gestor');
  }
}
