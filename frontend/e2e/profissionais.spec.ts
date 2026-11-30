import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { GESTOR, PROFESSOR, SUBSTITUTA, TURMA_DO_PROFESSOR } from './dados';

// Spec 0004: tela de Profissionais.
test('o gestor cadastra um profissional e o vê na lista com "Primeiro acesso pendente"', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Profissionais' }).click();
  await expect(page.getByRole('heading', { name: 'Profissionais', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Nome *').fill('Ana Lima');
  await page.getByLabel('CPF *').fill('93541134780');
  await page.getByLabel('Telefone de contato *').fill('82987654321');
  await page.getByLabel('E-mail *').fill('pw-ana@escola.br');
  await page.getByLabel('Cuidador/pedagogo').check();
  await page.getByLabel('Senha provisória *', { exact: true }).fill('provi123');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  const linha = page.getByRole('row', { name: /Ana Lima/ });
  await expect(linha).toContainText('***.411.347-**');
  await expect(linha).toContainText('Primeiro acesso pendente');
});

test('desativar um professor com turma ativa abre a janela de substituição e conclui depois da escolha', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.goto('/profissionais');
  await page.getByRole('button', { name: `Editar ${PROFESSOR.nome}` }).click();
  await escolher(page, 'Status *', 'Desativado');
  await page.getByRole('button', { name: 'Salvar' }).click();

  // RG11: confirmação da desativação.
  await page.getByRole('button', { name: 'Sim' }).click();

  const janela = page.getByRole('dialog');
  await expect(janela).toContainText(`professor responsável pelas turmas ${TURMA_DO_PROFESSOR}`);
  await semViolacoesDeAcessibilidade(page);
  await escolher(page, `${TURMA_DO_PROFESSOR} *`, SUBSTITUTA.nome);
  await janela.getByRole('button', { name: 'Confirmar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro desativado com sucesso');
  await expect(page.getByRole('row', { name: new RegExp(PROFESSOR.nome) })).toHaveCount(0);
});

test('o item "Profissionais" aparece no menu do gestor e não aparece para outros perfis', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Profissionais' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();

  await entrarNoPainel(page, SUBSTITUTA.email);
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Profissionais' }),
  ).toHaveCount(0);
  await page.goto('/profissionais');
  await expect(page.getByRole('heading', { name: 'Início' })).toBeVisible();
});
