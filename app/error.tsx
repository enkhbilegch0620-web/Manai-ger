"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui";

// Хуудас зурагдах үед санаандгүй алдаа гарвал хоосон дэлгэцийн оронд харуулна.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  // Алдааны дэлгэрэнгүйг хөгжүүлэгчид зориулж консолд бичнэ
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div role="alert" className="w-full max-w-[400px] rounded-2xl bg-white p-8 text-center">
        <h1 className="text-[22px] font-extrabold">Алдаа гарлаа</h1>
        <p className="mt-1 mb-6 text-muted">Хуудсыг нээж чадсангүй. Дахин оролдоно уу.</p>
        <Button type="button" block onClick={() => retry()}>
          Дахин оролдох
        </Button>
      </div>
    </main>
  );
}
