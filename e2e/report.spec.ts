import { expect, test } from "@playwright/test";
import { go, login, shown } from "./helpers";

// 7 хоногийн тайлан (6-р долоо хоногийн нэмэлт) — эхнээс нь дуустал.
test.describe("7 хоногийн тайлан", () => {
  test.beforeEach(({ page }) => login(page, "bat_eej"));

  test("«Гэрийн ажил»-аас нээгдэнэ, дүн гарна, «Дараах» идэвхгүй", async ({ page }) => {
    await go(page, "/chores");
    await shown(page.getByRole("link", { name: /тайлан/i })).click();
    await expect(page).toHaveURL("/chores/report");
    await expect(page.getByRole("heading", { name: "7 хоногийн тайлан" })).toBeVisible();
    await expect(page.getByText("Гүйцэтгэл", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Дараах ›" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Хэвлэх / PDF" })).toBeEnabled();
  });

  test("Нүүр дээр ажил тэмдэглэхэд тайлангийн «Хийсэн» 1-ээр нэмэгдэнэ", async ({ page }) => {
    await page.goto("/chores/report");
    const doneStat = page.locator("dd").nth(1);
    await expect(doneStat).toHaveText(/^\d+$/);
    const before = Number(await doneStat.innerText());

    await go(page, "/");
    const card = shown(page.locator("section")).filter({ hasText: "Өнөөдрийн гэрийн ажил" });
    const box = card.getByRole("checkbox").and(page.locator(":not(:checked)")).first();
    await box.check();

    // Жишээ горимд хуудас дахин ачаалахад (goto) өгөгдөл сэргэдэг тул цэсээр очно
    await go(page, "/chores");
    await shown(page.getByRole("link", { name: /тайлан/i })).click();
    await expect(page.locator("dd").nth(1)).toHaveText(String(before + 1));
  });

  test("«‹ Өмнөх» өмнөх 7 хоногийг, «Дараах ›» буцааж харуулна", async ({ page }) => {
    await page.goto("/chores/report");
    const sub = page.getByRole("heading", { name: "7 хоногийн тайлан" }).locator("xpath=following-sibling::p");
    const current = await sub.innerText();
    await page.getByRole("button", { name: "‹ Өмнөх" }).click();
    await expect(sub).not.toHaveText(current);
    await expect(page.getByRole("button", { name: "Дараах ›" })).toBeEnabled();
    await page.getByRole("button", { name: "Дараах ›" }).click();
    await expect(sub).toHaveText(current);
  });
});
