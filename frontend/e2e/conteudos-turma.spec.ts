import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { GESTOR, PROFESSOR, TURMA_DO_PROFESSOR } from './dados';

/** Data de hoje no horário de Brasília (RNF-06) mais `dias`, no formato DD/MM/AAAA. */
function data(dias = 0): string {
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(),
  );
  const [a, m, d] = hoje.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1, d + dias));
  const dia = String(alvo.getUTCDate()).padStart(2, '0');
  const mes = String(alvo.getUTCMonth() + 1).padStart(2, '0');
  return `${dia}/${mes}/${alvo.getUTCFullYear()}`;
}

// Spec 0009: tela de Conteúdos da turma.
test('o professor cadastra um conteúdo sem término e o vê na lista com o período de uma semana', async ({
  page,
}) => {
  await entrarNoPainel(page, PROFESSOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Conteúdos da turma' }).click();
  await expect(page.getByRole('heading', { name: 'Conteúdos da turma', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await escolher(page, 'Turma *', TURMA_DO_PROFESSOR);
  await escolher(page, 'Conteúdo *', 'Letras');
  await page.getByLabel('Data de início *').fill(data().replaceAll('/', ''));
  await page.getByLabel('Descrição').fill('Vogais A, E, I');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  const linha = page.getByRole('row', { name: /Vogais A, E, I/ });
  await expect(linha).toContainText(`${data().slice(0, 5)} a ${data(6).slice(0, 5)}`);
  await expect(linha).toContainText('Em andamento');
});

test('excluir pede a confirmação e mostra "Conteúdo excluído com sucesso"', async ({ page }) => {
  await entrarNoPainel(page, PROFESSOR.email);
  await page.goto('/conteudos-turma');
  await page.getByRole('button', { name: 'Excluir Letras' }).first().click();
  const confirmacao = page.getByRole('dialog');
  await expect(confirmacao).toContainText('Deseja realmente excluir este conteúdo?');
  await semViolacoesDeAcessibilidade(page);
  await confirmacao.getByRole('button', { name: 'Sim' }).click();
  await expect(page.getByRole('status')).toHaveText('Conteúdo excluído com sucesso');
});

test('o item "Conteúdos da turma" aparece no menu do professor e não aparece para outros perfis', async ({
  page,
}) => {
  await entrarNoPainel(page, PROFESSOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Conteúdos da turma' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();
  await entrarNoPainel(page, GESTOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Conteúdos da turma' }),
  ).toHaveCount(0);
});
