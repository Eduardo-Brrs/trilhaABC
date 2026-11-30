import { expect, test } from '@playwright/test';
import { entrarNoPainel, semViolacoesDeAcessibilidade } from './ajudantes';
import { CUIDADOR, GESTOR } from './dados';

// Spec 0013: tela inicial por perfil.
test('o gestor vê o quadro Gestor com os avisos e os atalhos, e um aviso leva à tela', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  const quadro = page.getByRole('region', { name: 'Gestor' });
  await expect(quadro).toBeVisible();
  for (const atalho of ['Responsáveis', 'Crianças', 'Profissionais', 'Turmas']) {
    await expect(quadro.getByRole('link', { name: atalho, exact: true })).toBeVisible();
  }
  await semViolacoesDeAcessibilidade(page);

  await quadro.getByRole('link', { name: /criança\(s\) sem atividades vinculadas/ }).click();
  await expect(page).toHaveURL(/\/criancas$/);
});

test('um usuário com um só perfil vê só o seu quadro', async ({ page }) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await expect(page.getByRole('region', { name: 'Cuidador/pedagogo' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
});
