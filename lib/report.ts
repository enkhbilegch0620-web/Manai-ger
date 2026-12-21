// 7 хоногийн тайлангийн тооцоо (6-р долоо хоног · Гишүүн 1).
// Хийх ёстой ажлыг choresOn()-оор, хийснийг chore_done-оор тодорхойлно. Дүрэм нь
// supabase/12_week4_admin.sql-ийн expected_chores-той ижил: ажил үүсэхээс өмнөх өдрийг тооцохгүй.
import { choresOn, weekdayOf, type Chore, type Member } from "@/lib/mock-data";
import { addDays } from "@/lib/useToday";

// Тайлан хэдэн өдрийг хамрах
export const REPORT_DAYS = 7;

/** `${choreId}|${dayOffset}` → хийсэн гишүүний id */
export type DoneMap = Record<string, number>;

// Нэг ажлын нэг өдөр: хийсэн, хийгээгүй, өнөөдөр хүлээгдэж буй, тэр өдөр байгаагүй
export type ReportCell = { offset: number; state: "done" | "missed" | "pending" | "none"; by?: number };
// Хүснэгтийн нэг мөр (нэг ажил) ба нэг гишүүний нэгтгэл
export type ReportRow = { chore: Chore; cells: ReportCell[]; done: number; total: number };
export type ReportMember = { member: Member; done: number; assignedDone: number; assigned: number };
export type Report = {
  offsets: number[];
  rows: ReportRow[];
  members: ReportMember[];
  done: number;
  missed: number;
  /** Өнөөдрийн хараахан хийгээгүй ажил */
  pending: number;
  total: number;
  /** Хийх ажил байгаагүй бол null */
  pct: number | null;
};

/** `end` — тайлангийн сүүлийн өдөр (0 = өнөөдөр, -7 = өмнөх 7 хоног). */
export function buildReport(chores: Chore[], family: Member[], done: DoneMap, today: Date, end: number): Report {
  // Тайлангийн 7 өдөр, хуучнаас шинэ рүү
  const offsets = Array.from({ length: REPORT_DAYS }, (_, i) => end - REPORT_DAYS + 1 + i);
  // Өдөр бүрт хийх ёстой ажлуудын id
  const due = new Map(offsets.map((o) => [o, new Set(choresOn(chores, o, weekdayOf(addDays(today, o)), family).map((c) => c.id))]));

  // Ажил бүрийн 7 өдрийн төлөв. Энэ хугацаанд огт байгаагүй ажлыг хасна
  const rows = chores
    .map((chore): ReportRow => {
      const cells = offsets.map((offset): ReportCell => {
        const by = done[`${chore.id}|${offset}`];
        if (by !== undefined) return { offset, state: "done", by };
        const expected = due.get(offset)!.has(chore.id) && offset >= (chore.createdOffset ?? -Infinity);
        return { offset, state: !expected ? "none" : offset === 0 ? "pending" : "missed" };
      });
      return { chore, cells, done: cells.filter((c) => c.state === "done").length, total: cells.filter((c) => c.state !== "none").length };
    })
    .filter((r) => r.total > 0);

  const cells = rows.flatMap((r) => r.cells);
  // Тухайн төлөвтэй нүдний тоо
  const count = (state: ReportCell["state"]) => cells.filter((c) => c.state === state).length;
  const total = count("done") + count("missed") + count("pending");

  return {
    offsets,
    rows,
    members: family.map((member) => {
      const own = rows.filter((r) => r.chore.memberId === member.id);
      return {
        member,
        done: cells.filter((c) => c.by === member.id).length,
        assignedDone: own.reduce((n, r) => n + r.done, 0),
        assigned: own.reduce((n, r) => n + r.total, 0),
      };
    }),
    done: count("done"),
    missed: count("missed"),
    pending: count("pending"),
    total,
    pct: total === 0 ? null : Math.round((100 * count("done")) / total),
  };
}

/** Жишээ горимын түүх: өнгөрсөн өдрүүдийн ихэнх ажлыг эзэн нь хийсэн гэж үзнэ. */
export function sampleHistory(chores: Chore[], family: Member[], today: Date, from: number, to: number): DoneMap {
  const map: DoneMap = {};
  for (let o = from; o <= Math.min(to, -1); o++) {
    for (const c of choresOn(chores, o, weekdayOf(addDays(today, o)), family)) {
      if (c.createdOffset !== undefined && o < c.createdOffset) continue;
      if (c.memberId !== null && (c.id * 3 - o) % 5 !== 0) map[`${c.id}|${o}`] = c.memberId;
    }
  }
  return map;
}
