import type { Perfil } from './perfil';

export interface DadosDoUsuarioAutenticado {
  id: number;
  escolaId: number;
  nome: string;
  deveTrocarSenha: boolean;
  perfis: Perfil[];
  profissionalId: number | null;
  responsavelId: number | null;
}

// Usuário da requisição (Spec 0003). Encapsulamento: os dados ficam em campos
// privados, só com leitura de fora, e os perfis saem como cópia, para que
// ninguém altere os perfis do objeto. O acesso às regras é pelos métodos.
export class UsuarioAutenticado {
  readonly #id: number;
  readonly #escolaId: number;
  readonly #nome: string;
  readonly #deveTrocarSenha: boolean;
  readonly #perfis: readonly Perfil[];
  readonly #profissionalId: number | null;
  readonly #responsavelId: number | null;

  constructor(dados: DadosDoUsuarioAutenticado) {
    this.#id = dados.id;
    this.#escolaId = dados.escolaId;
    this.#nome = dados.nome;
    this.#deveTrocarSenha = dados.deveTrocarSenha;
    this.#perfis = [...dados.perfis];
    this.#profissionalId = dados.profissionalId;
    this.#responsavelId = dados.responsavelId;
  }

  get id(): number {
    return this.#id;
  }

  get escolaId(): number {
    return this.#escolaId;
  }

  get nome(): string {
    return this.#nome;
  }

  get deveTrocarSenha(): boolean {
    return this.#deveTrocarSenha;
  }

  get profissionalId(): number | null {
    return this.#profissionalId;
  }

  get responsavelId(): number | null {
    return this.#responsavelId;
  }

  /** Cópia da lista: alterá-la não muda os perfis do usuário. */
  get perfis(): Perfil[] {
    return [...this.#perfis];
  }

  temPerfil(perfil: Perfil): boolean {
    return this.#perfis.includes(perfil);
  }

  temAlgumPerfil(perfis: readonly Perfil[]): boolean {
    return perfis.some((perfil) => this.temPerfil(perfil));
  }
}
