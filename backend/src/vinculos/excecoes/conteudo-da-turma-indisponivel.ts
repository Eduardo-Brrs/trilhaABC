import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Conteúdo de outra turma ou encerrado (RF-08.2): mensagem da RG01.
export class ConteudoDaTurmaIndisponivel extends ErroDeDominio {
  constructor() {
    super('Campo preenchido incorretamente');
  }
}
