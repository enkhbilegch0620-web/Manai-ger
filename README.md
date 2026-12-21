# Манай гэр

Гэр бүлийн гэрийн ажил, цагийн хуваарь, дэлгүүрийн захиалгын вэб апп.

**Сайт:** https://manai-ger-alpha.vercel.app · **Дизайн:** [Figma](https://www.figma.com/design/UIdMf45ZHhR88kwxC8VoNY)

Next.js 16 · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage, RLS) · Vercel

## Юу хийдэг вэ

* **Нэвтрэх** — гишүүд өөрсдөө бүртгүүлэхгүй. Админ нэр өгнө, гишүүн анх ороход 4–8 оронтой PIN-ээ үүсгэнэ.
* **Нүүр** — өдрийн гэрийн ажил, захиалга, «миний ажил», тарсны дараах төлөвлөгөө. Ажлыг «хийсэн» гэж тэмдэглээд зураг хавсаргана.
* **Гэрийн ажил** — эцэг эх хэд хэдэн гишүүнд нэг дор ажил өгч, засаж, устгана. Хайлт, шүүлтүүр. **7 хоногийн тайлан** — хэн юу хийсэн, хэвлэх / PDF.
* **Хуваарь** — гараг сонгоход гишүүн бүр хэдэн цагт тарахыг харуулна.
* **Захиалга** — дэлгүүрээс авах зүйл нэмэх, «авсан» гэж тэмдэглэх, цэвэрлэх.
* **Ажил / Сурагч** — өөрийн 7 хоногийн хуваарь, хичээл, профайлын зураг.
* **Админ** — гэр бүл, гишүүн үүсгэх, үүрэг солих, PIN шинэчлэх, статистик.

Эрх: ажил өгөх, засах — зөвхөн эцэг эх; захиалга устгах — захисан хүн эсвэл эцэг эх; админ гэр бүлийн өгөгдлийг харахгүй. Энэ бүгдийг Supabase-ийн RLS шалгадаг.

## Ажиллуулах

```bash
npm install
npm run dev            # http://localhost:3000
```

**Supabase-гүй (жишээ горим):** `.env.local` байхгүй бол апп `lib/mock-data.ts`-ийн өгөгдлөөр ажиллана. Нэвтрэх нэрс: `bat_eej`, `bat_aav`, `bat_tuvshin`, `admin` — бүгд PIN `1234`. `bat_saraa` анх нэвтэрч PIN үүсгэнэ. Хуудсыг дахин ачаалахад жишээ өгөгдөл сэргэнэ.

**Supabase-тэй:** `.env.local.example`-ийг `.env.local` болгон хуулж бөглөнө:

| Хувьсагч | Хаанаас | Тайлбар |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | мөн тэнд (anon / publishable) | |
| `SUPABASE_SERVICE_ROLE_KEY` | мөн тэнд (service_role / secret) | Зөвхөн сервер. PIN үүсгэх, админ үйлдэлд хэрэгтэй. Git, чат руу бүү хуул |

Өгөгдлийн санг `supabase/01` … `13`-аар үүсгэнэ — дэлгэрэнгүйг [`supabase/README.md`](supabase/README.md).

## Шалгах

```bash
npm run lint
npm run build
npx playwright install chromium   # анх удаа
npm run test:e2e                  # use case-ийн 31 тест (жишээ горимд)
```

Supabase-ийн эрхийн тестүүд: SQL Editor-т `supabase/05`, `07`, `09`, `11`, `13` (бүгд ROLLBACK).

## Байршуулах

`main`-д нэгдсэн бүх зүйл Vercel-д автоматаар гарна. Тохиргоо, шалгах жагсаалт, буцаах арга: [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Хуудсууд

| Хаяг | Хуудас |
|---|---|
| `/login` | Нэвтрэх: нэр → PIN, анх удаа бол PIN үүсгэх |
| `/setup` | Анхны админ үүсгэх (админ байхгүй үед л) |
| `/` | Нүүр |
| `/chores` | Гэрийн ажил |
| `/chores/report` | 7 хоногийн тайлан |
| `/schedule` | Гэр бүлийн хуваарь |
| `/shop` | Захиалга |
| `/profile` | Ажил / Сурагч |
| `/admin` | Админ |

## Файлын бүтэц

```
app/
  (auth)/login, setup     нэвтрэх, анхны админ
  (main)/                 цэстэй хуудсууд: Нүүр, chores (+ report), schedule, shop, profile
  admin/                  админ
  error.tsx, not-found.tsx
components/
  ui.tsx                  Button, Field, Card, Avatar, Tag, PageTitle
  AppHeader.tsx, Logo.tsx цэс, лого
  PageState.tsx           ачаалж байна, уншиж чадсангүй, хадгалж байна
  Modal.tsx               цонх, баталгаажуулах цонх
lib/
  store.tsx               бүх хуудасны өгөгдөл: Supabase эсвэл жишээ горим
  db/                     Supabase query-нүүд (queries, storage, search, admin)
  auth-api.ts             нэвтрэх, PIN үүсгэх, гарах
  report.ts               7 хоногийн тайлангийн тооцоо
  errors.ts, limits.ts    алдааны мессеж, текстийн урт
  mock-data.ts            жишээ горимын өгөгдөл
proxy.ts                  нэвтрээгүй бол /login руу
supabase/                 SQL (хүснэгт, RLS, функц, тест) ба долоо хоног бүрийн тайлан
e2e/                      use case-ийн тест (Playwright)
docs/                     тайлан, байршуулалт, demo
```

## Баг ба долоо хоногийн тайлан

| | Үүрэг |
|---|---|
| Гишүүн 1 | Frontend: хуудас, дизайн, утсан дээрх харагдац |
| Гишүүн 2 | Backend: Supabase, хүснэгт, RLS — [`supabase/WEEK2.md`](supabase/WEEK2.md), [`WEEK3.md`](supabase/WEEK3.md), [`WEEK4.md`](supabase/WEEK4.md) |
| Гишүүн 3 | Login, өгөгдөлтэй холбох, тест, байршуулалт — [`docs/WEEK5_TEST.md`](docs/WEEK5_TEST.md), [`docs/DEPLOY.md`](docs/DEPLOY.md), [`docs/DEMO.md`](docs/DEMO.md) |

Найз нөхдөөр туршуулах заавар: [`docs/FRIEND_TEST.md`](docs/FRIEND_TEST.md).
