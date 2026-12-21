// Алдааг хэрэглэгчид ойлгомжтой монгол мессеж болгоно (5-р долоо хоног · Гишүүн 1).
// Манай SQL функцууд монгол мессеж буцаадаг тул түүнийг хэвээр харуулна.

// Интернэт тасарсан үед хөтчүүдийн өгдөг алдааны бичвэрүүд
const NETWORK = /failed to fetch|fetch failed|networkerror|network request failed|load failed/i;

export const OFFLINE_TEXT = "Холбогдож чадсангүй. Интернэтээ шалгаад дахин оролдоно уу.";

/** Дурын алдааг хэрэглэгчид харуулах монгол бичвэр болгоно */
export function userMessage(e: unknown): string {
  const text = e instanceof Error ? e.message : String(e);
  if (NETWORK.test(text)) return OFFLINE_TEXT;
  if (/jwt|refresh token/i.test(text)) return "Нэвтрэх хугацаа дууссан байна. Гараад дахин нэвтэрнэ үү.";
  if (/[а-яөүё]/i.test(text)) return text;
  console.error(e); // англи, техникийн алдааг хөгжүүлэгчид үлдээнэ
  return "Алдаа гарлаа. Дахин оролдоно уу.";
}
