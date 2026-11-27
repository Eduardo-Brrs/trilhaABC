import { Entity, PrimaryColumn } from 'typeorm';

// Tabela de ligação com chave primária composta (exceção do ADR 0017).
@Entity('profissional_perfil')
export class ProfissionalPerfil {
  @PrimaryColumn({ name: 'profissional_id', type: 'integer' })
  profissionalId!: number;

  @PrimaryColumn({ type: 'varchar', length: 20 })
  perfil!: 'GESTOR' | 'PROFESSOR' | 'CUIDADOR';
}
