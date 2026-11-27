import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// Dados comuns a profissionais e responsáveis, incluindo o login.
@Entity('usuario')
export class Usuario {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 120 })
  nome!: string;

  @Column({ type: 'varchar', length: 120 })
  email!: string;

  @Column({ type: 'varchar', length: 15 })
  telefone!: string;

  @Column({ name: 'senha_hash', type: 'varchar', length: 60 })
  senhaHash!: string;

  @Column({ name: 'deve_trocar_senha', type: 'boolean', default: true })
  deveTrocarSenha!: boolean;

  @Column({ name: 'tentativas_falhas', type: 'smallint', default: 0 })
  tentativasFalhas!: number;

  @Column({ name: 'bloqueado_ate', type: 'timestamptz', nullable: true })
  bloqueadoAte!: Date | null;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVO' | 'DESATIVADO';

  @Column({ name: 'criado_em', type: 'timestamptz', default: () => 'now()' })
  criadoEm!: Date;
}
