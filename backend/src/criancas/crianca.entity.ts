import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type NivelAlfabetizacao = 'PRE_SILABICO' | 'SILABICO' | 'SILABICO_ALFABETICO' | 'ALFABETICO';

@Entity('crianca')
export class Crianca {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 120 })
  nome!: string;

  @Column({ name: 'data_nascimento', type: 'date' })
  dataNascimento!: string;

  @Column({ name: 'turma_id', type: 'integer' })
  turmaId!: number;

  @Column({ name: 'nivel_alfabetizacao', type: 'varchar', length: 25 })
  nivelAlfabetizacao!: NivelAlfabetizacao;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVO' | 'DESATIVADO';

  @Column({ name: 'motivo_desativacao', type: 'varchar', length: 30, nullable: true })
  motivoDesativacao!:
    'SAIDA_DA_ESCOLA' | 'TRANSFERENCIA' | 'SEM_RESPONSAVEL_ATIVO' | 'OUTRO' | null;
}
