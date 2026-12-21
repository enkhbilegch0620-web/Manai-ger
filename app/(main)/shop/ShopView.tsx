"use client";

import { useEffect, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/Modal";
import { Button, Card, PageTitle, inputClass, linkClass } from "@/components/ui";
import { type ShoppingItem } from "@/lib/mock-data";
import { useStore, type ShopFilter } from "@/lib/store";
import { nowHM } from "@/lib/useToday";

type Dialog = { kind: "delete"; item: ShoppingItem } | { kind: "clear" } | null;

// Төлвийн шүүлтүүрийн товчнууд
const STATUSES: [ShopFilter["status"], string][] = [
  ["all", "Бүгд"],
  ["pending", "Аваагүй"],
  ["got", "Авсан"],
];

// Захиалга (UC05, UC06): гэр бүлийн дэлгүүрийн нэг жагсаалт.
// Нэрээр хайх, авсан / аваагүй, хэн захиснаар шүүх (3-р долоо хоног · Гишүүн 1).
export default function ShopView() {
  const store = useStore();
  const { user, memberName, members, findItems } = store;
  const [dialog, setDialog] = useState<Dialog>(null);
  const textRef = useRef<HTMLInputElement>(null);

  // Хайлт, шүүлтүүр
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ShopFilter["status"]>("all");
  const [orderedBy, setOrderedBy] = useState<number | null>(null);
  const [found, setFound] = useState<Set<number> | null>(null);
  const [searchFailed, setSearchFailed] = useState(false);
  const filtering = q.trim() !== "" || status !== "all" || orderedBy !== null;

  // Шүүлтүүр арилмагц хуучин үр дүнг хаяна — дахин хайхад өмнөх хайлтын үр дүн харагдахгүй
  const [wasFiltering, setWasFiltering] = useState(filtering);
  if (wasFiltering !== filtering) {
    setWasFiltering(filtering);
    if (!filtering) {
      setFound(null);
      setSearchFailed(false);
    }
  }

  // Бичихээ 250 мс зогсоосны дараа хайна. stale: хоцорч ирсэн хуучин хариуг хаяна
  useEffect(() => {
    if (!filtering) return;
    let stale = false;
    const timer = setTimeout(() => {
      findItems({ q, status, orderedBy })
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
  }, [filtering, q, status, orderedBy, findItems]);

  const family = members.filter((m) => m.familyId === user.familyId);
  // Аваагүй бараа эхэнд, авсан нь доор
  const items = [...store.items].sort((a, b) => Number(a.got) - Number(b.got));
  // Шүүлтүүрт тохирсон бараанууд
  const visible = items.filter((s) => !filtering || !found || found.has(s.id));
  const gotCount = items.filter((s) => s.got).length;
  // Дүрэм: захиалгыг захисан хүн эсвэл эцэг эх устгана (03_rls.sql shopping_delete)
  const canDelete = (s: ShoppingItem) => s.orderedBy === user.id || user.role === "parent";
  const close = () => setDialog(null);
  // «Шүүлтүүр арилгах» дарахад
  const clearFilters = () => {
    setQ("");
    setStatus("all");
    setOrderedBy(null);
    setFound(null);
  };

  // «Захих» дарахад: бараа нэмээд, дараагийнхыг бичихэд бэлэн болгоно
  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const text = String(data.get("text") ?? "").trim();
    // Нэр хоосон бол юу ч хийхгүй, курсорыг талбарт буцаана (UC05, 2а).
    if (!text) return textRef.current?.focus();
    store.addItem(text, String(data.get("qty") ?? "").trim(), user.id);
    form.reset();
    textRef.current?.focus();
  }

  return (
    <div className="flex flex-col gap-5">
      <PageTitle sub="Гэр бүлийн дэлгүүрийн жагсаалт">Захиалга</PageTitle>

      <Card>
        <form onSubmit={add} className="grid grid-cols-[1fr_100px] items-end gap-3 sm:grid-cols-[1fr_180px_auto]">
          <div>
            <label htmlFor="text" className="mb-1.5 block text-[13px] font-semibold">
              Юу авах вэ
            </label>
            <input
              ref={textRef}
              id="text"
              name="text"
              placeholder="Жишээ нь: Сүү"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="qty" className="mb-1.5 block text-[13px] font-semibold">
              Хэмжээ
            </label>
            <input
              id="qty"
              name="qty"
              placeholder="2 л"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <Button type="submit" className="col-span-2 h-10 sm:col-span-1">
            Захих
          </Button>
        </form>
      </Card>

      <div>
        <p className="text-[13px] font-semibold">
          {gotCount} / {items.length} авсан
        </p>
        <div className="mt-1.5 h-2 overflow-hidden rounded bg-soft" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={gotCount} aria-label="Авсан бараа">
          <div className="h-full bg-dark transition-[width] duration-200" style={{ width: `${items.length ? (gotCount / items.length) * 100 : 0}%` }} />
        </div>
      </div>

      <div role="search" className="grid grid-cols-[1fr_120px] items-end gap-3 sm:grid-cols-[1fr_140px_auto]">
        <div>
          <label htmlFor="shop-q" className="mb-1.5 block text-[13px] font-semibold">
            Хайх
          </label>
          <input
            id="shop-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Барааны нэрээр хайх"
            autoComplete="off"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="shop-by" className="mb-1.5 block text-[13px] font-semibold">
            Хэн захисан
          </label>
          <select
            id="shop-by"
            value={orderedBy ?? ""}
            onChange={(e) => setOrderedBy(e.target.value === "" ? null : Number(e.target.value))}
            className={inputClass}
          >
            <option value="">Бүгд</option>
            {family.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label="Төлөв" className="col-span-2 flex h-10 overflow-hidden sm:col-span-1 rounded-md border border-line bg-white">
          {STATUSES.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              onClick={() => setStatus(value)}
              className={`flex-1 px-3.5 text-[13px] font-semibold ${status === value ? "bg-dark text-white" : "hover:bg-bg"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {filtering && (
        <p className={`-mt-2 text-[13px] ${searchFailed ? "font-semibold text-danger" : "text-muted"}`} aria-live="polite">
          {searchFailed ? "Хайлт амжилтгүй боллоо, бүх барааг харуулж байна" : `${visible.length} бараа олдлоо`} ·{" "}
          <button type="button" onClick={clearFilters} className="font-semibold text-ink hover:underline">
            Шүүлтүүр арилгах
          </button>
        </p>
      )}

      <Card className="py-1.5!">
        <ul className="divide-y divide-soft">
          {items.length === 0 && <li className="py-3 text-muted">Жагсаалт хоосон байна. Авах зүйлээ дээр бичээд «Захих» дарна уу.</li>}
          {items.length > 0 && visible.length === 0 && <li className="py-3 text-muted">Хайлтад тохирох бараа олдсонгүй.</li>}
          {visible.map((s) => (
            <li key={s.id} className="flex items-center gap-3">
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3">
                <input
                  type="checkbox"
                  checked={s.got}
                  onChange={() => store.toggleGot(s.id, user.id, nowHM())}
                  aria-label={`${s.text} авсан`}
                  className="size-[18px] shrink-0 cursor-pointer accent-dark"
                />
                <div className="min-w-0 flex-1">
                  <div>
                    <span className={`font-semibold ${s.got ? "text-muted line-through" : ""}`}>{s.text}</span>
                    {s.qty && <span className="ml-2 text-[13px] text-muted">{s.qty}</span>}
                  </div>
                  <div className="text-xs text-muted">
                    {s.got ? `${memberName(s.gotBy ?? null)} авсан${s.gotAt ? ` · ${s.gotAt}` : ""}` : `${memberName(s.orderedBy)} захисан`}
                  </div>
                </div>
              </label>
              {!s.got && canDelete(s) && (
                <button type="button" onClick={() => setDialog({ kind: "delete", item: s })} className={`${linkClass} text-danger`}>
                  Устгах
                </button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {gotCount > 0 && (
        <div>
          <Button type="button" variant="secondary" onClick={() => setDialog({ kind: "clear" })}>
            Авсныг цэвэрлэх
          </Button>
        </div>
      )}

      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Устгах уу?"
          text={`«${dialog.item.text}» жагсаалтаас устгагдана.`}
          onConfirm={() => store.deleteItem(dialog.item.id)}
          onClose={close}
        />
      )}
      {dialog?.kind === "clear" && (
        <ConfirmDialog
          title="Авсныг цэвэрлэх үү?"
          text="Авсан гэж тэмдэглэсэн бүх бараа жагсаалтаас устна."
          confirmLabel="Цэвэрлэх"
          onConfirm={store.clearGot}
          onClose={close}
        />
      )}
    </div>
  );
}
