import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Aparar, EmailNormalizado } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { Cpf } from '../../compartilhado/validacao/validador-cpf';
import { NomePessoa } from '../../compartilhado/validacao/validador-nome-pessoa';
import { Senha } from '../../compartilhado/validacao/validador-senha';
import { Telefone } from '../../compartilhado/validacao/validador-telefone';
import {
  MOTIVOS_RESPONSAVEL,
  PARENTESCOS,
  type MotivoDesativacaoResponsavel,
  type Parentesco,
  type StatusUsuario,
} from '../tipos';

// Campos do RF03 do documento de requisitos.
class DadosDoResponsavelDto {
  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @NomePessoa()
  nome!: string;

  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Cpf()
  cpf!: string;

  @IsIn(PARENTESCOS, { message: CAMPO_OBRIGATORIO })
  parentesco!: Parentesco;

  @EmailNormalizado()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @IsEmail({}, { message: CAMPO_INCORRETO })
  @MaxLength(120, { message: CAMPO_INCORRETO })
  email!: string;

  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Telefone()
  telefone!: string;
}

export class CadastrarResponsavelDto extends DadosDoResponsavelDto {
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Senha()
  senhaProvisoria!: string;
}

export class AlterarResponsavelDto extends DadosDoResponsavelDto {
  @IsIn(['ATIVO', 'DESATIVADO'], { message: CAMPO_OBRIGATORIO })
  status!: StatusUsuario;

  // RF-04.4: obrigatório ao desativar; ignorado quando ativo.
  @ValidateIf((dto: AlterarResponsavelDto) => dto.status === 'DESATIVADO')
  @IsIn(MOTIVOS_RESPONSAVEL, { message: CAMPO_OBRIGATORIO })
  motivoDesativacao?: MotivoDesativacaoResponsavel;

  @IsOptional()
  @IsBoolean({ message: CAMPO_INCORRETO })
  confirmarAlteracaoDeGuarda?: boolean;

  @IsOptional()
  @Senha()
  novaSenhaProvisoria?: string;
}

export class FiltroResponsaveisDto {
  @IsOptional()
  @Aparar()
  nome?: string;

  @IsOptional()
  @Aparar()
  cpf?: string;

  @IsOptional()
  @Aparar()
  email?: string;

  @IsOptional()
  @IsIn(['ATIVO', 'DESATIVADO', 'TODOS'], { message: CAMPO_INCORRETO })
  status?: StatusUsuario | 'TODOS';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}
