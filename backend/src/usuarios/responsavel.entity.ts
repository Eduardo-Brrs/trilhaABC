import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('responsavel')
export class Responsavel {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'usuario_id', type: 'integer' })
  usuarioId!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'char', length: 11 })
  cpf!: string;

  @Column({ type: 'varchar', length: 10 })
  parentesco!: 'PAI' | 'MAE' | 'TUTOR';

  @Column({ name: 'motivo_desativacao', type: 'varchar', length: 30, nullable: true })
  motivoDesativacao!:
    'SOLICITACAO_DO_RESPONSAVEL' | 'ALTERACAO_DE_GUARDA' | 'SAIDA_DA_ESCOLA' | 'OUTRO' | null;
}
