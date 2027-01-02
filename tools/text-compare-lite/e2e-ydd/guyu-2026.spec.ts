import { expect, test } from "@playwright/test";

const path = "/lab/agent-workflow/guyu-2026.html";

test("Lab opens Guyu’s three conversations and the audience can follow up and return", async ({ page }) => {
  await page.goto("/lab/");
  const card = page.locator("#agent-workflow #guyu-2026");
  await expect(card.locator("h3 a")).toHaveAttribute("href", path);
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator("img")).toHaveJSProperty("naturalWidth", 960);
  await card.locator("a.lab-thumb").click();
  await expect(page).toHaveURL(path);

  const question = page.getByRole("heading", { level: 1 });
  await expect(question).toContainText("哪一步变了");
  await expect(page.locator("blockquote")).toHaveCount(2);
  await page.getByRole("button", { name: "积累" }).click();
  await expect(question).toContainText("你会留下什么");
  await page.getByRole("button", { name: "再问一句" }).click();
  await expect(page.getByText(/按谷雨发言转述/)).toBeVisible();
  await page.keyboard.press("3");
  await expect(question).toContainText("你学会了什么");
  await page.keyboard.press("Space");
  await expect(page.locator("blockquote")).toHaveCount(0);
  await page.keyboard.press("b");
  await expect(question).toBeHidden();
  await page.keyboard.press("b");
  await expect(question).toBeVisible();
  await page.keyboard.press("g");
  await expect(question).toContainText("经历正好相反");
  await page.keyboard.press("e");
  await expect(question).toContainText("又想停掉什么");
  await page.keyboard.press("1");
  await expect(page.locator("blockquote")).toHaveCount(2);
});

test("blackout preserves the current question and keyboard focus", async ({ page }) => {
  await page.goto(path + "#3");
  const follow = page.getByRole("button", { name: "再问一句" });
  await follow.focus();
  await page.keyboard.press("Enter");
  const question = page.getByRole("heading", { level: 1 });
  await expect(question).toContainText("你改主意了吗");
  const original = await question.elementHandle();
  await page.keyboard.press("b");
  await page.getByRole("button", { name: "恢复画面" }).click();
  await expect(page.getByRole("button", { name: "回到开场" })).toBeFocused();
  expect(await original.evaluate(node => node.isConnected)).toBe(true);
  await page.keyboard.press("Enter");
  await expect(question).toContainText("你学会了什么");
});

test.describe("Guyu mobile controls", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("direct links and offline controls fit portrait and landscape", async ({ page, context }) => {
    const errors: string[] = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    page.on("requestfailed", req => errors.push(req.url()));
    const question = page.getByRole("heading", { level: 1 });
    for (const [hash, text] of [
      ["1", "哪一步变了"], ["2", "你会留下什么"], ["3", "你学会了什么"],
      ["open", "经历正好相反"], ["end", "又想停掉什么"],
    ]) {
      await page.goto(path + "?entry=" + hash + "#" + hash);
      await expect(question).toContainText(text);
    }
    await context.setOffline(true);
    for (const size of [{ width: 390, height: 844 }, { width: 568, height: 320 }]) {
      await page.setViewportSize(size);
      for (const topic of ["放手", "积累", "成长"]) {
        await page.getByRole("button", { name: topic }).tap();
        await expect(page.locator("blockquote")).toHaveCount(2);
        await page.getByRole("button", { name: "再问一句" }).tap();
        await expect(question).toBeInViewport({ ratio: 1 });
        await page.getByRole("button", { name: "只留问题" }).tap();
        await expect(page.locator("blockquote")).toHaveCount(0);
        await page.getByRole("button", { name: topic === "积累" ? "恢复对照" : "展开原话" }).tap();
        await page.getByRole("button", { name: "回到开场" }).tap();
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      }
      const dim = page.getByRole("button", { name: /暂时黑屏/ });
      expect(await dim.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(44);
      await dim.tap();
      await page.getByRole("button", { name: "恢复画面" }).tap();
      await expect(question).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
