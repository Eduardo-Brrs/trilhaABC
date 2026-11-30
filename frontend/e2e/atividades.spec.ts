import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { CUIDADOR, GESTOR } from './dados';

// Spec 0008: tela de Atividades.
test('o cuidador cadastra uma atividade de Questões, com a resposta correta marcada, e a vê na lista', async ({
  page,
}) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Atividades', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Atividades', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Título *').fill('Sílabas com B');
  await escolher(page, 'Conteúdo *', 'Sílabas');
  await escolher(page, 'Formato *', 'Questões');
  await page.getByLabel('Enunciado *').fill('Escolha a figura que começa com B');
  await page.getByLabel('Pergunta 1 *').fill('Qual palavra começa com B?');
  await page.getByLabel('Alternativa 1 da pergunta 1').fill('Bola');
  await page.getByLabel('Alternativa 2 da pergunta 1').fill('Casa');
  await page.getByLabel('Alternativa 1 é a correta').check();
  await page.getByLabel('Duração estimada (min) *').fill('10');
  await escolher(page, 'Visibilidade *', 'Geral');
  await semViolacoesDeAcessibilidade(page);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  const linha = page.getByRole('row', { name: /Sílabas com B/ });
  await expect(linha).toContainText('Questões');
  await expect(linha.getByRole('button', { name: 'Editar Sílabas com B' })).toBeVisible();
});

test('trocar o formato para Vídeo mostra o campo do link e esconde as questões', async ({
  page,
}) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await page.goto('/atividades');
  await escolher(page, 'Formato *', 'Questões');
  await expect(page.getByLabel('Pergunta 1 *')).toBeVisible();
  await escolher(page, 'Formato *', 'Vídeo');
  await expect(page.getByLabel('Link do vídeo *')).toBeVisible();
  await expect(page.getByLabel('Pergunta 1 *')).toHaveCount(0);
});

test('o item "Atividades" aparece no menu do cuidador e não aparece para outros perfis', async ({
  page,
}) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Atividades', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();
  await entrarNoPainel(page, GESTOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Atividades', exact: true }),
  ).toHaveCount(0);
});
