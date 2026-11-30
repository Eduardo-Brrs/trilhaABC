import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Falta o texto (Texto e Dinâmica, RF-06.3), o link (Vídeo, RF-06.4) ou um texto de questão: mensagem da RG01.
export class CampoDoFormatoObrigatorio extends ErroDeDominio {
  constructor() {
    super('Campo(s) obrigatório(s) não preenchido(s)');
  }
}
