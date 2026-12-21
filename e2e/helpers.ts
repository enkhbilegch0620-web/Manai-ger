import { expect, type Locator, type Page } from "@playwright/test";

/** Туршилтын PIN (lib/mock-data.ts DEMO_PIN, supabase/04_seed.sql-тэй ижил) */
export const PIN = "1234";

/** UC02: нэр → PIN-ээр нэвтэрнэ. */
export async function login(page: Page, username: string, pin = PIN) {
  await page.goto("/login");
  await page.getByLabel("Нэвтрэх нэр").fill(username);
  await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
  await page.getByLabel("PIN код").fill(pin);
  await page.getByRole("button", { name: "Нэвтрэх", exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Үндсэн цэсээр шилжих (том дэлгэцэд дээд цэс, утсанд доод цэс). */
export async function go(page: Page, path: "/" | "/chores" | "/schedule" | "/shop" | "/profile") {
  const nav = page.getByRole("navigation", { name: /Үндсэн цэс/ }).filter({ visible: true });
  await nav.locator(`a[href="${path}"]`).click();
  await expect(page).toHaveURL(path);
}

/**
 * Next 16 (cacheComponents) өмнөх хуудсыг далд хадгалдаг тул ижил текст далд хуудсанд
 * давхар байж болно — зөвхөн харагдаж байгааг шалгана.
 */
export const shown = (l: Locator) => l.filter({ visible: true });
export const text = (page: Page, t: string | RegExp, exact = false) => shown(page.getByText(t, { exact }));

/** Формын алдааны мессеж (Next-ийн route announcer-оос бусад role=alert) */
export const alert = (scope: Page | Locator) => shown(scope.locator('[role="alert"]:not(#__next-route-announcer__)'));

/** Нээлттэй цонх (<dialog>) */
export const dialog = (page: Page) => page.locator("dialog[open]");
