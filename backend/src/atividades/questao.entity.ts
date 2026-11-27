import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('questao')
export class Questao {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'atividade_id', type: 'integer' })
  atividadeId!: number;

  @Column({ type: 'smallint' })
  ordem!: number;

  @Column({ type: 'varchar', length: 300 })
  pergunta!: string;
}
