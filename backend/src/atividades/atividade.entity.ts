import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('atividade')
export class Atividade {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ type: 'varchar', length: 100 })
  titulo!: string;

  @Column({ name: 'conteudo_id', type: 'integer' })
  conteudoId!: number;

  @Column({ type: 'varchar', length: 10 })
  formato!: 'TEXTO' | 'QUESTOES' | 'DINAMICA' | 'VIDEO';

  @Column({ type: 'varchar', length: 300 })
  enunciado!: string;

  @Column({ type: 'varchar', length: 2000, nullable: true })
  texto!: string | null;

  @Column({ name: 'link_video', type: 'varchar', length: 255, nullable: true })
  linkVideo!: string | null;

  @Column({ name: 'duracao_minutos', type: 'smallint' })
  duracaoMinutos!: number;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  orientacoes!: string | null;

  @Column({ type: 'varchar', length: 10 })
  visibilidade!: 'GERAL' | 'EXCLUSIVA';

  @Column({ name: 'crianca_id', type: 'integer', nullable: true })
  criancaId!: number | null;

  @Column({ type: 'varchar', length: 20 })
  status!: 'ATIVA' | 'DESATIVADA';

  @Column({ name: 'criado_por', type: 'integer' })
  criadoPor!: number;
}
