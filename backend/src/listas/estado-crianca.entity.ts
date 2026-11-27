import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Lista de Estado da criança da escola (RF27 do documento de requisitos).
@Entity('estado_crianca')
export class EstadoCrianca {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 60 })
  nome!: string;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVA' | 'DESATIVADA';
}
