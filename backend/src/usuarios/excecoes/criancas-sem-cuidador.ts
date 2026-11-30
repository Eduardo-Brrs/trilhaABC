import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';
import type { ItemPendente } from '../tipos';

// Crianças que ficariam sem cuidador/pedagogo ativo (RF-02.8). Leva a lista
// das crianças para a tela pedir o novo cuidador de cada uma.
export class CriancasSemCuidador extends ErroDeDominio {
  constructor(readonly criancas: ItemPendente[]) {
    super(
      `As crianças ${criancas.map((c) => c.nome).join(', ')} ficarão sem cuidador/pedagogo. Selecione o novo cuidador/pedagogo de cada uma para continuar`,
    );
  }
}
