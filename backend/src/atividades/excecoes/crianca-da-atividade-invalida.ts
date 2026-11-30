import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Criança da atividade exclusiva desativada ou não vinculada ao cuidador (RF-06.7): mensagem da RG01.
export class CriancaDaAtividadeInvalida extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
