import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { GESTOR, PROVISORIO, SENHA } from './dados';

async function entrar(page: Page, email: string, senha: string): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('E-mail *').fill(email);
  await page.getByLabel('Senha *', { exact: true }).fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function semViolacoesDeAcessibilidade(page: Page): Promise<void> {
  const resultado = await new AxeBuilder({ page }).analyze();
  expect(resultado.violations).toEqual([]);
}

// Spec 0003: telas de login, troca de senha e início.
test('o login certo leva à tela inicial com o nome do usuário, e o botão Sair volta ao login', async ({
  page,
}) => {
  await entrar(page, GESTOR.email, SENHA);
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
  await expect(page.getByText(GESTOR.nome)).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
});

test('o login errado mostra "E-mail ou senha incorretos"', async ({ page }) => {
  await entrar(page, GESTOR.email, 'errada123');
  await expect(page.getByRole('alert')).toHaveText('E-mail ou senha incorretos');
});

test('o primeiro login leva à troca de senha e, depois de salvar, à tela inicial', async ({
  page,
}) => {
  await entrar(page, PROVISORIO.email, SENHA);
  await expect(page).toHaveURL(/\/trocar-senha$/);
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Nova senha *', { exact: true }).fill('nova1234');
  await page.getByLabel('Confirmar nova senha *', { exact: true }).fill('nova1234');
  await page.getByRole('button', { name: 'Salvar senha' }).click();
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
});

test('acessar / sem sessão leva ao login', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);
});
