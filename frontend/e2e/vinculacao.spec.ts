import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { CUIDADOR, LIVRES, OUTRA_CRIANCA } from './dados';

// Spec 0010: tela de vinculação de atividades.
test('o cuidador escolhe a criança, vincula duas atividades e as vê em "Já vinculadas"', async ({
  page,
}) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Vincular atividades' }).click();
  await escolher(page, 'Criança *', OUTRA_CRIANCA);
  await page.getByLabel(new RegExp(`^${LIVRES[0]}`)).check();
  await page.getByLabel(new RegExp(`^${LIVRES[1]}`)).check();
  await semViolacoesDeAcessibilidade(page);
  await page.getByRole('button', { name: 'Vincular selecionadas' }).click();

  await expect(page.getByRole('status')).toHaveText('Atividades vinculadas com sucesso');
  const vinculadas = page.getByRole('region', { name: `Já vinculadas a ${OUTRA_CRIANCA}` });
  await expect(vinculadas.getByRole('row', { name: new RegExp(LIVRES[0]) })).toBeVisible();
  await expect(vinculadas.getByRole('row', { name: new RegExp(LIVRES[1]) })).toBeVisible();
});

test('remover uma atividade não realizada a tira da lista', async ({ page }) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await page.goto('/vincular');
  await escolher(page, 'Criança *', OUTRA_CRIANCA);
  const vinculadas = page.getByRole('region', { name: `Já vinculadas a ${OUTRA_CRIANCA}` });
  await vinculadas.getByRole('button', { name: `Remover ${LIVRES[1]}` }).click();
  await expect(vinculadas.getByRole('row', { name: new RegExp(LIVRES[1]) })).toHaveCount(0);
});
