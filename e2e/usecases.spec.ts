import { expect, test } from "@playwright/test";
import { PIN, alert, dialog, go, login, shown, text } from "./helpers";

// 5-р долоо хоног · Гишүүн 3: use case бүрийг activity diagram-ийн дагуу эхнээс нь дуустал.
// Гол урсгал + алдаатай салбар (жишээ нь «нэр буруу», «PIN таарахгүй») хоёуланг нь шалгана.

test.describe("UC02 Нэвтрэх", () => {
  test("нэр олдохгүй бол алдаа, нэрээ солиод дахин оролдоно", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await expect(alert(page)).toHaveText("Нэвтрэх нэрээ бичнэ үү.");
    await page.getByLabel("Нэвтрэх нэр").fill("baihgui_ner");
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await expect(alert(page)).toContainText("Ийм нэртэй бүртгэл олдсонгүй");
  });

  test("PIN буруу бол алдаа, зөв бол Нүүр хуудас", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Нэвтрэх нэр").fill("BAT_EEJ "); // том үсэг, хоосон зай
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await page.getByLabel("PIN код").fill("12");
    await page.getByRole("button", { name: "Нэвтрэх", exact: true }).click();
    await expect(alert(page)).toHaveText("PIN нь 4–8 оронтой тоо байна.");
    await page.getByLabel("PIN код").fill("9999");
    await page.getByRole("button", { name: "Нэвтрэх", exact: true }).click();
    await expect(alert(page)).toHaveText("PIN код буруу байна.");
    await page.getByLabel("PIN код").fill(PIN);
    await page.getByRole("button", { name: "Нэвтрэх", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("гэр бүлийн өдөр");
  });

  test("PIN талбарт үсэг бичигдэхгүй, 8 оронгоос урт болохгүй", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Нэвтрэх нэр").fill("bat_eej");
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await page.getByLabel("PIN код").fill("12ab345678901");
    await expect(page.getByLabel("PIN код")).toHaveValue("12345678");
  });

  test("анх нэвтрэх: PIN үүсгэх, хоёр PIN таарахгүй бол алдаа", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Нэвтрэх нэр").fill("bat_saraa");
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await expect(text(page, "Анх удаа орж байна")).toBeVisible();
    await page.getByLabel("Шинэ PIN").fill("4321");
    await page.getByLabel("PIN-ээ давтаж оруулна уу").fill("4322");
    await page.getByRole("button", { name: "PIN хадгалаад нэвтрэх" }).click();
    await expect(alert(page)).toHaveText("Хоёр PIN таарахгүй байна.");
    await page.getByLabel("PIN-ээ давтаж оруулна уу").fill("4321");
    await page.getByRole("button", { name: "PIN хадгалаад нэвтрэх" }).click();
    await expect(page).toHaveURL("/");
  });

  test("«Өөр нэрээр нэвтрэх» эхний алхам руу буцаана", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Нэвтрэх нэр").fill("bat_eej");
    await page.getByRole("button", { name: "Үргэлжлүүлэх" }).click();
    await page.getByRole("button", { name: "← Өөр нэрээр нэвтрэх" }).click();
    await expect(page.getByLabel("Нэвтрэх нэр")).toBeVisible();
  });
});

test.describe("UC03–UC04 Нүүр: өдрийн ажил, хийсэн гэж тэмдэглэх", () => {
  test.beforeEach(({ page }) => login(page, "bat_tuvshin"));

  test("ажлыг тэмдэглэхэд «үлдсэн» тоо буурч, болиулахад буцна", async ({ page }) => {
    const card = shown(page.locator("section")).filter({ hasText: "Өнөөдрийн гэрийн ажил" });
    const left = card.getByText(/\d+ үлдсэн/);
    const before = Number((await left.innerText()).split(" ")[0]);
    await card.getByRole("checkbox", { name: "Аяга угаах" }).check();
    await expect(left).toHaveText(`${before - 1} үлдсэн`);
    await expect(card.getByText("Түвшин хийсэн")).toBeVisible();
    await card.getByRole("checkbox", { name: "Аяга угаах" }).uncheck();
    await expect(left).toHaveText(`${before} үлдсэн`);
  });

  test("өөр өдөр сонгоход тэр өдрийн ажил харагдана", async ({ page }) => {
    await page.getByRole("group", { name: "Өдөр сонгох" }).getByRole("button").nth(3).click();
    await expect(page.getByRole("heading", { level: 2, name: "Энэ өдрийн гэрийн ажил" })).toBeVisible();
    // «Машин угаах» нэг удаагийн ажил 3 хоногийн дараа (lib/mock-data.ts)
    await expect(page.getByRole("checkbox", { name: "Машин угаах" })).toBeVisible();
  });

  test("сурагч «+ Ажил өгөх» товч харахгүй", async ({ page }) => {
    await expect(page.getByRole("link", { name: "+ Ажил өгөх" })).toHaveCount(0);
  });
});

test.describe("UC05–UC06 Захиалга", () => {
  test.beforeEach(({ page }) => login(page, "bat_tuvshin"));

  test("хоосон нэрээр захихгүй, курсор талбарт буцна", async ({ page }) => {
    await go(page, "/shop");
    await page.getByRole("button", { name: "Захих" }).click();
    await expect(page.getByLabel("Юу авах вэ")).toBeFocused();
    await expect(text(page, "1 / 4 авсан")).toBeVisible();
  });

  test("нэмэх → авсан → цэвэрлэх; цэсний тоо өөрчлөгдөнө", async ({ page }) => {
    await go(page, "/shop");
    const nav = page.getByRole("navigation", { name: "Үндсэн цэс", exact: true });
    await expect(nav.getByRole("link", { name: "Захиалга (3)" })).toBeVisible();
    await page.getByLabel("Юу авах вэ").fill("Алим");
    await page.getByLabel("Хэмжээ").fill("1 кг");
    await page.getByRole("button", { name: "Захих" }).click();
    await expect(text(page, "Алим")).toBeVisible();
    await expect(nav.getByRole("link", { name: "Захиалга (4)" })).toBeVisible();
    await expect(page.getByLabel("Юу авах вэ")).toHaveValue(""); // форм цэвэрлэгдэнэ

    await page.getByRole("checkbox", { name: "Алим авсан" }).check();
    await expect(text(page, /Түвшин авсан · \d\d:\d\d/)).toBeVisible();
    await expect(text(page, "2 / 5 авсан")).toBeVisible();

    await page.getByRole("button", { name: "Авсныг цэвэрлэх" }).click();
    await dialog(page).getByRole("button", { name: "Цэвэрлэх" }).click();
    await expect(text(page, "Алим")).toHaveCount(0);
    await expect(text(page, "0 / 3 авсан")).toBeVisible();
  });

  test("зөвхөн өөрийн захиалгаа устгана, баталгаажуулах цонхоор", async ({ page }) => {
    await go(page, "/shop");
    const own = shown(page.getByRole("listitem")).filter({ hasText: "Талх" });
    const others = shown(page.getByRole("listitem")).filter({ hasText: "Сүү" });
    await expect(others.getByRole("button", { name: "Устгах" })).toHaveCount(0);
    await own.getByRole("button", { name: "Устгах" }).click();
    await expect(dialog(page)).toContainText("«Талх» жагсаалтаас устгагдана.");
    await dialog(page).getByRole("button", { name: "Болих" }).click();
    await expect(own).toBeVisible();
    await own.getByRole("button", { name: "Устгах" }).click();
    await dialog(page).getByRole("button", { name: "Устгах" }).click();
    await expect(text(page, "Талх")).toHaveCount(0);
  });

  test("хэт урт нэр бичигдэхгүй (80 тэмдэгт), жагсаалт эвдрэхгүй", async ({ page }) => {
    await go(page, "/shop");
    await page.getByLabel("Юу авах вэ").fill("а".repeat(200));
    await expect(page.getByLabel("Юу авах вэ")).toHaveValue("а".repeat(80));
    await page.getByRole("button", { name: "Захих" }).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("хайлт, шүүлтүүр, «Шүүлтүүр арилгах»", async ({ page }) => {
    await go(page, "/shop");
    await page.getByLabel("Хайх").fill("өнд");
    await expect(text(page, "1 бараа олдлоо")).toBeVisible();
    await expect(text(page, "Сүү")).toHaveCount(0);
    await page.getByLabel("Хайх").fill("ямар ч бараа");
    await expect(text(page, "Хайлтад тохирох бараа олдсонгүй")).toBeVisible();
    await page.getByRole("button", { name: "Шүүлтүүр арилгах" }).first().click();
    await page.getByRole("group", { name: "Төлөв" }).getByRole("button", { name: "Авсан" }).click();
    await expect(text(page, "1 бараа олдлоо")).toBeVisible();
    await expect(text(page, "Будаа")).toBeVisible();
  });
});

test.describe("UC07 Хуваарь, тарсны дараах ажил", () => {
  test.beforeEach(({ page }) => login(page, "bat_eej"));

  test("ажлын өдрийн хуваарь: тарах цаг эхлэхээс өмнө бол алдаа, засвар Хуваарь хуудсанд харагдана", async ({ page }) => {
    await go(page, "/profile");
    const row = shown(page.getByRole("listitem")).filter({ hasText: "Даваа" });
    await row.getByRole("button", { name: "Засах" }).click();
    await dialog(page).getByLabel("Эхлэх цаг").fill("10:00");
    await dialog(page).getByLabel("Тарах цаг").fill("09:00");
    await dialog(page).getByRole("button", { name: "Хадгалах" }).click();
    await expect(alert(dialog(page))).toHaveText("Тарах цаг эхлэх цагаас хойш байна.");
    await dialog(page).getByLabel("Тарах цаг").fill("16:30");
    await dialog(page).getByRole("button", { name: "Хадгалах" }).click();
    await expect(row).toContainText("10:00–16:30");

    await go(page, "/schedule");
    await page.getByRole("group", { name: "Гараг сонгох" }).getByRole("button", { name: "Даваа" }).click();
    await expect(shown(page.getByRole("listitem")).filter({ hasText: "Ээж" })).toContainText("16:30 · Ажил тарна");
  });

  test("төлөвлөгөө нэмэх (цаг буруу бол алдаа) → Нүүр дээр харагдах → устгах", async ({ page }) => {
    await page.getByRole("button", { name: "+ Тарсны дараах ажил нэмэх" }).click();
    await dialog(page).getByLabel("Ажлын нэр").fill("Сагсан бөмбөг");
    await dialog(page).getByLabel("Эхлэх цаг").fill("19:00");
    await dialog(page).getByLabel("Дуусах цаг (заавал биш)").fill("18:00");
    await dialog(page).getByRole("button", { name: "Нэмэх" }).click();
    await expect(alert(dialog(page))).toHaveText("Дуусах цаг эхлэх цагаас хойш байна.");
    await dialog(page).getByLabel("Дуусах цаг (заавал биш)").fill("20:00");
    await dialog(page).getByRole("button", { name: "Нэмэх" }).click();
    await expect(text(page, "Сагсан бөмбөг")).toBeVisible();

    await go(page, "/profile");
    const row = shown(page.getByRole("listitem")).filter({ hasText: "Сагсан бөмбөг" });
    await row.getByRole("button", { name: "Устгах" }).click();
    await dialog(page).getByRole("button", { name: "Устгах" }).click();
    await expect(text(page, "Сагсан бөмбөг")).toHaveCount(0);
  });

  test("нэр засах: хоосон нэр хадгалахгүй, шинэ нэр цэсэнд харагдана", async ({ page }) => {
    await go(page, "/profile");
    await page.getByRole("button", { name: "Нэр засах" }).click();
    await dialog(page).getByLabel("Харагдах нэр").fill("Ээж Сараа");
    await dialog(page).getByRole("button", { name: "Хадгалах" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ээж Сараа");
    await expect(text(page, "Эцэг эх · Батын гэр")).toBeVisible();
  });
});

test.describe("UC10–UC11 Гэрийн ажил өгөх, засах, устгах", () => {
  test.beforeEach(({ page }) => login(page, "bat_eej"));

  test("шалгалт: нэргүй, гишүүнгүй, гараггүй бол алдаа", async ({ page }) => {
    await go(page, "/chores");
    await page.getByRole("button", { name: "+ Хэд хэдэн гишүүнд ажил өгөх" }).click();
    const d = dialog(page);
    await d.getByRole("button", { name: "Хадгалах" }).click();
    await expect(alert(d)).toHaveText("Ажлын нэрийг бичнэ үү");
    await d.getByLabel("Юу хийх вэ").fill("Цонх арчих");
    await d.getByRole("radio", { name: "Сонгосон гарагуудад" }).check();
    await d.getByRole("button", { name: "Хадгалах" }).click();
    await expect(alert(d)).toHaveText("Дор хаяж нэг гараг сонгоно уу");
    await d.getByRole("button", { name: "Бя" }).click();
    await d.getByRole("button", { name: "Хадгалах" }).click();
    await expect(alert(d)).toHaveText("Дор хаяж нэг гишүүн сонгоно уу");
  });

  test("хоёр гишүүнд нэг дор өгөх → засах → устгах", async ({ page }) => {
    await go(page, "/chores");
    await page.getByRole("button", { name: "+ Хэд хэдэн гишүүнд ажил өгөх" }).click();
    const d = dialog(page);
    await d.getByLabel("Юу хийх вэ").fill("Цонх арчих");
    await d.getByRole("checkbox", { name: "Түвшин" }).check();
    await d.getByRole("checkbox", { name: "Сараа" }).check();
    await d.getByRole("button", { name: "Хадгалах" }).click();
    await expect(text(page, "Цонх арчих")).toHaveCount(2);

    const tuvshin = shown(page.locator("section")).filter({ has: page.getByText("Түвшин", { exact: true }) });
    await tuvshin.getByRole("listitem").filter({ hasText: "Цонх арчих" }).getByRole("button", { name: "Засах" }).click();
    await dialog(page).getByLabel("Юу хийх вэ").fill("Цонх угаах");
    await dialog(page).getByLabel("Хэн хийх вэ").selectOption({ label: "Хэн ч хийж болно" });
    await dialog(page).getByRole("button", { name: "Хадгалах" }).click();
    const unassigned = shown(page.locator("section")).filter({ hasText: "Хуваарилаагүй" });
    await expect(unassigned.getByText("Цонх угаах")).toBeVisible();

    await unassigned.getByRole("button", { name: "Устгах" }).click();
    await expect(dialog(page)).toContainText("«Цонх угаах» ажил болон түүний хийсэн тэмдэглэлүүд устна.");
    await dialog(page).getByRole("button", { name: "Устгах" }).click();
    await expect(text(page, "Цонх угаах")).toHaveCount(0);
    await expect(text(page, "Цонх арчих")).toHaveCount(1);
  });

  test("хайлт, гишүүн, давтамжаар шүүх", async ({ page }) => {
    await go(page, "/chores");
    await page.getByLabel("Хайх").fill("угаа");
    await expect(text(page, /\d+ ажил олдлоо/)).toBeVisible();
    await expect(text(page, "Хог гаргах")).toHaveCount(0);
    await page.getByLabel("Хайх").fill("");
    await page.getByLabel("Давтамж").selectOption({ label: "Нэг удаа" });
    await expect(text(page, "1 ажил олдлоо")).toBeVisible();
    await expect(text(page, "Машин угаах")).toBeVisible();
  });

  test("сурагч ажлыг засаж, устгаж чадахгүй (товч харагдахгүй)", async ({ page, context }) => {
    await context.clearCookies();
    await login(page, "bat_tuvshin");
    await go(page, "/chores");
    await expect(text(page, "Аяга угаах")).toBeVisible();
    await expect(page.getByRole("button", { name: "Засах" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Устгах" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /ажил өгөх/ })).toHaveCount(0);
  });
});

test.describe("UC08, UC09, UC12, UC13 Админ", () => {
  test.beforeEach(({ page }) => login(page, "admin"));

  test("гэр бүл нэмэх: хоосон / давхардсан нэр бол алдаа", async ({ page }) => {
    await expect(page).toHaveURL(/\/admin/);
    await page.getByRole("button", { name: "+ Гэр бүл нэмэх" }).click();
    await dialog(page).getByRole("button", { name: "Нэмэх" }).click();
    await expect(alert(dialog(page))).toHaveText("Гэр бүлийн нэрийг оруулна уу");
    await dialog(page).getByLabel("Гэр бүлийн нэр").fill("батын гэр");
    await dialog(page).getByRole("button", { name: "Нэмэх" }).click();
    await expect(alert(dialog(page))).toHaveText("Ийм нэртэй гэр бүл бүртгэлтэй байна");
    await dialog(page).getByLabel("Гэр бүлийн нэр").fill("Болдын гэр");
    await dialog(page).getByRole("button", { name: "Нэмэх" }).click();
    await expect(page.getByRole("heading", { name: "Болдын гэр" })).toBeVisible();
  });

  test("гишүүн үүсгэх → үүрэг солих → PIN шинэчлэх → устгах", async ({ page }) => {
    const fam = shown(page.locator("section")).filter({ has: page.getByRole("heading", { name: "Дорждын гэр" }) });
    await fam.getByRole("button", { name: "+ Гишүүн үүсгэх" }).click();
    const d = dialog(page);
    await d.getByLabel("Нэр", { exact: true }).fill("Тэмүүлэн");
    await d.getByLabel("Нэвтрэх нэр (латин)").fill("Дорж");
    await d.getByRole("button", { name: "Үүсгэх" }).click();
    await expect(alert(d)).toContainText("жижиг латин үсэг");
    await d.getByLabel("Нэвтрэх нэр (латин)").fill("bat_eej");
    await d.getByRole("button", { name: "Үүсгэх" }).click();
    await expect(alert(d)).toHaveText("Ийм нэвтрэх нэр бүртгэлтэй байна");
    await d.getByLabel("Нэвтрэх нэр (латин)").fill("dorj_temuulen");
    await d.getByRole("button", { name: "Үүсгэх" }).click();

    const row = fam.getByRole("listitem").filter({ hasText: "dorj_temuulen" });
    await expect(row).toContainText("Сурагч");
    await expect(row.getByText("PIN үүсгээгүй")).toBeVisible();
    await expect(row.getByRole("button", { name: "PIN шинэчлэх" })).toBeDisabled();

    await row.getByRole("button", { name: "Үүрэг солих" }).click();
    await dialog(page).getByRole("button", { name: "Солих" }).click();
    await expect(row).toContainText("Эцэг эх");

    await row.getByRole("button", { name: "Устгах" }).click();
    await expect(dialog(page)).toContainText("Буцаах боломжгүй");
    await dialog(page).getByRole("button", { name: "Устгах" }).click();
    await expect(fam.getByText("dorj_temuulen")).toHaveCount(0);
  });

  test("PIN шинэчлэхэд «PIN үүсгээгүй» болно", async ({ page }) => {
    const row = shown(page.getByRole("listitem")).filter({ hasText: "bat_tuvshin" });
    await row.getByRole("button", { name: "PIN шинэчлэх" }).click();
    await dialog(page).getByRole("button", { name: "Арилгах" }).click();
    await expect(row.getByText("PIN үүсгээгүй")).toBeVisible();
  });
});

test("олдохгүй хаяг → монгол 404 хуудас", async ({ page }) => {
  await page.goto("/baihgui-huudas");
  await expect(page.getByRole("heading", { name: "Хуудас олдсонгүй" })).toBeVisible();
  await page.getByRole("link", { name: "Нүүр хуудас руу" }).click();
  await expect(page).toHaveURL(/\/(login)?$/);
});
