import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

const path = "/lab/agent-workflow/orca-multica.html";

test("Lab opens the solo agenda, supports skipping and asks for recall before showing options", async ({ page }) => {
  await page.goto("/lab/");
  await page.locator("a.lab-thumb[href='" + path + "']").click();
  await expect(page.locator("#number")).toHaveText("A03");
  await expect(page.getByText(/对方|双方|答案码/)).toHaveCount(0);
  await page.fill("#mine", "为什么加机器没用？");
  await page.locator("#choices button").nth(1).click();
  await page.locator("#mark").click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#number")).toHaveText("A04");
  await page.locator('[data-stage="1"]').click();
  await expect(page.locator("#number")).toHaveText("B02");
  await expect(page.locator("#choices")).toBeHidden();
  await page.fill("#story", "先写验收条件");
  await page.click("#reveal");
  await expect(page.locator("#choices button")).toHaveCount(5);
  await page.click("#next");
  await expect(page.locator("#number")).toHaveText("B03");
  await expect(page.locator("#bridge")).toContainText("瓶颈");
  await page.reload();
  await page.locator('[data-stage="0"]').click();
  await expect(page.locator("#mark")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#choices button").nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.locator('[data-stage="3"]').click();
  await expect(page.locator("#number")).toHaveText("D10");
  await expect(page.locator("#recap")).toContainText("为什么加机器没用？");
});

test("personal results survive a closed tab, export to text, allow edits and reset only on confirmation", async ({ page, context }) => {
  await page.goto(path);
  await page.fill("#mine", "<b>我的问题</b>");
  await page.keyboard.press("Tab");
  await page.keyboard.press("b");
  await page.locator("#mark").click();
  await page.locator('[data-stage="2"]').click();
  await expect(page.locator("#number")).toHaveText("C01");
  await page.locator("#scale summary").click();
  await expect(page.locator("#scale input")).toHaveCount(6);
  await page.fill("#size1", "5～10");
  await page.click("#next");
  await expect(page.locator("#number")).toHaveText("C03");
  const choices = page.locator("#choices button");
  await expect(choices).toHaveCount(7);
  for (const i of [3, 5, 6]) await choices.nth(i).click();
  await expect(page.locator("#choices [aria-pressed=true]")).toHaveCount(2);
  await page.locator('[data-stage="3"]').click();
  await page.fill("#experiment", "统计被打断次数");
  await page.click("#finish");
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto(path);
  await expect(reopened.locator("#resultBox")).toBeVisible();
  const body = reopened.locator("#report");
  const expected = ["<b>我的问题</b>", "A03", "4～10 个", "标记", "5～10", "统计被打断次数", "C03", "记不清", "没时间验收"];
  const download = reopened.waitForEvent("download");
  await reopened.click("#download");
  const txt = await readFile(await (await download).path(), "utf8");
  for (const text of expected) {
    await expect(body).toContainText(text);
    expect(txt).toContain(text);
  }
  await expect(body.locator("b").filter({hasText:"我的问题"})).toHaveCount(0);
  await body.getByRole("button", {name:/A03/}).click();
  await reopened.locator("#choices button").first().click();
  await reopened.click("#results");
  await expect(body).toContainText("1～3 个");
  await reopened.click("#clear");
  await reopened.keyboard.press("Escape");
  await expect(body).toContainText("1～3 个");
  await reopened.click("#clear");
  await reopened.click("#confirm");
  await reopened.reload();
  await expect(reopened.locator("#mine")).toHaveValue("");
  await expect(reopened.locator("#grid .done")).toHaveCount(0);
});

test("all 44 questions work on mobile even without browser storage or clipboard permissions", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    for (const name of ["sessionStorage","localStorage"]) {
      Object.defineProperty(window, name, { get() { throw new Error("disabled"); } });
    }
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto(path);
  await expect(page.locator("#warning")).toBeVisible();
  for (const [stage,count] of [16,8,10,10].entries()) {
    await page.locator('[data-stage="' + stage + '"]').click();
    await page.click("#all");
    const buttons = page.locator("#grid button");
    await expect(buttons).toHaveCount(count);
    for (let i=0;i<count;i++) {
      await buttons.nth(i).click();
      if (await page.isVisible("#reveal")) await page.click("#reveal");
      await page.locator("#choices button").last().click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    }
  }
  await page.click("#results");
  await expect(page.locator("#report article")).toHaveCount(44);
  await page.click("#copyAll");
  await expect(page.locator("#manual textarea")).toHaveValue(/D10/);
});
test("meeting clock survives refresh and never forces an agenda change", async ({ page }) => {
  await page.clock.install();
  await page.goto(path);
  await page.locator("#start").click();
  await page.clock.fastForward(301000);
  await expect(page.locator("nav .running")).toHaveAttribute("data-stage", "1");
  await expect(page.locator("#quiz")).toBeVisible();
  await page.reload();
  await page.locator("#start").click();
  const paused = await page.locator("#clock").textContent();
  await page.clock.fastForward(10000);
  await expect(page.locator("#clock")).toHaveText(paused!);
  await page.locator("#start").click();
  await page.clock.fastForward(1500000);
  await expect(page.locator("#clock")).toHaveText("00:00");
  await page.locator("#restart").click();
  await expect(page.locator("#clock")).toHaveText("30:00");
});

test("three follow-ups keep prior answers and share one reflection between C04 and C10", async ({ page }) => {
  await page.goto(path);
  await page.locator("#choices button").first().click();
  await page.locator('[data-id="A13"]').click();
  const note = page.locator("#reflections textarea:visible");
  await expect(page.locator("#reflections")).toContainText("有没有独立于它自身判断的验证方式？");
  await note.fill("对比实际下载文件");
  await page.locator('[data-stage="1"]').click();
  await page.locator('[data-id="B03"]').click();
  await expect(page.locator("#reflections")).toContainText("如果没完成，它知道还差什么吗？");
  await note.fill("交付时逐项自测");
  await page.locator('[data-stage="2"]').click();
  await page.locator('[data-id="C04"]').click();
  await expect(page.locator("#reflections")).toContainText("哪次其实可以让它自己决定？");
  await note.fill("发布前再问");
  await page.locator('[data-id="C10"]').click();
  await expect(note).toHaveValue("发布前再问");
  await note.fill("发布前再问，排版自行决定");
  await page.reload();
  await page.locator('[data-id="C04"]').click();
  await expect(note).toHaveValue("发布前再问，排版自行决定");
  await page.click("#results");
  const download = page.waitForEvent("download");
  await page.click("#download");
  const text = await readFile(await (await download).path(), "utf8");
  for (const value of ["对比实际下载文件", "交付时逐项自测", "发布前再问，排版自行决定", "1～3 个"]) {
    await expect(page.locator("#report p").filter({ hasText: value })).toHaveCount(1);
    expect(text.split(value)).toHaveLength(2);
  }
  await page.click("#clear");
  await page.click("#confirm");
  await expect(page.locator("#reflections textarea")).toHaveCount(3);
  for (const field of await page.locator("#reflections textarea").all()) await expect(field).toHaveValue("");
});
