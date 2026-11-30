import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { ANO, GESTOR, SUBSTITUTA } from './dados';

// Spec 0005: tela de Turmas.
test('o gestor cadastra uma turma escolhendo o professor e a vê na lista', async ({ page }) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Turmas' }).click();
  await expect(page.getByRole('heading', { name: 'Turmas', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Nome da turma *').fill('1º ano B');
  await escolher(page, 'Série *', '1º ano');
  await page.getByLabel('Ano letivo *').fill(String(ANO));
  await escolher(page, 'Professor responsável *', SUBSTITUTA.nome);
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  const linha = page.getByRole('row', { name: /1º ano B/ });
  await expect(linha).toContainText(SUBSTITUTA.nome);
  await expect(linha).toContainText('Ativa');
});

test('o filtro de ano letivo vem com o ano atual', async ({ page }) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.goto('/turmas');
  await expect(page.getByLabel('Ano letivo', { exact: true })).toHaveValue(String(ANO));
});

test('o item "Turmas" aparece no menu do gestor e não aparece para outros perfis', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Turmas' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();

  await entrarNoPainel(page, SUBSTITUTA.email);
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Turmas' })).toHaveCount(0);
});
