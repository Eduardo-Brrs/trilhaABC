import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('profissional')
export class Profissional {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'usuario_id', type: 'integer' })
  usuarioId!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  // Sem máscara (RG04 do documento de requisitos).
  @Column({ type: 'char', length: 11 })
  cpf!: string;
}
