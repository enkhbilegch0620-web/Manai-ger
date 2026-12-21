import type { Metadata } from "next";
import ChoresView from "./ChoresView";

export const metadata: Metadata = { title: "Гэрийн ажил · Манай гэр" };

/** /chores хуудас */
export default function ChoresPage() {
  return <ChoresView />;
}
