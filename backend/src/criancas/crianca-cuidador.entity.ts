import { Entity, PrimaryColumn } from 'typeorm';

// Tabela de ligação com chave primária composta (exceção do ADR 0017).
@Entity('crianca_cuidador')
export class CriancaCuidador {
  @PrimaryColumn({ name: 'crianca_id', type: 'integer' })
  criancaId!: number;

  @PrimaryColumn({ name: 'profissional_id', type: 'integer' })
  profissionalId!: number;
}
