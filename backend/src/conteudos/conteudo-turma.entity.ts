import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('conteudo_turma')
export class ConteudoTurma {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ name: 'turma_id', type: 'integer' })
  turmaId!: number;

  @Column({ name: 'conteudo_id', type: 'integer' })
  conteudoId!: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  descricao!: string | null;

  @Column({ name: 'data_inicio', type: 'date' })
  dataInicio!: string;

  // Quando não informada, o service grava data_inicio + 6 dias (RF-07.3).
  @Column({ name: 'data_termino', type: 'date' })
  dataTermino!: string;
}
