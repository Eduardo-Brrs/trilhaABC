import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('vinculo_atividade')
export class VinculoAtividade {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ name: 'crianca_id', type: 'integer' })
  criancaId!: number;

  @Column({ name: 'atividade_id', type: 'integer' })
  atividadeId!: number;

  @Column({ name: 'conteudo_turma_id', type: 'integer', nullable: true })
  conteudoTurmaId!: number | null;

  @Column({ name: 'vinculado_por', type: 'integer' })
  vinculadoPor!: number;

  @Column({ name: 'vinculado_em', type: 'timestamptz', default: () => 'now()' })
  vinculadoEm!: Date;
}
