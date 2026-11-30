import type { Perfil } from '@/auth/autenticacao';

export interface ItemDoMenu {
  rotulo: string;
  caminho: string;
  perfis: Perfil[];
}

// Itens do menu lateral. Cada spec acrescenta o seu item quando for
// implementada, para o menu nunca apontar para uma tela que não existe
// (Spec 0003).
export const ITENS_DO_MENU: ItemDoMenu[] = [
  { rotulo: 'Profissionais', caminho: '/profissionais', perfis: ['GESTOR'] },
  { rotulo: 'Turmas', caminho: '/turmas', perfis: ['GESTOR'] },
  { rotulo: 'Responsáveis', caminho: '/responsaveis', perfis: ['GESTOR'] },
  { rotulo: 'Atividades', caminho: '/atividades', perfis: ['CUIDADOR'] },
  { rotulo: 'Conteúdos da turma', caminho: '/conteudos-turma', perfis: ['PROFESSOR'] },
  { rotulo: 'Vincular atividades', caminho: '/vincular', perfis: ['CUIDADOR'] },
  { rotulo: 'Realizar atividades', caminho: '/realizar', perfis: ['RESPONSAVEL'] },
  {
    rotulo: 'Acompanhamento',
    caminho: '/acompanhamento',
    perfis: ['GESTOR', 'PROFESSOR', 'CUIDADOR'],
  },
  {
    rotulo: 'Crianças',
    caminho: '/criancas',
    perfis: ['GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL'],
  },
];

/** Apenas os itens dos perfis do usuário (RF-01.8). */
export function itensDoMenu(
  perfis: readonly Perfil[],
  itens: readonly ItemDoMenu[] = ITENS_DO_MENU,
): ItemDoMenu[] {
  return itens.filter((item) => item.perfis.some((perfil) => perfis.includes(perfil)));
}
