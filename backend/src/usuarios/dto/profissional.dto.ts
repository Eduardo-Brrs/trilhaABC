import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Aparar, EmailNormalizado } from '../../compartilhado/validacao/aparar';
import { CAMPO_INCORRETO, CAMPO_OBRIGATORIO } from '../../compartilhado/validacao/mensagens';
import { Cpf } from '../../compartilhado/validacao/validador-cpf';
import { NomePessoa } from '../../compartilhado/validacao/validador-nome-pessoa';
import { Senha } from '../../compartilhado/validacao/validador-senha';
import { Telefone } from '../../compartilhado/validacao/validador-telefone';
import type { PerfilProfissional, StatusUsuario } from '../tipos';

const PERFIS: PerfilProfissional[] = ['GESTOR', 'PROFESSOR', 'CUIDADOR'];

// Campos comuns ao cadastro e à alteração (RF16 do documento de requisitos).
class DadosDoProfissionalDto {
  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @NomePessoa()
  nome!: string;

  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Cpf()
  cpf!: string;

  @EmailNormalizado()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @IsEmail({}, { message: CAMPO_INCORRETO })
  @MaxLength(120, { message: CAMPO_INCORRETO })
  email!: string;

  @Aparar()
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Telefone()
  telefone!: string;

  @IsArray({ message: CAMPO_OBRIGATORIO })
  @ArrayMinSize(1, { message: CAMPO_OBRIGATORIO })
  @ArrayUnique({ message: CAMPO_INCORRETO })
  @IsIn(PERFIS, { each: true, message: CAMPO_INCORRETO })
  perfis!: PerfilProfissional[];
}

export class CadastrarProfissionalDto extends DadosDoProfissionalDto {
  @IsNotEmpty({ message: CAMPO_OBRIGATORIO })
  @Senha()
  senhaProvisoria!: string;
}

class SubstituicaoDeTurmaDto {
  @IsInt({ message: CAMPO_INCORRETO })
  turmaId!: number;

  @IsInt({ message: CAMPO_INCORRETO })
  professorId!: number;
}

class SubstituicaoDeCriancaDto {
  @IsInt({ message: CAMPO_INCORRETO })
  criancaId!: number;

  @IsInt({ message: CAMPO_INCORRETO })
  cuidadorId!: number;
}

class SubstituicoesDto {
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SubstituicaoDeTurmaDto)
  turmas?: SubstituicaoDeTurmaDto[];

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SubstituicaoDeCriancaDto)
  criancas?: SubstituicaoDeCriancaDto[];
}

export class AlterarProfissionalDto extends DadosDoProfissionalDto {
  @IsIn(['ATIVO', 'DESATIVADO'], { message: CAMPO_OBRIGATORIO })
  status!: StatusUsuario;

  @IsOptional()
  @Senha()
  novaSenhaProvisoria?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => SubstituicoesDto)
  substituicoes?: SubstituicoesDto;
}

export class FiltroProfissionaisDto {
  @IsOptional()
  @Aparar()
  nome?: string;

  @IsOptional()
  @Aparar()
  cpf?: string;

  @IsOptional()
  @IsIn(PERFIS, { message: CAMPO_INCORRETO })
  perfil?: PerfilProfissional;

  @IsOptional()
  @IsIn(['ATIVO', 'DESATIVADO', 'TODOS'], { message: CAMPO_INCORRETO })
  status?: StatusUsuario | 'TODOS';

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: CAMPO_INCORRETO })
  @Min(1, { message: CAMPO_INCORRETO })
  pagina?: number;
}

export class OpcoesDto {
  @IsIn(PERFIS, { message: CAMPO_INCORRETO })
  perfil!: PerfilProfissional;
}
