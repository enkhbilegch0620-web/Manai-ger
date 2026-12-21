import type { Metadata } from "next";
import ScheduleView from "./ScheduleView";

export const metadata: Metadata = { title: "Хуваарь · Манай гэр" };
/** /schedule хуудас */
export default function SchedulePage() {
  return <ScheduleView />;
}
