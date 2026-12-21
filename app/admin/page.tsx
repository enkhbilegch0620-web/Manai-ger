import type { Metadata } from "next";
import AdminView from "./AdminView";

export const metadata: Metadata = { title: "Админ · Манай гэр" };

/** /admin хуудас. Админ биш хүнийг proxy.ts нүүр хуудас руу буцаана */
export default function AdminPage() {
  return <AdminView />;
}
