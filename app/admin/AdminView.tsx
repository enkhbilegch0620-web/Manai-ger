"use client";

import { useState } from "react";
import AppHeader from "@/components/AppHeader";
import { ConfirmDialog, Modal, ModalFooter } from "@/components/Modal";
import { LoadError, PageSkeleton } from "@/components/PageState";
import { Avatar, Button, Card, CardTitle, ErrorText, Field, Tag, linkClass } from "@/components/ui";
import { ROLE_NAMES } from "@/lib/mock-data";
import { STATS_DAYS, useAdmin, type AdminFamily, type AdminMember, type AdminStats } from "./useAdmin";

// Нээлттэй цонх: нэр засах, гэр бүл, гишүүн нэмэх, үүрэг, PIN, устгах
type Dialog =
  | { kind: "name" }
  | { kind: "family" }
  | { kind: "member"; family: AdminFamily }
  | { kind: "role"; member: AdminMember }
  | { kind: "pin"; member: AdminMember }
  | { kind: "delete"; member: AdminMember }
  | null;

// Солих үүрэг: эцэг эх ↔ хүүхэд
const otherRole = (m: AdminMember) => (m.role === "parent" ? "child" : "parent");

/** "19 / 26 ажил (73%)" */
const doneText = (s?: AdminStats) => (s && s.completionPct !== null ? `${s.done} / ${s.expected} ажил (${s.completionPct}%)` : "хийх ажил байгаагүй");

// Админ (UC08, UC09, UC12, UC13): гэр бүл нэмэх, гишүүн үүсгэх, үүрэг солих, PIN шинэчлэх, бүртгэл устгах, статистик.
// Дизайн: prototype/index.html-ийн «Админ» дэлгэц, wireframe 13–16.
export default function AdminView() {
  const admin = useAdmin();
  const { me, families, loading, error, stats } = admin;
  const [dialog, setDialog] = useState<Dialog>(null);
  const close = () => setDialog(null);
  const memberCount = admin.members.length;

  return (
    <>
      <AppHeader user={{ id: 0, username: me.username, name: me.name, role: "admin", familyId: null, hasPin: true }} shopCount={0} />
      {error && (
        <div role="alert" className="border-b border-danger/30 bg-danger/10">
          <div className="mx-auto flex max-w-[960px] items-start gap-3 px-4 py-2.5 text-[14px] font-semibold text-danger">
            <span className="flex-1">{error}</span>
            <button type="button" onClick={admin.clearError} aria-label="Алдааг хаах" className="text-[20px] leading-none hover:opacity-70">
              ×
            </button>
          </div>
        </div>
      )}

      {(loading || admin.loadError) && (
        <main className="mx-auto max-w-[960px] px-4 pt-6 pb-16 sm:pt-8">
          {loading ? <PageSkeleton /> : <LoadError text={admin.loadError} onRetry={admin.retry} />}
        </main>
      )}

      {!loading && !admin.loadError && (
        <main className="mx-auto flex max-w-[960px] flex-col gap-5 px-4 pt-6 pb-16 sm:pt-8">
          <Card className="flex flex-wrap items-center gap-4">
            <Avatar name={me.name || "А"} size="lg" />
            <div className="flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Админ</div>
              <h1 className="text-[22px] font-extrabold">{me.name || "…"}</h1>
              <p className="text-[13px] text-muted">
                {families.length} гэр бүл · {memberCount} гишүүн
              </p>
            </div>
            <div className="flex gap-2.5">
              <Button variant="secondary" type="button" onClick={() => setDialog({ kind: "name" })}>
                Нэр засах
              </Button>
            </div>
          </Card>

            <Card>
              <CardTitle eyebrow="Статистик" title={`Сүүлийн ${STATS_DAYS} хоног`} />
              {stats ? (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-soft pt-4 sm:grid-cols-4">
                  <Stat label="Ажлын гүйцэтгэл" value={stats.total.completionPct === null ? "—" : `${stats.total.completionPct}%`} note={stats.total.completionPct === null ? "хийх ажил байгаагүй" : `${stats.total.done} / ${stats.total.expected} хийсэн`} />
                  <Stat label="Гэрийн ажил" value={stats.total.chores} note="нийт бүртгэлтэй" />
                  <Stat label="Захиалга" value={stats.total.shoppingPending} note="одоо аваагүй" />
                  <Stat label="PIN үүсгээгүй" value={admin.members.filter((m) => !m.hasPin).length} note="анх нэвтрээгүй эсвэл шинэчилсэн" />
                </dl>
              ) : (
                <p className="mt-2 text-muted">Статистикийг уншиж чадсангүй.</p>
              )}
            </Card>

          <div>
            <Button type="button" onClick={() => setDialog({ kind: "family" })}>
              + Гэр бүл нэмэх
            </Button>
          </div>

          {families.length === 0 ? (
            <Card>
              <p className="text-muted">Гэр бүл бүртгэгдээгүй байна. Эхлээд гэр бүл нэмнэ үү.</p>
            </Card>
          ) : (
            families.map((f) => {
              const list = admin.membersOf(f.id);
              return (
                <Card key={f.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wide text-muted">Гэр бүл</div>
                      <h2 className="mt-0.5 text-[19px] font-bold">{f.name}</h2>
                      {stats && (
                        <p className="mt-0.5 text-[13px] text-muted">
                          Сүүлийн {STATS_DAYS} хоногт: {doneText(stats.byFamily[f.id])}
                        </p>
                      )}
                    </div>
                    <Button variant="secondary" type="button" className="h-9 px-3 text-[13px]" onClick={() => setDialog({ kind: "member", family: f })}>
                      + Гишүүн үүсгэх
                    </Button>
                  </div>
                  <ul className="divide-y divide-soft border-t border-soft">
                    {list.length === 0 && <li className="py-3 text-muted">Гишүүн алга.</li>}
                    {list.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center gap-3 py-2.5">
                        <Avatar name={m.name} />
                        <div className="min-w-[140px] flex-1">
                          <div className="font-semibold">{m.name}</div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
                            <span>{ROLE_NAMES[m.role]}</span>
                            <span>·</span>
                            <span className="font-mono text-[12px]">{m.username}</span>
                            {!m.hasPin && <Tag>PIN үүсгээгүй</Tag>}
                          </div>
                        </div>
                        <div className="flex gap-4">
                          <button type="button" onClick={() => setDialog({ kind: "role", member: m })} className={linkClass}>
                            Үүрэг солих
                          </button>
                          <button
                            type="button"
                            disabled={!m.hasPin}
                            onClick={() => setDialog({ kind: "pin", member: m })}
                            className={`${linkClass} disabled:cursor-default disabled:text-muted disabled:no-underline`}
                          >
                            PIN шинэчлэх
                          </button>
                          <button type="button" onClick={() => setDialog({ kind: "delete", member: m })} className={`${linkClass} text-danger`}>
                            Устгах
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })
          )}
        </main>
      )}

      {dialog?.kind === "name" && <NameDialog current={me.name} onSave={admin.rename} onClose={close} />}
      {dialog?.kind === "family" && <FamilyDialog onSave={admin.addFamily} onClose={close} />}
      {dialog?.kind === "member" && <MemberDialog family={dialog.family} onSave={admin.createMember} onClose={close} />}
      {dialog?.kind === "role" && (
        <Modal title="Үүрэг солих уу?" onClose={close} size="sm">
          <p className="text-muted">
            {dialog.member.name}: {ROLE_NAMES[dialog.member.role]} → {ROLE_NAMES[otherRole(dialog.member)]}.{" "}
            {otherRole(dialog.member) === "parent" ? "Гэрийн ажил өгөх, засах, устгах эрхтэй болно." : "Гэрийн ажил өгөх, засах, устгах эрхгүй болно."}
          </p>
          <ModalFooter
            onCancel={close}
            submitLabel="Солих"
            onSubmit={() => {
              admin.setRole(dialog.member.id, otherRole(dialog.member));
              close();
            }}
          />
        </Modal>
      )}
      {dialog?.kind === "pin" && (
        <ConfirmDialog
          title="PIN шинэчлэх үү?"
          text={`${dialog.member.name}-ийн PIN код арилна. Дараа нэвтрэхдээ шинээр үүсгэнэ.`}
          confirmLabel="Арилгах"
          onConfirm={() => admin.resetPin(dialog.member.id)}
          onClose={close}
        />
      )}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Бүртгэл устгах уу?"
          text={`${dialog.member.name}-ийн бүртгэл хуваарь, төлөвлөгөөний хамт устна. Буцаах боломжгүй.`}
          onConfirm={() => admin.deleteMember(dialog.member.id)}
          onClose={close}
        />
      )}
    </>
  );
}

/** Статистикийн нэг үзүүлэлт: нэр, том тоо, тайлбар */
function Stat({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div>
      <dt className="text-[13px] font-semibold">{label}</dt>
      <dd>
        <span className="block text-[26px] leading-tight font-extrabold">{value}</span>
        <span className="text-[13px] text-muted">{note}</span>
      </dd>
    </div>
  );
}

/** Админ өөрийн нэрийг засах цонх */
function NameDialog({ current, onSave, onClose }: { current: string; onSave: (name: string) => void; onClose: () => void }) {
  const [error, setError] = useState("");
  return (
    <Modal title="Нэр засах" onClose={onClose} size="sm">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
          if (!name) return setError("Нэрээ бичнэ үү");
          onSave(name);
          onClose();
        }}
      >
        <Field label="Нэр" id="admin-name" name="name" defaultValue={current} autoComplete="name" autoFocus />
        <div className="mt-3">
          <ErrorText>{error}</ErrorText>
        </div>
        <ModalFooter onCancel={onClose} />
      </form>
    </Modal>
  );
}

/** Гэр бүл нэмэх цонх (UC08). Алдаа гарвал цонх хаагдахгүй, шалтгааныг харуулна */
function FamilyDialog({ onSave, onClose }: { onSave: (name: string) => Promise<string>; onClose: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Гэр бүл нэмэх" onClose={onClose} size="sm">
      <form
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return; // хоёр дарахад хоёр удаа нэмэхгүй
          setBusy(true);
          const err = await onSave(String(new FormData(e.currentTarget).get("name") ?? ""));
          setBusy(false);
          if (err) return setError(err);
          onClose();
        }}
      >
        <Field label="Гэр бүлийн нэр" id="family-name" name="name" placeholder="Жишээ нь: Батын гэр" autoComplete="off" autoFocus />
        <div className="mt-3">
          <ErrorText>{error}</ErrorText>
        </div>
        <ModalFooter onCancel={onClose} submitLabel={busy ? "Нэмж байна…" : "Нэмэх"} />
      </form>
    </Modal>
  );
}

/** Гишүүн үүсгэх цонх (UC09): нэр, нэвтрэх нэр, үүрэг */
function MemberDialog({
  family,
  onSave,
  onClose,
}: {
  family: AdminFamily;
  onSave: (m: { familyId: number; username: string; name: string; role: "parent" | "child" }) => Promise<string>;
  onClose: () => void;
}) {
  const [role, setRole] = useState<"parent" | "child">("child");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Гишүүн үүсгэх" sub={family.name} onClose={onClose} size="sm">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const data = new FormData(e.currentTarget);
          setBusy(true);
          const err = await onSave({
            familyId: family.id,
            name: String(data.get("name") ?? ""),
            username: String(data.get("username") ?? ""),
            role,
          });
          setBusy(false);
          if (err) return setError(err);
          onClose();
        }}
      >
        <Field label="Нэр" id="member-name" name="name" placeholder="Жишээ нь: Түвшин" autoComplete="off" autoFocus />
        <Field
          label="Нэвтрэх нэр (латин)"
          id="member-username"
          name="username"
          placeholder="Жишээ нь: bat_tuvshin"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-semibold">Үүрэг</legend>
          <div className="flex h-10 overflow-hidden rounded-md border border-line bg-white">
            {(["parent", "child"] as const).map((r) => (
              <label key={r} className={`flex flex-1 cursor-pointer items-center justify-center text-[14px] font-semibold ${role === r ? "bg-dark text-white" : "hover:bg-bg"}`}>
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
                {ROLE_NAMES[r]}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-[13px] text-muted">PIN-гүй үүснэ. Гишүүн анх нэвтрэхдээ PIN-ээ өөрөө үүсгэнэ.</p>
        <ErrorText>{error}</ErrorText>
        <ModalFooter onCancel={onClose} submitLabel={busy ? "Үүсгэж байна…" : "Үүсгэх"} />
      </form>
    </Modal>
  );
}
