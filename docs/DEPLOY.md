# Эцсийн байршуулалт (6-р долоо хоног · Гишүүн 3)

Сайт: **https://manai-ger-alpha.vercel.app** — `main` branch-д PR нэгдэх бүрт Vercel автоматаар шинэчилнэ.
Pull Request бүрд Vercel тусдаа **Preview** хаяг гаргадаг: нэгтгэхээс өмнө тэнд шалгана.

## 1. Vercel-ийн тохиргоо

**Settings → Environment Variables** — гурван утга, бүгд **Production** ба **Preview** (бүх branch) дээр:

| Key | Хаанаас | Төрөл |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Config |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | мөн тэнд, **anon / publishable** түлхүүр | Config |
| `SUPABASE_SERVICE_ROLE_KEY` | мөн тэнд, **service_role / secret** түлхүүр | **Secret** |

* `SUPABASE_SERVICE_ROLE_KEY` дутуу бол анх нэвтрэх гишүүн PIN үүсгэхэд **«Сервер тохируулагдаагүй байна»** гэж гарна, админ гишүүн үүсгэж, PIN шинэчилж чадахгүй.
* Энэ түлхүүрийн өмнө `NEXT_PUBLIC_` **бүү** залга — тэгвэл хөтөч рүү очиж хэн ч бүх өгөгдлийг уншина.
* Preview-ийг нэг нэг branch-аар бүү сонго — «All Preview branches» сонговол шинэ branch-ууд ч түлхүүртэй болно.
* Ижил нэртэй хувьсагч аль хэдийн байвал шинээр нэмэхгүй, тэр мөрийн **⋯ → Edit**-ээр засна.
* Хувьсагч нэмсэн, засварласны дараа **Deployments → сүүлийн Production → ⋯ → Redeploy** заавал хийнэ.

## 2. Supabase-ийн тохиргоо

1. SQL Editor-т `supabase/01` … `13`-ыг дарааллаар нь ажиллуулсан байх (Гишүүн 2). `04_seed.sql` — зөвхөн туршилтад.
2. **Authentication → URL Configuration → Site URL** = `https://manai-ger-alpha.vercel.app`.
3. Гишүүд жинхэнэ имэйлгүй (`нэр@manai-ger.local`), админ үүсгэхэд имэйл нь шууд баталгаажсан байдаг — имэйлийн тохиргоо хэрэггүй.
4. Нөөц хуулбар (Гишүүн 2): **Database → Backups**.

## 3. Байршуулсны дараа 5 минутын шалгалт

Production хаяг дээр, утас болон компьютер дээр:

- [ ] `/login` нээгдэж, лого, favicon харагдана
- [ ] Шинэ гишүүн анх нэвтэрч PIN үүсгэнэ (алдаагүй)
- [ ] Эцэг эх ажил өгч, хүүхэд «хийсэн» гэж тэмдэглэнэ → 7 хоногийн тайланд гарна
- [ ] Захиалга нэмж, «авсан» гэж тэмдэглэнэ
- [ ] Админ гишүүн үүсгэж, PIN шинэчилнэ
- [ ] Гараад `/` руу ороход `/login` руу шилжинэ

## 4. Ямар нэг юм эвдэрвэл

**Deployments** → өмнөх ажиллаж байсан deployment → **⋯ → Promote to Production**. Нэг минутанд хуучин хувилбар руу буцна. Дараа нь алдааг branch дээр засаж PR-аар оруулна.

## 5. Өөрийн домэйн (заавал биш)

1. **Settings → Domains → Add** → жишээ нь `manaiger.mn`
2. Vercel-ийн зааж өгсөн DNS бичлэгийг домэйн худалдаж авсан газартаа нэмнэ (ихэвчлэн `A 76.76.21.21`, `www` дээр `CNAME cname.vercel-dns.com`).
3. Шалгагдсаны дараа Supabase-ийн **Site URL**-ийг шинэ домэйн болгоно.
