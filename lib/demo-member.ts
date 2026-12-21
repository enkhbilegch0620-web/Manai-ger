import { currentUser, findMemberByUsername, type Member } from "@/lib/mock-data";
import { USE_MOCK } from "@/lib/auth-shared";

// Жишээ горим: сонгосон гишүүнийг хөтчийн sessionStorage-д хадгалах түлхүүр (таб хаахад арилна)
const key = "manai-ger.demo-member";

/** Нэвтэрсэн жишээ гишүүнийг санана */
export function rememberDemoMember(member: Member) {
  sessionStorage.setItem(key, member.username);
}

/** Санасан гишүүнийг уншина, байхгүй бол Ээж (currentUser) */
export function readDemoMember() {
  return (USE_MOCK && findMemberByUsername(sessionStorage.getItem(key) ?? "")) || currentUser;
}

/** Гарахад мартана */
export function forgetDemoMember() {
  sessionStorage.removeItem(key);
}
