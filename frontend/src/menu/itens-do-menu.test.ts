import { itensDoMenu, type ItemDoMenu } from './itens-do-menu';

describe('itensDoMenu', () => {
  const itens: ItemDoMenu[] = [
    { rotulo: 'Profissionais', caminho: '/profissionais', perfis: ['GESTOR'] },
    { rotulo: 'Atividades', caminho: '/atividades', perfis: ['CUIDADOR'] },
    { rotulo: 'Acompanhamento', caminho: '/acompanhamento', perfis: ['GESTOR', 'CUIDADOR'] },
  ];

  it('mostra apenas os itens dos perfis do usuário', () => {
    expect(itensDoMenu(['GESTOR'], itens).map((i) => i.rotulo)).toEqual([
      'Profissionais',
      'Acompanhamento',
    ]);
    expect(itensDoMenu(['RESPONSAVEL'], itens)).toEqual([]);
  });

  it('quem tem mais de um perfil vê os itens de todos eles', () => {
    expect(itensDoMenu(['GESTOR', 'CUIDADOR'], itens)).toHaveLength(3);
  });
});
