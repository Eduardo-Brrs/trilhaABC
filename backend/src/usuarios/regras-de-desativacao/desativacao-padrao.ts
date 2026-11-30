import { Injectable } from '@nestjs/common';
import { UltimoResponsavelDaCrianca } from '../excecoes/ultimo-responsavel-da-crianca';
import type { ItemPendente, MotivoDesativacaoResponsavel } from '../tipos';
import { RegraDeDesativacao, type ContextoDeDesativacao } from './regra-de-desativacao';

// Solicitação, saída da escola e outro motivo: nenhuma criança pode ficar sem
// responsável ativo (RF-04.5).
@Injectable()
export class DesativacaoPadrao extends RegraDeDesativacao {
  readonly motivos: MotivoDesativacaoResponsavel[] = [
    'SOLICITACAO_DO_RESPONSAVEL',
    'SAIDA_DA_ESCOLA',
    'OUTRO',
  ];

  verificar(contexto: ContextoDeDesativacao): ItemPendente[] {
    if (contexto.criancasSemOutroResponsavel.length > 0) throw new UltimoResponsavelDaCrianca();
    return [];
  }
}
