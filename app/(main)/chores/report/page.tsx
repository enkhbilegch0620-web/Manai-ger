import type { Metadata } from "next";
import ReportView from "./ReportView";

export const metadata: Metadata = { title: "7 хоногийн тайлан · Манай гэр" };

export default function ReportPage() {
  return <ReportView />;
}
