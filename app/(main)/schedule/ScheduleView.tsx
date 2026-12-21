"use client";

import { useState } from "react";
import { PageSkeleton } from "@/components/PageState";
import DayDialog from "@/app/(main)/profile/DayDialog";
import { Avatar, Card, PageTitle, linkClass } from "@/components/ui";
import { ROLE_NAMES, WEEKDAYS, WEEKDAYS_SHORT, finishTime, weekdayOf, type Member } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { useToday } from "@/lib/useToday";

/** Хуваарь (UC07): сонгосон гарагт гишүүн бүр хэзээ тарахыг харуулна */
export default function ScheduleView() {
  const today = useToday();
  // Сонгосон гараг. Сонгоогүй бол өнөөдрийн гараг
  const [selection, select] = useState<number | null>(null);
  // Хуваарийг нь оруулж буй (анх нэвтрээгүй) гишүүн
  const [editing, setEditing] = useState<Member | null>(null);
  const { user, members, schedules, avatars } = useStore();
  if (!today) return <PageSkeleton />;
  const weekday = selection ?? weekdayOf(today);
  const family = members.filter((member) => member.familyId !== null && member.familyId === user.familyId);

  return (
    <div className="grid gap-5">
      <PageTitle>Гэр бүлийн хуваарь</PageTitle>
      <div role="group" aria-label="Гараг сонгох" className="grid grid-cols-7 gap-1.5 sm:flex sm:gap-2">
        {WEEKDAYS.map((name, i) => (
          <button key={name} type="button" aria-label={name} aria-pressed={weekday === i + 1} onClick={() => select(i + 1)}
            className="h-9 rounded-full border border-line bg-white text-[13px] font-semibold sm:px-3.5 aria-pressed:border-dark aria-pressed:bg-dark aria-pressed:text-white">
            <span className="sm:hidden">{WEEKDAYS_SHORT[i]}</span>
            <span className="hidden sm:inline">{name}</span>
          </button>
        ))}
      </div>
      <Card>
        <h2 className="text-[19px] font-bold">{WEEKDAYS[weekday - 1]} гарагт хэн хэзээ тарах вэ?</h2>
        <ul className="mt-3 divide-y divide-soft">
          {family.map((member) => {
            const day = schedules[member.id]?.[weekday];
            const end = finishTime(day);
            // Мөрийн баруун талын бичвэр: тарах цаг, амралт эсвэл оруулаагүй
            const status = !day ? "Хуваарь оруулаагүй" : day.place === "off" ? "Амралтын өдөр"
              : end ? `${end} · ${day.place === "school" ? "Хичээл тарна" : "Ажил тарна"}` : "Тарах цаг оруулаагүй";
            return (
              <li key={member.id} className="flex items-center gap-3 py-3">
                <Avatar name={member.name} src={avatars[member.id]} />
                <div className="min-w-0 flex-1"><b>{member.name}</b><div className="text-xs text-muted">{ROLE_NAMES[member.role]}</div></div>
                <div className="text-right">
                  <span className="block text-sm font-semibold">{status}</span>
                  {/* Анх нэвтрээгүй гишүүний хуваарийг гэр бүлийнхэн нь оруулна (Дүрэм 14) */}
                  {!member.hasPin && member.id !== user.id && (
                    <button type="button" onClick={() => setEditing(member)} aria-label={`${member.name}: хуваарь ${day ? "засах" : "оруулах"}`} className={linkClass}>
                      {day ? "Хуваарь засах" : "Хуваарь оруулах"}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
      {editing && <DayDialog weekday={weekday} member={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
