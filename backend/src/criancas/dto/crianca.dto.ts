import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  Min,
  ValidateIf,
} from 'class-validator';
import { Aparar } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { NomePessoa } from '../../compartilhado/validacao/validador-nome-pessoa';
import {
  MOTIVOS_CRIANCA,
  NIVEIS,
  type MotivoDesativacaoCrianca,
  type NivelAlfabetizacao,
  type StatusCrianca,
} from '../tipos';

// Campos do RF05 do documento de requisitos.
class DadosDaCriancaDto {
  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @NomePessoa()
  nome!: string;

  // AAAA-MM-DD, aceitando só datas existentes (RG07).
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @IsISO8601({ strict: true, strictSeparator: true }, { message: CAMPO_INCORRETO })
  dataNascimento!: string;

  @IsIn(NIVEIS, { message: CAMPO_OBRIGATORIO })
  nivelAlfabetizacao!: NivelAlfabetizacao;

  @IsArray({ message: CAMPO_OBRIGATORIO })
  @ArrayMinSize(1, { message: CAMPO_OBRIGATORIO })
  @ArrayUnique({ message: CAMPO_INCORRETO })
  @IsInt({ each: true, message: CAMPO_INCORRETO })
  cuidadores!: number[];
}

export class CadastrarCriancaDto extends DadosDaCriancaDto {
  @IsInt({ message: CAMPO_OBRIGATORIO })
  turmaId!: number;

  @IsArray({ message: CAMPO_OBRIGATORIO })
  @ArrayMinSize(1, { message: CAMPO_OBRIGATORIO })
  @ArrayUnique({ message: CAMPO_INCORRETO })
  @IsInt({ each: true, message: CAMPO_INCORRETO })
  responsaveis!: number[];
}

export class AlterarCriancaDto extends DadosDaCriancaDto {
  @IsOptional()
  @IsArray({ message: CAMPO_INCORRETO })
  @ArrayUnique({ message: CAMPO_INCORRETO })
  @IsInt({ each: true, message: CAMPO_INCORRETO })
  novosResponsaveis?: number[];

  @IsIn(['ATIVO', 'DESATIVADO'], { message: CAMPO_OBRIGATORIO })
  status!: StatusCrianca;

  // RF-05.9: obrigatório ao desativar; ignorado quando ativo.
  @ValidateIf((dto: AlterarCriancaDto) => dto.status === 'DESATIVADO')
  @IsIn(MOTIVOS_CRIANCA, { message: CAMPO_OBRIGATORIO })
  motivoDesativacao?: MotivoDesativacaoCrianca;
}

export class AlterarNivelDto {
  @IsIn(NIVEIS, { message: CAMPO_OBRIGATORIO })
  nivelAlfabetizacao!: NivelAlfabetizacao;
}

export class FiltroCriancasDto {
  @IsOptional()
  @Aparar()
  nome?: string;

  @IsOptional()
  @IsIn(['ATIVO', 'DESATIVADO', 'TODOS'], { message: CAMPO_INCORRETO })
  status?: StatusCrianca | 'TODOS';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}
