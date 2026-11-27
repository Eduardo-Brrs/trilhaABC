import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Uma realização por vínculo; a existência dela indica a atividade concluída.
@Entity('realizacao')
export class Realizacao {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ name: 'crianca_id', type: 'integer' })
  criancaId!: number;

  @Column({ name: 'atividade_id', type: 'integer' })
  atividadeId!: number;

  // Id do responsável que registrou.
  @Column({ name: 'registrado_por', type: 'integer' })
  registradoPor!: number;

  @Column({ name: 'iniciada_em', type: 'timestamptz' })
  iniciadaEm!: Date;

  @Column({ name: 'concluida_em', type: 'timestamptz' })
  concluidaEm!: Date;

  @Column({ type: 'smallint' })
  atencao!: number;

  @Column({ type: 'smallint' })
  engajamento!: number;

  @Column({ type: 'smallint' })
  interesse!: number;

  @Column({ name: 'estado_antes_id', type: 'integer' })
  estadoAntesId!: number;

  @Column({ name: 'estado_depois_id', type: 'integer' })
  estadoDepoisId!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  observacoes!: string | null;
}
