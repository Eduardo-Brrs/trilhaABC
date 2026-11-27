import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Sessão do login (ADR 0007): o id vai dentro do JWT.
@Entity('sessao')
export class Sessao {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'usuario_id', type: 'integer' })
  usuarioId!: number;

  @Column({ name: 'criada_em', type: 'timestamptz', default: () => 'now()' })
  criadaEm!: Date;

  @Column({ name: 'ultimo_uso_em', type: 'timestamptz', default: () => 'now()' })
  ultimoUsoEm!: Date;

  @Column({ name: 'revogada_em', type: 'timestamptz', nullable: true })
  revogadaEm!: Date | null;
}
