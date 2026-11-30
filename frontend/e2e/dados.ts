// Usuários criados pelo preparar.ts no banco de teste.
export const SENHA = 'senha123';
export const GESTOR = { email: 'pw-gestor@escola.br', nome: 'Rosa Melo' };
export const PROVISORIO = { email: 'pw-provisorio@escola.br', nome: 'Paulo Reis' };
export const PROFESSOR = { email: 'pw-professor@escola.br', nome: 'Carlos Souza' };
export const SUBSTITUTA = { email: 'pw-substituta@escola.br', nome: 'Lia Costa' };
export const TURMA_DO_PROFESSOR = 'Pré II A';

/** Ano atual no horário de Brasília. */
export const ANO = Number(
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
    new Date(),
  ),
);
