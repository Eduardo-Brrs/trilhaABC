import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';

// Turma com crianças ativas não pode ser desativada (RF-03.6).
export class TurmaComCriancasAtivas extends ErroDeDominio {
  constructor() {
    super(
      'Esta turma possui crianças ativas. Mova as crianças para outra turma antes de desativá-la',
    );
  }
}
