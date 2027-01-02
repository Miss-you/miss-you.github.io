import { expect, test, type Page } from "@playwright/test";

const path = "/lab/agent-workflow/guyu-2026.html";
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("Lab keeps its existing entry and opens the museum conversation", async ({ page }) => {
  await page.goto("/lab/");
  const card = page.locator("#agent-workflow #guyu-2026");
  for (const selector of ["h3 a", "a.lab-thumb"]) {
    await expect(card.locator(selector)).toHaveAttribute("href", path);
  }
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator("img")).toHaveJSProperty("naturalWidth", 960);
  await card.locator("a.lab-thumb").click();
  await expect(page).toHaveURL(path);
  await expect(heading(page)).toContainText("后来过上了吗");
  await expect(page.getByRole("blockquote")).toContainText("去逛博物馆");
  await button(page, "看前后文").click();
  await expect(page.getByText(/3 月 1 日是转发日/)).toBeVisible();
  await expect(page.getByText(/只是工作从电脑移动到了手机上/)).toBeVisible();
  await button(page, "收起前后文").click();
  await expect(heading(page)).toBeVisible();
});

test("each topic keeps its own conversation, context and audience response", async ({ page }) => {
  await page.goto(path);
  for (const [topic, story, question, detail, audience] of [
    ["放手", "讲课网站", "吓了一跳", "健身去了", "咱先不下海"],
    ["积累", "老鸭汤", "还得抄走", "我刚做了一下清理", "哪个已经退役"],
    ["成长", "交作业", "换你答辩", "定制化的答辩", "又拿回来自己做了"],
  ]) {
    await button(page, topic).click();
    await button(page, story).click();
    await expect(heading(page)).toContainText(question);
    await button(page, "看前后文").click();
    const context = page.getByRole("region", { name: "前后文" });
    await expect(context).toContainText(detail);
    await page.keyboard.press("Escape");
    await expect(context).toBeHidden();
    await button(page, "群友接话").click();
    await expect(heading(page)).toContainText(audience);
    await button(page, "群友接话").click();
    await expect(heading(page)).toContainText(question);
  }
});

test("keyboard shortcuts, blackout and closing preserve the active question", async ({ page }) => {
  await page.goto(path + "#1");
  await button(page, "放手").focus();
  await page.keyboard.press("Tab");
  await expect(button(page, "积累")).toBeFocused();
  const original = await heading(page).elementHandle();
  await page.keyboard.press("b");
  await expect(heading(page)).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(button(page, "积累")).toBeFocused();
  expect(await original.evaluate(node => node.isConnected)).toBe(true);
  await page.keyboard.press("Space");
  await expect(heading(page)).toContainText("晚上怎么又想改了");
  await expect(page.getByText("09:00", { exact: true })).toBeVisible();
  await expect(page.getByText("23:53", { exact: true })).toBeVisible();
  await button(page, "成长").click();
  for (const [key, text] of [
    ["r", "不翻稿也能讲一遍"], ["ArrowRight", "你改主意了吗"],
    ["ArrowLeft", "不翻稿也能讲一遍"], ["g", "又拿回来自己做了"],
    ["e", "又想停掉什么"], ["e", "又拿回来自己做了"],
    ["1", "后来过上了吗"], ["2", "没价值"], ["3", "还觉得不踏实"],
  ]) {
    await page.keyboard.press(key);
    await expect(heading(page)).toContainText(text);
  }
  await page.keyboard.press("Space");
  await expect(page.getByRole("blockquote")).toHaveCount(0);
  await page.keyboard.press("Space");
  await expect(page.getByRole("blockquote").first()).toBeVisible();
});

test.describe("Guyu mobile controls", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("legacy links, deep links and offline controls work in both orientations", async ({ page, context }) => {
    const errors: string[] = [];
    page.on("pageerror", err => errors.push(err.message));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
    page.on("requestfailed", req => errors.push(req.url()));
    for (const [hash, text] of [
      ["1", "后来过上了吗"], ["2", "晚上怎么又想改了"], ["3", "还觉得不踏实"],
      ["open", "咱先不下海"], ["end", "又想停掉什么"], ["3-defence", "换你答辩"],
    ]) {
      await page.goto(path + "?entry=" + hash + "#" + hash);
      await expect(heading(page)).toContainText(text);
    }
    await button(page, "看前后文").tap();
    await page.reload();
    await expect(page.getByRole("region", { name: "前后文" })).toContainText("定制化的答辩");
    await button(page, "收起前后文").tap();

    await context.setOffline(true);
    for (const size of [{ width: 390, height: 844 }, { width: 568, height: 320 }]) {
      await page.setViewportSize(size);
      for (const topic of ["放手", "积累", "成长"]) {
        await button(page, topic).tap();
        const stories = page.getByRole("navigation", { name: "本场的旧消息" }).getByRole("button");
        await expect(stories).toHaveCount(4);
        for (const story of await stories.all()) {
          await story.tap();
          await expect(story).toHaveAttribute("aria-pressed", "true");
          await expect(heading(page)).toBeInViewport({ ratio: 1 });
          await expect(page.getByRole("blockquote").first()).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        }
        await button(page, "看前后文").tap();
        await button(page, "收起前后文").tap();
        await button(page, "只留问题").tap();
        await expect(page.getByRole("blockquote")).toHaveCount(0);
        await button(page, "展开原话").tap();
      }
      const dim = button(page, "暂时黑屏");
      expect(await dim.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThanOrEqual(44);
      await dim.tap();
      await button(page, "恢复画面").tap();
      await expect(heading(page)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
});
