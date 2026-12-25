import { test, expect } from '@playwright/test';

// A first-time installation has no language cookie.
test.use({
  storageState: { cookies: [], origins: [] },
  extraHTTPHeaders: { 'x-forwarded-for': '10.111.2.220' },
});

test('the fresh app opens in Brazilian Portuguese and the original auth flow works', async ({
  page,
}) => {
  await page.goto('/login');
  await expect(page).toHaveTitle('FPassos Treino');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  const cover = page.locator('img[src="/icons/fpassos/felipe.webp"]');
  await expect(cover).toBeVisible();
  await expect
    .poll(() => cover.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  await page.goto('/signup');
  const email = `fpassos-${Date.now()}@test.dev`;
  await page.getByLabel('Nome', { exact: true }).fill('FPassos E2E');
  await page.getByLabel('E-mail', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill('supersecret');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'FPassos Treino' })).toBeVisible();
  await expect(page.getByRole('navigation')).toContainText('Histórico');
  await expect(page.getByRole('navigation')).toContainText('Treinador');
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('manifest and the public brand assets use the new app name and icons', async ({ request }) => {
  const response = await request.get('/manifest.json');
  expect(response.status()).toBe(200);
  const manifest = await response.json();
  expect(manifest.name).toBe('FPassos Treino');
  expect(manifest.lang).toBe('pt-BR');
  for (const icon of manifest.icons) {
    const result = await request.get(icon.src, { maxRedirects: 0 });
    expect(result.status()).toBe(200);
    expect(result.headers()['content-type']).toMatch(/^image\/png/);
  }
  for (const path of ['/icons/fpassos/felipe.webp', '/icons/fpassos/felipe-estudio.jpg']) {
    const result = await request.get(path, { maxRedirects: 0 });
    expect(result.status()).toBe(200);
    expect(result.headers()['content-type']).toMatch(/^image\//);
  }
});
