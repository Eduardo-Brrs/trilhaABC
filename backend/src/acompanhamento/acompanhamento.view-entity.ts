import { ViewColumn, ViewEntity } from 'typeorm';

// Leitura da view vw_acompanhamento (RF-10), criada pela migration 0008.
// Uma linha por atividade vinculada a uma criança.
@ViewEntity({ name: 'vw_acompanhamento', synchronize: false })
export class Acompanhamento {
  @ViewColumn({ name: 'escola_id' })
  escolaId!: number;

  @ViewColumn({ name: 'crianca_id' })
  criancaId!: number;

  @ViewColumn({ name: 'crianca_nome' })
  criancaNome!: string;

  @ViewColumn({ name: 'atividade_id' })
  atividadeId!: number;

  @ViewColumn({ name: 'atividade_titulo' })
  atividadeTitulo!: string;

  @ViewColumn()
  formato!: string;

  @ViewColumn({ name: 'conteudo_nome' })
  conteudoNome!: string;

  @ViewColumn()
  situacao!: 'CONCLUIDA' | 'NAO_CONCLUIDA';

  @ViewColumn({ name: 'concluida_em' })
  concluidaEm!: Date | null;

  @ViewColumn()
  tempo!: unknown;

  @ViewColumn()
  acertos!: string | null;

  @ViewColumn({ name: 'total_questoes' })
  totalQuestoes!: string | null;

  @ViewColumn({ name: 'registrado_por_nome' })
  registradoPorNome!: string | null;

  @ViewColumn()
  atencao!: number | null;

  @ViewColumn()
  engajamento!: number | null;

  @ViewColumn()
  interesse!: number | null;

  @ViewColumn({ name: 'estado_antes' })
  estadoAntes!: string | null;

  @ViewColumn({ name: 'estado_depois' })
  estadoDepois!: string | null;

  @ViewColumn()
  observacoes!: string | null;
}
