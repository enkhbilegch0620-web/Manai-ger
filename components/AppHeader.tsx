"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";
import LogoutButton from "@/components/LogoutButton";
import { Avatar } from "@/components/ui";
import type { Member } from "@/lib/mock-data";

// Цэсний нэг хэсэг: хаяг ба нэр
type Tab = { href: string; label: string };

/** Үүргээс хамаарсан цэс. Админд зөвхөн «Админ», бусдад 5 хэсэг. shopCount = аваагүй барааны тоо */
export function tabsFor(user: Member, shopCount: number): Tab[] {
  if (user.role === "admin") return [{ href: "/admin", label: "Админ" }];
  return [
    { href: "/", label: "Нүүр" },
    { href: "/chores", label: "Гэрийн ажил" },
    { href: "/schedule", label: "Хуваарь" },
    { href: "/shop", label: shopCount > 0 ? `Захиалга (${shopCount})` : "Захиалга" },
    // Хэрэглэгч уншигдаж дуустал (id 0) үүрэг нь тодорхойгүй
    { href: "/profile", label: user.id === 0 ? "Профайл" : user.role === "parent" ? "Ажил" : "Сурагч" },
  ];
}

/** Дээд цэс: лого, хуудсууд, нэвтэрсэн хүний нэр ба зураг, «Гарах» товч */
export default function AppHeader({ user, shopCount, avatarUrl }: { user: Member; shopCount: number; avatarUrl?: string }) {
  const pathname = usePathname();
  const tabs = tabsFor(user, shopCount);

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-white print:hidden">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 px-4 md:h-16 md:flex-nowrap md:px-6">
        <Link href={tabs[0].href} className="flex items-center gap-2 whitespace-nowrap py-2.5 text-[17px] font-extrabold md:py-0 md:text-xl">
          <Logo />
          Манай гэр
        </Link>
        <nav aria-label="Үндсэн цэс" className="order-last -mx-4 flex h-11 w-[calc(100%+2rem)] overflow-x-auto px-1.5 [scrollbar-width:none] md:order-none md:mx-0 md:h-full md:w-auto md:flex-1 md:gap-0.5 md:px-0">
          {tabs.map((t) => {
            // Одоо нээлттэй байгаа хуудсыг тодруулна
            const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center flex-auto justify-center whitespace-nowrap border-b-[3px] px-1.5 text-[13px] md:flex-none md:px-3 md:text-sm ${
                  active ? "border-dark font-bold text-ink" : "border-transparent font-medium text-muted hover:text-ink"
                }`}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-2 font-semibold">
          <Avatar name={user.name} src={avatarUrl} />
          <span className="max-w-[140px] truncate">{user.name}</span>
          <LogoutButton className="ml-1 whitespace-nowrap rounded-md border border-line px-2.5 py-1 text-[13px] font-semibold text-muted hover:bg-bg hover:text-ink disabled:opacity-50" />
        </div>
      </div>
    </header>
  );
}
