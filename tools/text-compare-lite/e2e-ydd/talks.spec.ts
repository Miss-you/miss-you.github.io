import { expect, test } from '@playwright/test';

for (const [post, talk] of [
  ['20261224-ai-one-brain', 'ai-one-brain'],
  ['20261030-human-defines-right', 'human-defines-right'],
]) {
  test(`${talk} can be read in the article or opened separately`, async ({ page }) => {
    await page.goto(`/posts/${post}/`, { waitUntil: 'domcontentloaded' });
    const article = page.locator('.post-content');
    const frame = article.locator('iframe');
    await expect(frame).toHaveAttribute('src', `/talks/${talk}/`);
    await expect(frame).toHaveAttribute('title', /\S/);
    await expect(article.locator(`a[href="/talks/${talk}/"]`)).toBeVisible();
    await frame.scrollIntoViewIfNeeded();
    const viewer = frame.contentFrame();
    if (talk === 'ai-one-brain') {
      await viewer.locator('#next').click();
      await expect(viewer.locator('#watch')).toBeVisible();
    } else {
      await expect(viewer.locator('deck-stage[no-rail]')).toBeVisible();
      await frame.click();
      await page.keyboard.press('ArrowRight');
      await expect(viewer.locator('section[data-deck-active]')).toHaveAttribute('data-label', '先举手');
    }

    await page.setViewportSize({ width: 320, height: 568 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await frame.evaluate(el => el.scrollIntoView({ block: 'end' }));
    if (talk === 'ai-one-brain') {
      await expect(viewer.locator('#watch .phone')).toBeVisible();
      await expect(viewer.locator('#fullBtn')).toBeInViewport();
    }
    const fullscreen = talk === 'ai-one-brain'
      ? viewer.locator('#fullBtn')
      : article.getByRole('button', { name: '全屏播放' });
    await fullscreen.click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.tagName)).toBe('IFRAME');
    await page.evaluate(() => document.exitFullscreen());
  });
}

test('the version comparison opens the matching slides', async ({ page }) => {
  await page.goto('/posts/20261224-ai-one-brain/', { waitUntil: 'domcontentloaded' });
  const article = page.locator('.post-content');
  for (const [name, id] of [['手绘版第 9 页', 'flow'], ['第 7 页', 'compress']]) {
    const link = article.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', `/talks/ai-one-brain/#p=${id}`);
    await link.click();
    await expect(page.locator(`#${id}.active`)).toBeVisible();
    await page.goBack();
  }
  await article.locator('a[href="/talks/ai-one-brain-v1/#p5"]').click();
  await expect(page.locator('.slide:not([hidden]) .sheet')).toContainText('本地代码裁剪');
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.locator('.slide:not([hidden]) .mini h1')).toContainText('怎么和 AI 一起开发');
  await page.locator('#next').click();
  await expect(page).toHaveURL(/#p6$/);
  await page.locator('#overviewBtn').click();
  await expect(page.locator('#grid button')).toHaveCount(6);
});
