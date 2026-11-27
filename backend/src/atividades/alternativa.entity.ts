import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('alternativa')
export class Alternativa {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'questao_id', type: 'integer' })
  questaoId!: number;

  @Column({ type: 'smallint' })
  ordem!: number;

  @Column({ type: 'varchar', length: 100 })
  texto!: string;

  @Column({ type: 'boolean' })
  correta!: boolean;
}
