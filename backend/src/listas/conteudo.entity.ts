import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Lista de Conteúdo da escola (RF27 do documento de requisitos).
@Entity('conteudo')
export class Conteudo {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 60 })
  nome!: string;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVA' | 'DESATIVADA';
}
