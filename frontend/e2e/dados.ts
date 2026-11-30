// Usuários criados pelo preparar.ts no banco de teste.
export const SENHA = 'senha123';
export const GESTOR = { email: 'pw-gestor@escola.br', nome: 'Rosa Melo' };
export const PROVISORIO = { email: 'pw-provisorio@escola.br', nome: 'Paulo Reis' };
export const PROFESSOR = { email: 'pw-professor@escola.br', nome: 'Carlos Souza' };
export const SUBSTITUTA = { email: 'pw-substituta@escola.br', nome: 'Lia Costa' };
export const TURMA_DO_PROFESSOR = 'Pré II A';
export const CUIDADOR = { email: 'pw-cuidador@escola.br', nome: 'Bia Rocha' };
export const RESPONSAVEL = { email: 'pw-responsavel@escola.br', nome: 'Maria Silva' };
export const OUTRO_RESPONSAVEL = { email: 'pw-responsavel2@escola.br', nome: 'João Pereira' };
/** Criança de RESPONSAVEL e outra de OUTRO_RESPONSAVEL, ambas do CUIDADOR. */
export const CRIANCA = 'Lucas Silva';
export const OUTRA_CRIANCA = 'Mia Souza';

/** Ano atual no horário de Brasília. */
export const ANO = Number(
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
    new Date(),
  ),
);

/** Atividades do CUIDADOR. As três primeiras estão vinculadas a OUTRA_CRIANCA. */
export const ATIVIDADE_QUESTOES = 'Descobrindo a letra A';
export const ATIVIDADE_VIDEO = 'Vídeo das vogais';
export const ATIVIDADE_REALIZADA = 'Contando até cinco';
export const OBSERVACAO_REALIZADA = 'Gostou muito da atividade';
/** Gerais, sem vínculo: para a vinculação. */
export const LIVRES = ['Cores e formas', 'Rimas divertidas'];
