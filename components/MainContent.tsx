"use client";

import { LoadError, PageSkeleton } from "@/components/PageState";
import { useStore } from "@/lib/store";

// Өгөгдөл бэлэн болтол хуудсыг харуулахгүй: эс бөгөөс "Жагсаалт хоосон" гэж буруу харагдана.
export default function MainContent({ children }: { children: React.ReactNode }) {
  const { loading, loadError, retry } = useStore();
  // Уншиж байна → саарал загвар
  if (loading) return <PageSkeleton />;
  // Уншиж чадаагүй → шалтгаан, «Дахин оролдох» товч
  if (loadError) return <LoadError text={loadError} onRetry={retry} />;
  return children;
}
