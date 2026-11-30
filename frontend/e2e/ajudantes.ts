import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';
import { SENHA } from './dados';

export async function entrar(page: Page, email: string, senha = SENHA): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('E-mail *').fill(email);
  await page.getByLabel('Senha *', { exact: true }).fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
}

/** Entra e espera chegar ao painel. */
export async function entrarNoPainel(page: Page, email: string): Promise<void> {
  await entrar(page, email);
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
}

export async function semViolacoesDeAcessibilidade(page: Page): Promise<void> {
  // Espera o fade de entrada terminar: no meio dele, as cores ainda estão
  // misturadas e o contraste medido não é o real.
  await page.waitForFunction(() =>
    document.getAnimations().every((animacao) => animacao.playState === 'finished'),
  );
  const resultado = await new AxeBuilder({ page }).analyze();
  expect(resultado.violations).toEqual([]);
}

/** Escolhe uma opção num Select do shadcn (Radix). */
export async function escolher(page: Page, campo: string, opcao: string): Promise<void> {
  await page.getByRole('combobox', { name: campo }).click();
  await page.getByRole('option', { name: opcao, exact: true }).click();
}
