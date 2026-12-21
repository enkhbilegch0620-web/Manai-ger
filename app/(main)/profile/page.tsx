import type { Metadata } from "next";
import ProfileView from "./ProfileView";

export const metadata: Metadata = { title: "Профайл · Манай гэр" };
/** /profile хуудас: эцэг эхэд «Ажил», хүүхдэд «Сурагч» нэртэй */
export default function ProfilePage() {
  return <ProfileView />;
}
