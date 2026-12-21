// Хуудасны төлөвүүд: ачаалж байна, уншиж чадсангүй (5-р долоо хоног · Гишүүн 1).
import { Button, Card } from "@/components/ui";

// Ачаалж буйг харуулах саарал зурвасын загвар
const bar = "rounded bg-soft";

/** Өгөгдөл ирэх хүртэл картуудын байрыг харуулна. */
export function PageSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Ачаалж байна…</span>
      <div aria-hidden className="motion-safe:animate-pulse">
        <div className={`h-8 w-56 max-w-full ${bar}`} />
        <div className={`mt-3 mb-6 h-4 w-36 ${bar}`} />
        <div className="flex flex-col gap-5">
          {[4, 2].map((rows) => (
            <Card key={rows}>
              <div className={`h-5 w-40 ${bar}`} />
              {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="mt-5 flex items-center gap-3">
                  <div className="size-8 shrink-0 rounded-full bg-soft" />
                  <div className={`h-4 flex-1 ${bar}`} />
                </div>
              ))}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Өгөгдлийг огт уншиж чадаагүй үед: хоосон жагсаалтын оронд шалтгаан ба дахин оролдох товч. */
export function LoadError({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <Card className="py-10! text-center">
      <div role="alert">
        <h1 className="text-[19px] font-bold">Өгөгдлийг уншиж чадсангүй</h1>
        <p className="mt-1 mb-5 text-muted">{text}</p>
      </div>
      <Button type="button" onClick={onRetry}>
        Дахин оролдох
      </Button>
    </Card>
  );
}

/** Хадгалж буй үед доор гарах мэдэгдэл. Хурдан дуусвал анивчихгүйн тулд 0.4 секундийн дараа гарна. */
export function SavingNote() {
  return (
    <div role="status" className="saving-note fixed bottom-5 left-1/2 z-20 -translate-x-1/2 rounded-full bg-dark px-4 py-2 text-[13px] font-semibold text-white">
      Хадгалж байна…
    </div>
  );
}
