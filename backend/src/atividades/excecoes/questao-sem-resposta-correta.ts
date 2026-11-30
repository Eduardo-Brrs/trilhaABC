import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Questão sem resposta correta ou com mais de uma (RF-06.5).
export class QuestaoSemRespostaCorreta extends ErroDeDominio {
  constructor() {
    super('Selecione a resposta correta de cada questão');
  }
}
