import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui";

export const metadata: Metadata = { title: "Хуудас олдсонгүй · Манай гэр" };

/** Байхгүй хаяг руу ороход гарах 404 хуудас */
export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-[400px] rounded-2xl bg-white p-8 text-center">
        <h1 className="text-[22px] font-extrabold">Хуудас олдсонгүй</h1>
        <p className="mt-1 mb-6 text-muted">Хаяг буруу эсвэл хуудас устсан байна.</p>
        <Link href="/" className={buttonClass("primary", true)}>
          Нүүр хуудас руу буцах
        </Link>
      </div>
    </main>
  );
}
