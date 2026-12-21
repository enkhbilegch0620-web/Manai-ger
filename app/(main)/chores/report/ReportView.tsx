"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LoadError, PageSkeleton } from "@/components/PageState";
import { Avatar, Button, Card, CardTitle, PageTitle, linkClass } from "@/components/ui";
import { userMessage } from "@/lib/errors";
import { WEEKDAYS, WEEKDAYS_SHORT, weekdayOf } from "@/lib/mock-data";
import { REPORT_DAYS, buildReport, type DoneMap, type ReportCell } from "@/lib/report";
import { useStore } from "@/lib/store";
import { addDays, useToday } from "@/lib/useToday";

// Төлөвийн бичвэр (хулгана аваачих, дэлгэц уншигчид)
const STATE_TEXT: Record<ReportCell["state"], string> = {
  done: "хийсэн",
  missed: "хийгээгүй",
  pending: "хараахан хийгээгүй",
  none: "энэ өдөр байгаагүй",
};

// "12 сарын 21" хэлбэрийн огноо
const dateText = (d: Date) => `${d.getMonth() + 1} сарын ${d.getDate()}`;

// 7 хоногийн тайлан (6-р долоо хоног): гэр бүлийн гишүүн бүр юу хийснийг нэгтгэж, хэвлэж эсвэл PDF болгож болно.
export default function ReportView() {
  const today = useToday();
  const { user, members, chores, avatars, memberName, loadDone } = useStore();
  // Тайлангийн сүүлийн өдөр: 0 = өнөөдөр, -7 = өмнөх 7 хоног
  const [end, setEnd] = useState(0);
  // «Дахин оролдох» дарах бүрт нэмэгдэж, дахин уншуулна
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{ end: number; done: DoneMap } | null>(null);
  const [error, setError] = useState("");

  // Сонгосон 7 хоногийн хийсэн ажлуудыг уншина. stale: хурдан гүйлгэхэд хуучин хариуг хаяна
  useEffect(() => {
    let stale = false;
    loadDone(end - REPORT_DAYS + 1, end)
      .then((done) => {
        if (stale) return;
        setResult({ end, done });
        setError("");
      })
      .catch((e) => {
        if (!stale) setError(userMessage(e));
      });
    return () => {
      stale = true;
    };
  }, [end, attempt, loadDone]);

  if (!today) return <PageSkeleton />;

  // «Өмнөх», «Дараах» товч
  const go = (step: number) => {
    setError("");
    setEnd(end + step);
  };
  const family = members.filter((m) => m.familyId === user.familyId);
  const from = addDays(today, end - REPORT_DAYS + 1);
  // Уншсан өгөгдлөөс тайланг тооцно (lib/report.ts)
  const report = result?.end === end ? buildReport(chores, family, result.done, today, end) : null;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/chores" className={`${linkClass} mb-1 print:hidden`}>
            ‹ Гэрийн ажил
          </Link>
          <PageTitle sub={`${from.getFullYear()} оны ${dateText(from)} – ${dateText(addDays(today, end))}`}>7 хоногийн тайлан</PageTitle>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button type="button" variant="secondary" onClick={() => go(-REPORT_DAYS)}>
            ‹ Өмнөх
          </Button>
          <Button type="button" variant="secondary" disabled={end === 0} onClick={() => go(REPORT_DAYS)}>
            Дараах ›
          </Button>
          <Button type="button" disabled={!report || report.total === 0} onClick={() => window.print()}>
            Хэвлэх / PDF
          </Button>
        </div>
      </div>

      {error ? (
        <LoadError
          text={error}
          onRetry={() => {
            setError("");
            setAttempt(attempt + 1);
          }}
        />
      ) : !report ? (
        <PageSkeleton />
      ) : report.total === 0 ? (
        <Card>
          <p className="text-muted">Энэ 7 хоногт хийх гэрийн ажил байгаагүй.</p>
        </Card>
      ) : (
        <>
          <Card>
            <dl className="grid grid-cols-3 gap-4">
              <Stat label="Гүйцэтгэл" value={`${report.pct}%`} />
              <Stat label="Хийсэн" value={report.done} />
              <Stat label="Хийгээгүй" value={report.missed} />
            </dl>
            {report.pending > 0 && <p className="mt-3 text-[13px] text-muted">Өнөөдөр хийх {report.pending} ажил үлдсэн байна.</p>}
          </Card>

          <Card>
            <CardTitle eyebrow="Гишүүнээр" title="Хэн хэдэн ажил хийсэн бэ?" />
            <ul className="mt-2 divide-y divide-soft">
              {report.members.map(({ member, done, assigned, assignedDone }) => (
                <li key={member.id} className="flex items-center gap-3 py-3 break-inside-avoid">
                  <Avatar name={member.name} src={avatars[member.id]} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap justify-between gap-x-3">
                      <b>{member.name}</b>
                      <span className="font-semibold">{done} ажил хийсэн</span>
                    </div>
                    {assigned > 0 && (
                      <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded bg-soft">
                        <div className="h-full bg-dark" style={{ width: `${(100 * assignedDone) / assigned}%` }} />
                      </div>
                    )}
                    <p className="mt-1 text-xs text-muted">
                      {assigned > 0 ? `Өөрт нь оноосон ${assigned} удаагийн ажлаас ${assignedDone} нь хийгдсэн` : "Энэ 7 хоногт ажил оноогоогүй"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardTitle eyebrow="Ажлаар" title="Ажил бүрийн гүйцэтгэл" />
            <table className="mt-3 w-full table-fixed border-collapse">
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="pb-2 text-left font-semibold">
                    Ажил
                  </th>
                  {report.offsets.map((o) => {
                    const d = addDays(today, o);
                    const wd = weekdayOf(d);
                    return (
                      <th key={o} scope="col" abbr={WEEKDAYS[wd - 1]} className="w-[25px] pb-2 text-center font-semibold sm:w-11">
                        {WEEKDAYS_SHORT[wd - 1]}
                        <span className="block font-normal">{d.getDate()}</span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-soft border-t border-soft">
                {report.rows.map((r) => (
                  <tr key={r.chore.id} className="break-inside-avoid">
                    <th scope="row" className="py-2.5 pr-2 text-left font-normal break-words">
                      <span className="block font-semibold">{r.chore.title}</span>
                      <span className="text-xs text-muted">
                        {r.chore.memberId === null ? "Хэн ч хийж болно" : memberName(r.chore.memberId)} · {r.done}/{r.total}
                      </span>
                    </th>
                    {r.cells.map((c) => (
                      <td key={c.offset} className="text-center" title={c.by === undefined ? STATE_TEXT[c.state] : `${memberName(c.by)} хийсэн`}>
                        <Mark state={c.state} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p aria-hidden className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Mark state="done" /> Хийсэн
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mark state="missed" /> Хийгээгүй
              </span>
              {report.pending > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Mark state="pending" /> Өнөөдөр үлдсэн
                </span>
              )}
            </p>
          </Card>

          <Card>
            <CardTitle eyebrow="Өдрөөр" title="Хийсэн ажлууд" />
            <ul className="mt-2 divide-y divide-soft">
              {[...report.offsets].reverse().map((o) => {
                const d = addDays(today, o);
                const list = report.rows.flatMap((r) => r.cells.filter((c) => c.offset === o && c.by !== undefined).map((c) => ({ chore: r.chore, by: c.by! })));
                return (
                  <li key={o} className="grid gap-x-4 gap-y-1 py-3 break-inside-avoid sm:grid-cols-[170px_1fr]">
                    <b>
                      {WEEKDAYS[weekdayOf(d) - 1]}, {dateText(d)}
                    </b>
                    {list.length === 0 ? (
                      <span className="text-muted">Хийсэн ажил алга.</span>
                    ) : (
                      <ul className="flex flex-col gap-1">
                        {list.map(({ chore, by }) => (
                          <li key={chore.id} className="flex justify-between gap-3">
                            <span className="min-w-0 break-words">{chore.title}</span>
                            <span className="shrink-0 text-muted">{memberName(by)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}

/** Дээд хэсгийн нэг том тоо: гүйцэтгэл, хийсэн, хийгээгүй */
function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-[13px] font-semibold text-muted">{label}</dt>
      <dd className="text-[26px] leading-tight font-extrabold">{value}</dd>
    </div>
  );
}

/** Өнгөөр биш хэлбэрээр ялгарна: хар-цагаанаар хэвлэхэд ч уншигдана */
function Mark({ state }: { state: ReportCell["state"] }) {
  return (
    <span className="inline-block align-middle">
      <span className="sr-only">{STATE_TEXT[state]}</span>
      {state !== "none" && (
        <svg aria-hidden viewBox="0 0 16 16" className={`size-4 ${state === "missed" ? "text-danger" : state === "pending" ? "text-muted" : "text-ink"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {state === "done" && <path d="M3 8.5l3.2 3.2L13 5" />}
          {state === "missed" && <path d="M4.5 4.5l7 7m0-7l-7 7" />}
          {state === "pending" && <circle cx="8" cy="8" r="4.5" />}
        </svg>
      )}
    </span>
  );
}
