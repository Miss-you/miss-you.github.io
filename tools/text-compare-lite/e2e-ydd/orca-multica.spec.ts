import { expect, test } from "@playwright/test";

const path = "/lab/agent-workflow/orca-multica.html";

test("lab links to the 12-question meeting and keeps progress in this tab", async ({ page }) => {
  await page.goto("/lab/");
  await expect(page.locator("a.lab-thumb[href='" + path + "']")).toHaveCount(1);
  await page.locator("a.lab-thumb[href='" + path + "']").click();
  await expect(page.locator("#grid button")).toHaveCount(12);
  await page.keyboard.press("a");
  await expect(page.locator("#choices button").first()).toHaveAttribute("aria-pressed", "true");
  await page.locator("#mark").click();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#topic")).toHaveText("任务编排");
  await page.reload();
  await page.locator("#grid button").first().click();
  await expect(page.locator("#mark")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#choices button").first()).toHaveAttribute("aria-pressed", "true");
  await page.locator("#compare").click();
  await expect(page.locator("#code")).toHaveText("A-----------");
  await page.locator("#others").fill("B----D------");
  await expect(page.locator("#comparison")).toContainText("第 6 题");
  await page.locator("#others").fill("B-----------\nA-B---------");
  await expect(page.locator("#comparison")).toContainText("1 题有分歧");
  await page.locator("#pinDiff").click();
  await page.locator('[data-stage="1"]').click();
  await expect(page.locator("#topics details").first()).toContainText("操作入口");
  await expect(page.locator("#topics details").first().locator(".bar strong")).toHaveText(["2","1","0","0"]);
  await page.locator('[data-stage="3"]').click();
  await page.locator("#tip").fill("核对端口");
  await page.reload();
  await expect(page.locator("#tip")).toHaveValue("核对端口");
  await page.locator("#clear").click();
  await page.locator("#confirm").click();
  await expect(page.locator("#answered")).toHaveText("0");
  await expect(page.locator("#choices button[aria-pressed=true]")).toHaveCount(0);
});

test("all choices and stages fit on mobile, even when storage is unavailable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", { get() { throw new Error("disabled"); } });
  });
  await page.goto(path);
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  for (let i = 0; i < 12; i++) {
    const choices = page.locator("#choices button");
    expect(await choices.count()).toBeGreaterThanOrEqual(3);
    await choices.last().click();
    expect(await overflow()).toBe(false);
    if (i < 11) await page.locator("#next").click();
  }
  await expect(page.locator("#answered")).toHaveText("12");
  for (const stage of [1, 2, 3]) {
    await page.locator('[data-stage="' + stage + '"]').click();
    expect(await overflow()).toBe(false);
  }
});

test("meeting clock survives refresh and never forces an agenda change", async ({ page }) => {
  await page.clock.install();
  await page.goto(path);
  await page.locator("#start").click();
  await page.clock.fastForward(361000);
  await expect(page.locator("nav .running")).toHaveAttribute("data-stage", "1");
  await expect(page.locator("#quiz")).toBeVisible();
  await page.reload();
  await page.locator("#start").click();
  const paused = await page.locator("#clock").textContent();
  await page.clock.fastForward(10000);
  await expect(page.locator("#clock")).toHaveText(paused!);
  await page.locator("#start").click();
  await page.clock.fastForward(1440000);
  await expect(page.locator("#clock")).toHaveText("00:00");
  await page.locator("#restart").click();
  await expect(page.locator("#clock")).toHaveText("30:00");
});

test("clipboard fallback, jump to a difference and keep valid responses", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw Error("blocked"); } } });
  });
  await page.goto(path);
  await page.locator("#choices button").first().click();
  await page.locator("#copyCode").click();
  await expect(page.locator("#manual textarea")).toHaveValue("A-----------");
  await page.keyboard.press("Escape");
  await page.locator("#compare").click();
  await page.locator("#others").fill("-A----------\n-B----------");
  await page.locator("#comparison button").click();
  await expect(page.locator("#topic")).toHaveText("任务编排");
  await page.locator("#compare").click();
  await page.locator("#others").fill("-A----------\n-B----------\nabc");
  await page.keyboard.press("Escape");
  await page.locator('[data-stage="1"]').click();
  await expect(page.locator("#guide")).toContainText("1 行");
  await expect(page.locator("details").first().locator(".bar strong")).toHaveText(["1", "1", "0", "0"]);
  await page.locator('[data-stage="3"]').click();
  await page.locator("#copyNotes").click();
  await expect(page.getByRole("status")).toContainText("先记下");
  await page.locator("#experiment").fill("记录人工确认次数");
  await page.locator("#copyNotes").click();
  await expect(page.locator("#manual textarea")).toHaveValue(/记录人工确认次数/);
});
