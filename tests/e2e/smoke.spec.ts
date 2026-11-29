import { expect, test } from '@playwright/test';

test('homepage renders and health endpoint reports ok', async ({ page, request }) => {
  const pageResponse = await page.goto('/');
  expect(pageResponse?.ok()).toBeTruthy();

  await expect(
    page.getByRole('heading', { name: 'Stage empty rooms. Keep the architecture.' })
  ).toBeVisible();

  const healthResponse = await request.get('/api/health');
  expect(healthResponse.ok()).toBeTruthy();
  expect(await healthResponse.json()).toMatchObject({
    status: 'ok',
    service: 'virtual-staging',
  });
});
