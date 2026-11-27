import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import type { NivelAlfabetizacao } from './crianca.entity';

// Preenchida apenas pela trigger trg_historico_nivel_crianca; a API só lê.
@Entity('historico_nivel_crianca')
export class HistoricoNivelCrianca {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })
  id!: number;

  @Column({ name: 'escola_id', type: 'integer' })
  escolaId!: number;

  @Column({ name: 'crianca_id', type: 'integer' })
  criancaId!: number;

  @Column({ name: 'nivel_anterior', type: 'varchar', length: 25 })
  nivelAnterior!: NivelAlfabetizacao;

  @Column({ name: 'nivel_novo', type: 'varchar', length: 25 })
  nivelNovo!: NivelAlfabetizacao;

  @Column({ name: 'alterado_por', type: 'integer' })
  alteradoPor!: number;

  @Column({ name: 'alterado_em', type: 'timestamptz', default: () => 'now()' })
  alteradoEm!: Date;
}
