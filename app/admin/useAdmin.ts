"use client";

// Админ хуудасны өгөгдөл (4-р долоо хоног).
//   • Жишээ горим  — lib/mock-data.ts-ийн гэр бүл, гишүүдээр, хуудсан дээр л өөрчлөгдөнө.
//   • Supabase горим — гэр бүл, гишүүдийг уншина (RLS: админ бүгдийг харна).
//     Гэр бүл нэмэх, өөрийн нэр солих нь шууд Supabase руу бичнэ.
//     Гишүүн үүсгэх, үүрэг солих, PIN шинэчлэх, бүртгэл устгах, статистик нь lib/db/admin.ts-ийн
//     RPC-ээр (supabase/12_week4_admin.sql). Админ эсэхийг өгөгдлийн сан өөрөө шалгана.

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { USE_MOCK } from "@/lib/auth-shared";
import * as adminDb from "@/lib/db/admin";
import * as db from "@/lib/db/queries";
import { chores as mockChores, families as mockFamilies, members as mockMembers, shopping as mockShopping, type Role } from "@/lib/mock-data";
import { userMessage } from "@/lib/errors";
import { createClient } from "@/lib/supabase/client";

export type AdminFamily = { id: number; name: string };
export type AdminMember = { id: string; username: string; name: string; role: Role; familyId: number | null; hasPin: boolean };
export type NewMember = { familyId: number; username: string; name: string; role: "parent" | "child" };

/** Сүүлийн STATS_DAYS өдрийн гүйцэтгэл. completionPct: хийх ажил байгаагүй бол null. */
export type AdminStats = Pick<adminDb.AdminOverview, "chores" | "expected" | "done" | "completionPct" | "shoppingPending">;
type Stats = { total: AdminStats; byFamily: Record<number, AdminStats> };

export const STATS_DAYS = 7;
// Нэвтрэх нэрийн дүрэм: 3–30 тэмдэгт, жижиг латин үсэг, тоо, _ ба .
export const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;

// Том жижиг үсэг, хоосон зайг үл тоон хоёр нэрийг харьцуулна
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

const mockAdmin = mockMembers.find((m) => m.role === "admin")!;
// Жишээ гишүүнийг админы хуудасны хэлбэрт хувиргана
const toAdminMember = (m: (typeof mockMembers)[number]): AdminMember => ({
  id: String(m.id), username: m.username, name: m.name, role: m.role, familyId: m.familyId, hasPin: m.hasPin,
});

// Жишээ горимын статистик: жишээ ажил, захиалга бүгд 1-р гэр бүлийнх. Хийсэн тоо (19) нь зохиомол.
const mockExpected = mockChores.reduce((n, c) => n + (c.mode === "daily" ? STATS_DAYS : c.mode === "weekly" ? c.days.length : 0), 0);
const mockTotal: AdminStats = {
  chores: mockChores.length,
  expected: mockExpected,
  done: 19,
  completionPct: Math.round((100 * 19) / mockExpected),
  shoppingPending: mockShopping.filter((s) => !s.got).length,
};
const mockStats: Stats = { total: mockTotal, byFamily: { 1: mockTotal } };

/** Нийт ба гэр бүл тус бүрийн статистикийг Supabase-ээс уншина */
async function loadStats(client: ReturnType<typeof createClient>): Promise<Stats> {
  const [total, perFamily] = await Promise.all([adminDb.getAdminOverview(client, STATS_DAYS), adminDb.getFamilyStats(client, STATS_DAYS)]);
  return { total, byFamily: Object.fromEntries(perFamily.map((s) => [s.familyId, s])) };
}

/** Админ хуудасны бүх өгөгдөл, үйлдэл. AdminView.tsx үүнийг л дуудна */
export function useAdmin() {
  const live = !USE_MOCK;
  const router = useRouter();
  const sbRef = useRef<ReturnType<typeof createClient> | null>(null);
  // Supabase client-ийг анх хэрэг болоход нэг удаа үүсгэнэ
  const sb = () => (sbRef.current ??= createClient());

  const [me, setMe] = useState<AdminMember>(live ? { id: "", username: "", name: "", role: "admin", familyId: null, hasPin: true } : toAdminMember(mockAdmin));
  const [families, setFamilies] = useState<AdminFamily[]>(live ? [] : mockFamilies);
  const [members, setMembers] = useState<AdminMember[]>(live ? [] : mockMembers.filter((m) => m.role !== "admin").map(toAdminMember));
  /** null: ачаалж байгаа эсвэл уншиж чадаагүй */
  const [stats, setStats] = useState<Stats | null>(live ? null : mockStats);
  const [loading, setLoading] = useState(live);
  const [loadError, setLoadError] = useState("");
  const loadedRef = useRef(false);
  const [error, setError] = useState("");

  // Гэр бүл, гишүүд, статистикийг дахин уншина. Админ биш бол буцаана
  const reload = useCallback(async () => {
    const client = (sbRef.current ??= createClient());
    try {
      const self = await db.getMe(client);
      if (!self) return router.replace("/login");
      if (self.role !== "admin") return router.replace("/");
      const [fam, prof, nextStats] = await Promise.all([
        client.from("families").select("id, name").order("name"),
        client.from("profiles").select("id, username, name, role, family_id, pin_set").order("name"),
        loadStats(client).catch(() => null), // статистик унасан ч гэр бүл, гишүүдийг харуулна
      ]);
      if (fam.error) throw new db.DbError(fam.error.message, fam.error.code);
      if (prof.error) throw new db.DbError(prof.error.message, prof.error.code);
      type Row = { id: string; username: string; name: string; role: Role; family_id: number | null; pin_set: boolean };
      const all = (prof.data as Row[]).map((r) => ({
        id: r.id, username: r.username, name: r.name, role: r.role, familyId: r.family_id, hasPin: r.pin_set,
      }));
      setMe(all.find((m) => m.id === self.id) ?? { id: self.id, username: self.username, name: self.name, role: "admin", familyId: null, hasPin: true });
      setFamilies(fam.data as AdminFamily[]);
      setMembers(all.filter((m) => m.role !== "admin"));
      setStats(nextStats);
      loadedRef.current = true;
      setLoadError("");
      setLoading(false);
    } catch (e) {
      if (loadedRef.current) setError(userMessage(e));
      else setLoadError(userMessage(e));
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // Анхны уншилтыг session бэлэн болсны дараа эхлүүлнэ
    if (live) void (sbRef.current ??= createClient()).auth.getSession().then(() => reload());
  }, [live, reload]);

  /** Supabase руу бичээд дахин уншина. Алдааны мессеж буцаана (хоосон бол амжилттай). */
  async function write(op: () => Promise<unknown>): Promise<string> {
    let err = "";
    try {
      await op();
    } catch (e) {
      err = userMessage(e);
    }
    await reload();
    return err;
  }

  /** Цонхгүй үйлдэл: алдааг хуудасны дээд талд харуулна. */
  async function run(op: () => Promise<unknown>) {
    setError("");
    const err = await write(op);
    if (err) setError(err);
  }

  return {
    live, loading, loadError, error, me, families, members, stats,
    // Алдааны мессежийг хаах
    clearError: () => setError(""),
    // «Дахин оролдох» товч
    retry() {
      setLoadError("");
      setLoading(true);
      void reload();
    },
    // Нэг гэр бүлийн гишүүд
    membersOf: (familyId: number) => members.filter((m) => m.familyId === familyId),

    /** Шинэ гэр бүл. Алдааны мессеж буцаана (хоосон бол амжилттай). */
    async addFamily(name: string): Promise<string> {
      const n = name.trim();
      if (!n) return "Гэр бүлийн нэрийг оруулна уу";
      if (families.some((f) => same(f.name, n))) return "Ийм нэртэй гэр бүл бүртгэлтэй байна";
      if (!live) {
        setFamilies((prev) => [...prev, { id: Math.max(0, ...prev.map((f) => f.id)) + 1, name: n }]);
        return "";
      }
      return write(async () => {
        const res = await sb().from("families").insert({ name: n });
        if (res.error) throw new Error(res.error.code === "23505" ? "Ийм нэртэй гэр бүл бүртгэлтэй байна" : "Гэр бүл нэмж чадсангүй");
      });
    },

    /** Гишүүн үүсгэх (PIN-гүй үүснэ, анх нэвтрэхдээ өөрөө үүсгэнэ). */
    async createMember(m: NewMember): Promise<string> {
      const username = m.username.trim().toLowerCase();
      if (!m.name.trim()) return "Нэрийг оруулна уу";
      if (!USERNAME_RE.test(username)) return "Нэвтрэх нэр 3–30 тэмдэгт: жижиг латин үсэг, тоо, _ эсвэл .";
      if (members.some((x) => x.username === username) || me.username === username) return "Ийм нэвтрэх нэр бүртгэлтэй байна";
      if (live) return write(() => adminDb.createMember(sb(), { familyId: m.familyId, username, name: m.name.trim(), role: m.role }));
      setMembers((prev) => [...prev, { id: `new-${Date.now()}`, username, name: m.name.trim(), role: m.role, familyId: m.familyId, hasPin: false }]);
      return "";
    },

    /** Эцэг эх ↔ сурагч. */
    setRole(id: string, role: "parent" | "child") {
      if (live) return void run(() => adminDb.setMemberRole(sb(), id, role));
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
    },

    /** PIN-ийг арилгана: дараа нэвтрэхдээ шинээр үүсгэнэ. */
    resetPin(id: string) {
      if (live) return void run(() => adminDb.resetMemberPin(sb(), id));
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, hasPin: false } : m)));
    },

    /** Бүртгэл устгах (хуваарь, төлөвлөгөөний хамт). */
    deleteMember(id: string) {
      if (id === me.id) return setError("Өөрийн бүртгэлийг устгах боломжгүй");
      if (live) return void run(() => adminDb.deleteMember(sb(), id));
      setMembers((prev) => prev.filter((m) => m.id !== id));
    },

    /** Админ өөрийн нэрийг солих */
    rename(name: string) {
      const n = name.trim();
      setMe((prev) => ({ ...prev, name: n }));
      if (!live) return;
      void run(async () => {
        const res = await sb().from("profiles").update({ name: n }).eq("id", me.id).select("id");
        if (res.error) throw new db.DbError(res.error.message, res.error.code);
        if (!res.data?.length) throw new Error("Нэрийг хадгалж чадсангүй.");
      });
    },
  };
}
