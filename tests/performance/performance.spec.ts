import { test, expect } from '@playwright/test';

test.describe('Performance Audit', () => {
  test('homepage loads within 25 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const loadTime = Date.now() - start;
    console.log(`Homepage Load Time: ${loadTime}ms`);
    // 25 seconds accommodates cold Firefox/browser profiles against the live
    // production deployment while still catching broken or hanging pages.
    expect(loadTime).toBeLessThan(25000);
  });

  test('auth page loads within 15 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto('/auth', { waitUntil: 'domcontentloaded' });
    const loadTime = Date.now() - start;
    console.log(`Auth Page Load Time: ${loadTime}ms`);
    expect(loadTime).toBeLessThan(15000);
  });

  test('dashboard loads within 25 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    const loadTime = Date.now() - start;
    console.log(`Dashboard Load Time: ${loadTime}ms`);
    // Dashboard is auth/session-heavy and cold Firefox navigation can exceed
    // 15 seconds. 25 seconds still catches genuinely broken routes.
    expect(loadTime).toBeLessThan(25000);
  });
});
