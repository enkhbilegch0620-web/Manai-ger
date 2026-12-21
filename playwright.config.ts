import { defineConfig, devices } from "@playwright/test";

// 5-р долоо хоног · Гишүүн 3: use case бүрийг эхнээс нь дуустал хөтөч дээр турших.
// Тест ЖИШЭЭ горимд (Supabase-гүй) ажиллана — бодит өгөгдөл өөрчлөгдөхгүй.
//   npm run test:e2e            → апп-ыг өөрөө асаагаад тестлэнэ
//   E2E_BASE_URL=http://localhost:3000 npm run test:e2e   → аль хэдийн асаасан апп дээр
// Анх удаа: npx playwright install chromium
const PORT = 3210;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e-report" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    locale: "mn-MN",
    timezoneId: "Asia/Ulaanbaatar",
    // Суулгасан Chrome ашиглах бол: E2E_CHROME=/path/to/chrome
    launchOptions: process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, testIgnore: /mobile\.spec\.ts/ },
    { name: "phone", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec\.ts/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        // Supabase-ийн түлхүүрийг хоосолж жишээ горимд асаана (.env.local байсан ч)
        command: `npx next dev -p ${PORT}`,
        env: { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "", SUPABASE_SERVICE_ROLE_KEY: "" },
        url: `${baseURL}/login`,
        timeout: 120_000,
        reuseExistingServer: true,
      },
});
