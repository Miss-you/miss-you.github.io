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
