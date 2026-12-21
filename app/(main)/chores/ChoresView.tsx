"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/Modal";
import { Avatar, Button, Card, PageTitle, Tag, buttonClass, inputClass, linkClass } from "@/components/ui";
import { ROLE_NAMES, freqText, type Chore } from "@/lib/mock-data";
import { useStore, type ChoreFilter } from "@/lib/store";
import { useToday } from "@/lib/useToday";
import ChoreDialog from "./ChoreDialog";

// Нээлттэй цонх: ажил өгөх, засах, устгах эсвэл байхгүй
type Dialog = { kind: "create"; preselect?: number } | { kind: "edit"; chore: Chore } | { kind: "delete"; chore: Chore } | null;

// Давтамжийн шүүлтүүрийн сонголтууд
const MODES: [Chore["mode"], string][] = [
  ["daily", "Өдөр бүр"],
  ["weekly", "Гарагаар"],
  ["once", "Нэг удаа"],
];

// Гэрийн ажил (UC10, UC11): гишүүн бүрийн ажлыг картаар харуулна.
// Эцэг эх ажил өгч, засаж, устгана; сурагч зөвхөн харна.
// Дээд хэсэгт нэрээр хайх, гишүүн / давтамжаар шүүх (3-р долоо хоног · Гишүүн 1).
export default function ChoresView() {
  const today = useToday();
  const store = useStore();
  const { user, members, findChores } = store;
  // Зөвхөн эцэг эх ажил өгч, засаж, устгана (Дүрэм 8)
  const parent = user.role === "parent";
  const [dialog, setDialog] = useState<Dialog>(null);

  // Хайлт, шүүлтүүр
  const [q, setQ] = useState("");
  const [memberFilter, setMemberFilter] = useState<ChoreFilter["memberId"]>(null);
  const [modeFilter, setModeFilter] = useState<ChoreFilter["mode"]>(null);
  const [found, setFound] = useState<Set<number> | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const filtering = q.trim() !== "" || memberFilter !== null || modeFilter !== null;

  // Шүүлтүүр арилмагц хуучин үр дүнг хаяна — дахин хайхад өмнөх хайлтын үр дүн харагдахгүй
  const [wasFiltering, setWasFiltering] = useState(filtering);
  if (wasFiltering !== filtering) {
    setWasFiltering(filtering);
    if (!filtering) {
      setFound(null);
      setSearchFailed(false);
    }
  }

  // Хайлт, шүүлтүүр өөрчлөгдөх бүрт хайна. stale: хоцорч ирсэн хуучин хариуг хаяна
  useEffect(() => {
    if (!filtering) return;
    let stale = false;
    // Бичиж байх үед хүсэлт бүрт биш, 250 мс зогссоны дараа хайна
    const timer = setTimeout(() => {
      findChores({ q, memberId: memberFilter, mode: modeFilter })
        .then((ids) => {
          if (stale) return;
          setFound(ids);
          setSearchFailed(false);
        })
        .catch(() => {
          if (stale) return;
          setFound(null);
          setSearchFailed(true);
        });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [filtering, q, memberFilter, modeFilter, findChores]);

  // Ажил шүүлтүүрт тохирч байгаа эсэх
  const shown = (c: Chore) => !filtering || !found || found.has(c.id);
  // «Шүүлтүүр арилгах» дарахад
  const clearFilters = () => {
    setQ("");
    setMemberFilter(null);
    setModeFilter(null);
    setFound(null);
  };

  // Гэр бүлийн гишүүд, тэдний ажлууд, хэнд ч оноогоогүй ажлууд
  const family = members.filter((m) => m.familyId === user.familyId);
  const familyIds = new Set(family.map((m) => m.id));
  const familyChores = store.chores.filter((c) => c.memberId === null || familyIds.has(c.memberId));
  const visibleChores = familyChores.filter(shown);
  const unassigned = visibleChores.filter((c) => c.memberId === null);
  const visibleMembers = family.filter(
    (m) => (memberFilter === null || memberFilter === m.id) && (!filtering || visibleChores.some((c) => c.memberId === m.id)),
  );
  const close = () => setDialog(null);

  // Нэг ажлын мөр: нэр, давтамж, эцэг эхэд «Засах», «Устгах»
  const row = (c: Chore) => (
    <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
      <span className="min-w-0 flex-1 font-semibold">{c.title}</span>
      <Tag>{freqText(c, today)}</Tag>
      {parent && (
        <span className="flex gap-4">
          <button type="button" onClick={() => setDialog({ kind: "edit", chore: c })} className={linkClass}>
            Засах
          </button>
          <button type="button" onClick={() => setDialog({ kind: "delete", chore: c })} className={`${linkClass} text-danger`}>
            Устгах
          </button>
        </span>
      )}
    </li>
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <PageTitle sub={parent ? "Гишүүн бүрийн ажил" : "Өөрт оноогдсон ажлаа «Нүүр» хэсгээс тэмдэглэнэ"}>Гэрийн ажил</PageTitle>
        <div className="flex flex-wrap gap-2">
          <Link href="/chores/report" className={buttonClass("secondary")}>
            7 хоногийн тайлан
          </Link>
          {parent && (
            <Button type="button" onClick={() => setDialog({ kind: "create" })}>
              + Хэд хэдэн гишүүнд ажил өгөх
            </Button>
          )}
        </div>
      </div>

      <Card className="mb-5">
        <form role="search" onSubmit={(e) => e.preventDefault()} className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_180px_160px]">
          <div className="col-span-2 sm:col-span-1">
            <label htmlFor="chore-q" className="mb-1.5 block text-[13px] font-semibold">
              Хайх
            </label>
            <input
              id="chore-q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ажлын нэрээр хайх"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="chore-member" className="mb-1.5 block text-[13px] font-semibold">
              Гишүүн
            </label>
            <select
              id="chore-member"
              value={memberFilter === null ? "" : String(memberFilter)}
              onChange={(e) => setMemberFilter(e.target.value === "" ? null : e.target.value === "none" ? "none" : Number(e.target.value))}
              className={inputClass}
            >
              <option value="">Бүх гишүүн</option>
              {family.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
              <option value="none">Хуваарилаагүй</option>
            </select>
          </div>
          <div>
            <label htmlFor="chore-mode" className="mb-1.5 block text-[13px] font-semibold">
              Давтамж
            </label>
            <select
              id="chore-mode"
              value={modeFilter ?? ""}
              onChange={(e) => setModeFilter(e.target.value === "" ? null : (e.target.value as Chore["mode"]))}
              className={inputClass}
            >
              <option value="">Бүгд</option>
              {MODES.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </form>
        {filtering && (
          <p className={`mt-3 text-[13px] ${searchFailed ? "font-semibold text-danger" : "text-muted"}`} aria-live="polite">
            {searchFailed ? "Хайлт амжилтгүй боллоо, бүх ажлыг харуулж байна" : `${visibleChores.length} ажил олдлоо`} ·{" "}
            <button type="button" onClick={clearFilters} className="font-semibold text-ink hover:underline">
              Шүүлтүүр арилгах
            </button>
          </p>
        )}
      </Card>

      {filtering && visibleChores.length === 0 ? (
        <Card>
          <p className="text-muted">Хайлтад тохирох ажил олдсонгүй.</p>
        </Card>
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-2">
          {memberFilter !== "none" &&
            visibleMembers.map((m) => {
              const list = visibleChores.filter((c) => c.memberId === m.id);
              return (
                <Card key={m.id}>
                  <div className="flex items-center gap-3 pb-3">
                    <Avatar name={m.name} src={store.avatars[m.id]} />
                    <div>
                      <div className="text-[17px] font-bold">{m.name}</div>
                      <div className="text-xs text-muted">{ROLE_NAMES[m.role]}</div>
                    </div>
                  </div>
                  <ul className="divide-y divide-soft border-t border-soft">
                    {list.length === 0 && <li className="py-2.5 text-muted">Ажил оноогоогүй.</li>}
                    {list.map(row)}
                  </ul>
                  {parent && (
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: "create", preselect: m.id })}
                      className={`${linkClass} mt-1!`}
                    >
                      + {m.name}-д ажил өгөх
                    </button>
                  )}
                </Card>
              );
            })}

          {unassigned.length > 0 && (memberFilter === null || memberFilter === "none") && (
            <Card>
              <div className="pb-3">
                <div className="text-[17px] font-bold">Хуваарилаагүй</div>
                <div className="text-xs text-muted">Хэн ч хийж болно</div>
              </div>
              <ul className="divide-y divide-soft border-t border-soft">{unassigned.map(row)}</ul>
            </Card>
          )}
        </div>
      )}

      {today && (dialog?.kind === "create" || dialog?.kind === "edit") && (
        <ChoreDialog
          key={dialog.kind === "edit" ? `edit-${dialog.chore.id}` : `create-${dialog.preselect ?? "all"}`}
          chore={dialog.kind === "edit" ? dialog.chore : undefined}
          preselect={dialog.kind === "create" ? dialog.preselect : undefined}
          members={family}
          today={today}
          onClose={close}
          onCreate={store.addChores}
          onUpdate={store.updateChore}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Устгах уу?"
          text={`«${dialog.chore.title}» ажил болон түүний хийсэн тэмдэглэлүүд устна.`}
          onConfirm={() => store.deleteChore(dialog.chore.id)}
          onClose={close}
        />
      )}
    </div>
  );
}
