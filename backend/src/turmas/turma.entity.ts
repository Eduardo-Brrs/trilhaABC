import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('turma')
export class Turma {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 60 })
  nome!: string;

  @Column({ type: 'varchar', length: 20 })
  serie!: 'PRE_ESCOLA_I' | 'PRE_ESCOLA_II' | 'ANO_1' | 'ANO_2' | 'ANO_3';

  @Column({ name: 'ano_letivo', type: 'smallint' })
  anoLetivo!: number;

  @Column({ name: 'professor_id', type: 'integer' })
  professorId!: number;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVA' | 'DESATIVADA';
}
