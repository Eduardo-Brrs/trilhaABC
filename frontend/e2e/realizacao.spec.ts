import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import { ATIVIDADE_QUESTOES, ATIVIDADE_VIDEO, OUTRO_RESPONSAVEL } from './dados';

// Spec 0011: realização da atividade pelo responsável.
test('o responsável confirma a preparação, responde as questões, conclui, vê os acertos e registra o feedback', async ({
  page,
}) => {
  await entrarNoPainel(page, OUTRO_RESPONSAVEL.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Realizar atividades' }).click();
  await page.getByRole('link', { name: `Realizar ${ATIVIDADE_QUESTOES}` }).click();

  // A tela da criança não tem o menu do painel.
  await expect(page.getByRole('navigation', { name: 'Menu principal' })).toHaveCount(0);
  await page.getByLabel('A criança está sentada, sem distrações e pronta para começar').check();
  await page.getByRole('button', { name: 'Iniciar atividade' }).click();

  await expect(page.getByText('Questão 1 de 2')).toBeVisible();
  await semViolacoesDeAcessibilidade(page);
  await page.getByRole('radio', { name: 'Abelha' }).click();
  await page.getByRole('button', { name: 'Próxima questão' }).click();
  await expect(page.getByText('Questão 2 de 2')).toBeVisible();
  await page.getByRole('radio', { name: 'Casa' }).click();
  await page.getByRole('button', { name: 'Concluir atividade' }).click();

  await expect(page.getByRole('heading', { name: 'Como foi a atividade?' })).toBeVisible();
  await expect(page.getByText('1 de 2')).toBeVisible();
  await expect(page.getByText(OUTRO_RESPONSAVEL.nome)).toBeVisible();
  await page.getByRole('radio', { name: 'Nível de atenção: 4' }).click();
  await page.getByRole('radio', { name: 'Engajamento: 3' }).click();
  await page.getByRole('radio', { name: 'Interesse em continuar: 5' }).click();
  await escolher(page, 'Estado antes da atividade *', 'Calma');
  await escolher(page, 'Estado depois da atividade *', 'Animada');
  await semViolacoesDeAcessibilidade(page);
  await page.getByRole('button', { name: 'Registrar' }).click();

  await expect(page.getByRole('status')).toHaveText('Atividade registrada com sucesso');
  await expect(page.getByRole('link', { name: `Realizar ${ATIVIDADE_QUESTOES}` })).toHaveCount(0);
});

test('iniciar sem confirmar a preparação mostra a mensagem do documento', async ({ page }) => {
  await entrarNoPainel(page, OUTRO_RESPONSAVEL.email);
  await page.goto('/realizar');
  await page.getByRole('link', { name: `Realizar ${ATIVIDADE_VIDEO}` }).click();
  await page.getByRole('button', { name: 'Iniciar atividade' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'Confirme que a criança está preparada para iniciar a atividade',
  );
});

test('uma atividade de Vídeo mostra o botão "Abrir vídeo", sem reprodução automática', async ({
  page,
}) => {
  await entrarNoPainel(page, OUTRO_RESPONSAVEL.email);
  await page.goto('/realizar');
  await page.getByRole('link', { name: `Realizar ${ATIVIDADE_VIDEO}` }).click();
  await page.getByLabel('A criança está sentada, sem distrações e pronta para começar').check();
  await page.getByRole('button', { name: 'Iniciar atividade' }).click();
  const link = page.getByRole('link', { name: 'Abrir vídeo' });
  await expect(link).toHaveAttribute('href', 'https://exemplo.com/vogais');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(page.locator('video, iframe')).toHaveCount(0);
});
