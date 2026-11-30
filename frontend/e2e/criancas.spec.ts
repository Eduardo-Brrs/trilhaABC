import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import {
  CRIANCA,
  CUIDADOR,
  GESTOR,
  OUTRA_CRIANCA,
  OUTRO_RESPONSAVEL,
  RESPONSAVEL,
  TURMA_DO_PROFESSOR,
} from './dados';

/** Data de quem faz 6 anos hoje, em DD/MM/AAAA. */
function seisAnosAtras(): string {
  const hoje = new Date();
  const dia = String(hoje.getDate()).padStart(2, '0');
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${hoje.getFullYear() - 6}`;
}

// Spec 0007: tela de Crianças.
test('o gestor cadastra uma criança escolhendo turma, responsável e cuidador, e a série aparece a partir da turma', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Crianças' }).click();
  await expect(page.getByRole('heading', { name: 'Crianças', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Nome *').fill('Davi Souza');
  await page.getByLabel('Data de nascimento *').fill(seisAnosAtras().replaceAll('/', ''));
  await escolher(page, 'Turma *', TURMA_DO_PROFESSOR);
  await expect(
    page
      .getByRole('form', { name: 'Dados da criança' })
      .getByText('Pré-escola II', { exact: true }),
  ).toBeVisible();
  await escolher(page, 'Nível de alfabetização *', 'Silábico');
  await page.getByLabel(RESPONSAVEL.nome).check();
  await page.getByLabel(CUIDADOR.nome).check();
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  await expect(page.getByRole('row', { name: /Davi Souza/ })).toContainText('Pré-escola II');
});

test('o cuidador altera o nível de uma criança vinculada a ele', async ({ page }) => {
  await entrarNoPainel(page, CUIDADOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Crianças' }).click();
  await expect(page.getByRole('button', { name: /^Editar/ })).toHaveCount(0);
  await page.getByRole('button', { name: `Alterar nível de ${OUTRA_CRIANCA}` }).click();
  await escolher(page, 'Nível de alfabetização *', 'Alfabético');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Alteração realizada com sucesso');
  await expect(page.getByRole('row', { name: new RegExp(OUTRA_CRIANCA) })).toContainText(
    'Alfabético',
  );
  await semViolacoesDeAcessibilidade(page);
});

test('o responsável vê só as suas crianças, sem edição', async ({ page }) => {
  await entrarNoPainel(page, OUTRO_RESPONSAVEL.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Crianças' }).click();
  await expect(page.getByRole('row', { name: new RegExp(OUTRA_CRIANCA) })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(CRIANCA) })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Editar|Alterar nível/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dados da criança' })).toHaveCount(0);
});
