import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('realizacao_resposta')
export class RealizacaoResposta {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'realizacao_id', type: 'integer' })
  realizacaoId!: number;

  @Column({ name: 'atividade_id', type: 'integer' })
  atividadeId!: number;

  @Column({ name: 'questao_id', type: 'integer' })
  questaoId!: number;

  @Column({ name: 'alternativa_id', type: 'integer' })
  alternativaId!: number;
}
