import { Entity, PrimaryColumn } from 'typeorm';

// Tabela de ligação com chave primária composta (exceção do ADR 0017).
@Entity('crianca_responsavel')
export class CriancaResponsavel {
  @PrimaryColumn({ name: 'crianca_id', type: 'integer' })
  criancaId!: number;

  @PrimaryColumn({ name: 'responsavel_id', type: 'integer' })
  responsavelId!: number;
}
