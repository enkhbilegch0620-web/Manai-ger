import MainContent from "@/components/MainContent";
import MainHeader from "@/components/MainHeader";
import { StoreProvider } from "@/lib/store";

// Нэвтэрсэн гишүүний бүх хуудсанд нийтлэг: дээд цэс + голын багана.
// StoreProvider нь хуудсууд хооронд жишээ өгөгдлийг хуваалцана.
// Нэвтрээгүй бол proxy.ts /login руу шилжүүлнэ.
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <MainHeader />
      <main className="mx-auto max-w-[960px] px-4 pt-6 pb-16 sm:pt-8 print:max-w-none print:p-0">
        <MainContent>{children}</MainContent>
      </main>
    </StoreProvider>
  );
}
