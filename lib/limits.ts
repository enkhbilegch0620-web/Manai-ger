// Текстийн дээд урт — Гишүүн 2-ын supabase/14_week5_rls_hardening.sql-ийн CHECK-тэй ИЖИЛ байна.
// Формын input-ууд maxLength-ээр ашиглана: урт текст хуудсыг эвдэхээс сэргийлнэ (5-р долоо хоногийн алдааны жагсаалт #4).
export const MAX = {
  familyName: 60,
  memberName: 40,
  username: 30,
  choreTitle: 80,
  shopText: 80,
  shopQty: 20,
  planText: 120,
  lessonName: 60,
  lessonRoom: 30,
  lessonTeacher: 40,
} as const;
