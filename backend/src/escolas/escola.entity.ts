import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('escola')
export class Escola {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'codigo_inep', type: 'char', length: 8 })
  codigoInep!: string;

  @Column({ type: 'varchar', length: 120 })
  nome!: string;

  @Column({ type: 'varchar', length: 120 })
  email!: string;

  @Column({ type: 'varchar', length: 15 })
  telefone!: string;

  @Column({ type: 'char', length: 9 })
  cep!: string;

  @Column({ type: 'varchar', length: 120 })
  logradouro!: string;

  @Column({ type: 'varchar', length: 10, nullable: true })
  numero!: string | null;

  @Column({ name: 'sem_numero', type: 'boolean', default: false })
  semNumero!: boolean;

  @Column({ type: 'varchar', length: 120, nullable: true })
  complemento!: string | null;

  @Column({ type: 'varchar', length: 120 })
  bairro!: string;

  @Column({ type: 'char', length: 2 })
  uf!: string;

  @Column({ type: 'varchar', length: 120 })
  municipio!: string;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVA' | 'DESATIVADA';

  @Column({ name: 'criado_em', type: 'timestamptz', default: () => 'now()' })
  criadoEm!: Date;
}
