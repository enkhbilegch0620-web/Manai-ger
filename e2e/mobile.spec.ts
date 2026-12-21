import { expect, test, type Page } from "@playwright/test";
import { go, login } from "./helpers";

// Утсан дээрх харагдац (5-р долоо хоног · Гишүүн 3).
// Pixel 7 (412 px) төсөл дээр ажиллана; хамгийн жижиг iPhone SE (375 px)-г тест дотор тохируулна.
const PAGES = ["/", "/chores", "/schedule", "/shop", "/profile"] as const;

const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const width of [412, 375]) {
  test(`${width}px: цэсний 5 таб бүгд дэлгэцэнд багтана, хуудас хэвтээ гүйлгээгүй`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await login(page, "bat_eej");
    const nav = page.getByRole("navigation", { name: "Үндсэн цэс" });
    for (const path of PAGES) {
      const link = nav.locator(`a[href="${path}"]`);
      const box = await link.boundingBox();
      expect(box, `${path} таб харагдахгүй`).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, `${path} таб дэлгэцээс гарсан`).toBeLessThanOrEqual(width);
      await go(page, path);
      await expect(link).toHaveAttribute("aria-current", "page");
      expect(await overflow(page), `${path} хэвтээ гүйлгээтэй`).toBeLessThanOrEqual(0);
    }
  });
}

test("375px: 7 хоногийн тайлан, админ хуудас багтана", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await login(page, "bat_eej");
  await page.goto("/chores/report");
  await expect(page.getByRole("heading", { name: "7 хоногийн тайлан" })).toBeVisible();
  expect(await overflow(page), "тайлан хэвтээ гүйлгээтэй").toBeLessThanOrEqual(0);

  await page.context().clearCookies();
  await login(page, "admin");
  expect(await overflow(page), "админ хэвтээ гүйлгээтэй").toBeLessThanOrEqual(0);
});

test("доод талын «Хадгалж байна…» товчийг халхлахгүй (сүүлийн товч дарагдана)", async ({ page }) => {
  await login(page, "bat_eej");
  await go(page, "/shop");
  const clear = page.getByRole("button", { name: "Авсныг цэвэрлэх" });
  await clear.scrollIntoViewIfNeeded();
  await clear.click(); // халхлагдсан бол Playwright «intercepts pointer events» гэж унана
  await expect(page.locator("dialog[open]")).toBeVisible();
});
