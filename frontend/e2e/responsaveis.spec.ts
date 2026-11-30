import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { CRIANCA, CUIDADOR, GESTOR, RESPONSAVEL } from './dados';

// Spec 0006: tela de Responsáveis.
test('o gestor cadastra um responsável e o vê na lista com "Primeiro acesso pendente"', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Responsáveis' }).click();
  await expect(page.getByRole('heading', { name: 'Responsáveis', level: 1 })).toBeVisible();
  await semViolacoesDeAcessibilidade(page);

  await page.getByLabel('Nome *').fill('Carla Nunes');
  await escolher(page, 'Parentesco *', 'Mãe');
  await page.getByLabel('CPF *').fill('39053344705');
  await page.getByLabel('E-mail *').fill('pw-carla@escola.br');
  await page.getByLabel('Telefone de contato *').fill('82987654321');
  await page.getByLabel('Senha provisória *', { exact: true }).fill('provi123');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('status')).toHaveText('Cadastro realizado com sucesso');
  await expect(page.getByRole('row', { name: /Carla Nunes/ })).toContainText(
    'Primeiro acesso pendente',
  );
});

test('desativar com Alteração de guarda mostra a confirmação com o nome da criança e conclui com Sim', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.goto('/responsaveis');
  await page.getByRole('button', { name: `Editar ${RESPONSAVEL.nome}` }).click();
  await escolher(page, 'Status *', 'Desativado');
  await escolher(page, 'Motivo da desativação *', 'Alteração de guarda');
  await page.getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: 'Sim' }).click();

  const confirmacao = page.getByRole('dialog');
  await expect(confirmacao).toContainText(CRIANCA);
  await expect(confirmacao).toContainText('Deseja continuar?');
  await confirmacao.getByRole('button', { name: 'Sim' }).click();
  await expect(page.getByRole('status')).toHaveText('Cadastro desativado com sucesso');
});

test('o item "Responsáveis" aparece no menu do gestor e não aparece para outros perfis', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Responsáveis' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sair' }).click();
  await entrarNoPainel(page, CUIDADOR.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Responsáveis' }),
  ).toHaveCount(0);
});
