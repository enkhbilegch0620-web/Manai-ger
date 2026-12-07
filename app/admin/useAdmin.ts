"use client";

// Админ хуудасны өгөгдөл (4-р долоо хоног).
//   • Жишээ горим  — lib/mock-data.ts-ийн гэр бүл, гишүүдээр, хуудсан дээр л өөрчлөгдөнө.
//   • Supabase горим — гэр бүл, гишүүд, статистикийг уншина (RLS: админ бүгдийг харна).
//     Гэр бүл нэмэх, өөрийн нэр солих нь шууд Supabase руу бичнэ.
//     Гишүүн үүсгэх, үүрэг солих, PIN шинэчлэх, бүртгэл устгах нь lib/db/admin.ts-ийн
//     RPC-уудаар хийгдэнэ (4-р долоо хоног · Гишүүн 3, SQL нь Гишүүн 2-ын 12_week4_admin.sql).
//     Эдгээр функц SECURITY DEFINER бөгөөд дуудаж буй хүн админ эсэхийг Supabase дээр
//     шалгадаг тул service_role түлхүүр, server action шаардахгүй.

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { USE_MOCK } from "@/lib/auth-shared";
import {
  createMember as dbCreateMember, deleteMember as dbDeleteMember, getAdminOverview, getFamilyStats,
  resetMemberPin, setMemberRole, type AdminOverview, type FamilyStats,
} from "@/lib/db/admin";
import * as db from "@/lib/db/queries";
import {
  chores as mockChores, families as mockFamilies, members as mockMembers, shopping as mockShopping, type Role,
} from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";

export type AdminFamily = { id: number; name: string };
export type AdminMember = { id: string; username: string; name: string; role: Role; familyId: number | null; hasPin: boolean };
export type NewMember = { familyId: number; username: string; name: string; role: "parent" | "child" };
export type { AdminOverview, FamilyStats };

export const USERNAME_RE = /^[a-z0-9_.]{3,30}$/;

/** Статистикийн хугацаа: сүүлийн 7 хоног */
export const STATS_DAYS = 7;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

const mockAdmin = mockMembers.find((m) => m.role === "admin")!;
const toAdminMember = (m: (typeof mockMembers)[number]): AdminMember => ({
  id: String(m.id), username: m.username, name: m.name, role: m.role, familyId: m.familyId, hasPin: m.hasPin,
});

/**
 * Жишээ горимын статистик: гишүүдийн тоог жагсаалтаас тоолно.
 * Ажлын гүйцэтгэл өдөр бүрийн тэмдэглэл шаарддаг тул зөвхөн Supabase горимд тооцогдоно (null).
 */
function mockOverview(families: AdminFamily[], members: AdminMember[]): AdminOverview {
  const count = (role: Role) => members.filter((m) => m.role === role).length;
  return {
    families: families.length, parents: count("parent"), children: count("child"), admins: 1,
    withoutPin: members.filter((m) => !m.hasPin).length, chores: mockChores.length,
    expected: 0, done: 0, completionPct: null,
    shoppingPending: mockShopping.filter((s) => !s.got).length, shoppingGot: mockShopping.filter((s) => s.got).length,
    photos: 0,
  };
}

export function useAdmin() {
  const live = !USE_MOCK;
  const router = useRouter();
  const sbRef = useRef<ReturnType<typeof createClient> | null>(null);
  const sb = () => (sbRef.current ??= createClient());

  const [me, setMe] = useState<AdminMember>(live ? { id: "", username: "", name: "", role: "admin", familyId: null, hasPin: true } : toAdminMember(mockAdmin));
  const [families, setFamilies] = useState<AdminFamily[]>(live ? [] : mockFamilies);
  const [members, setMembers] = useState<AdminMember[]>(live ? [] : mockMembers.filter((m) => m.role !== "admin").map(toAdminMember));
  const [loading, setLoading] = useState(live);
  const [error, setError] = useState("");
  const [liveOverview, setLiveOverview] = useState<AdminOverview | null>(null);
  const [familyStats, setFamilyStats] = useState<Record<number, FamilyStats>>({});

  const reload = useCallback(async () => {
    const client = (sbRef.current ??= createClient());
    try {
      const self = await db.getMe(client);
      if (!self) return router.replace("/login");
      if (self.role !== "admin") return router.replace("/");
      const [fam, prof] = await Promise.all([
        client.from("families").select("id, name").order("name"),
        client.from("profiles").select("id, username, name, role, family_id, pin_set").order("name"),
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

      // Статистик (12_week4_admin.sql). Амжилтгүй болсон ч гэр бүл, гишүүдийн жагсаалт харагдсаар байна.
      try {
        const [overview, perFamily] = await Promise.all([getAdminOverview(client, STATS_DAYS), getFamilyStats(client, STATS_DAYS)]);
        setLiveOverview(overview);
        setFamilyStats(Object.fromEntries(perFamily.map((s) => [s.familyId, s])));
      } catch (e) {
        setError(`Статистик уншиж чадсангүй: ${message(e)}`);
      }
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    // Анхны уншилтыг session бэлэн болсны дараа эхлүүлнэ
    if (live) void (sbRef.current ??= createClient()).auth.getSession().then(() => reload());
  }, [live, reload]);

  /** Supabase руу бичээд дахин уншина. Алдааг дээд талд харуулна. Амжилттай бол true. */
  async function run(op: () => Promise<unknown>) {
    try {
      await op();
      return true;
    } catch (e) {
      setError(message(e));
      return false;
    } finally {
      await reload();
    }
  }

  return {
    live, loading, error, me, families, members,
    /** Нийт тойм (жишээ горимд жагсаалтаас тоолсон) */
    overview: live ? liveOverview : mockOverview(families, members),
    /** Гэр бүл тус бүрийн статистик (зөвхөн Supabase горимд) */
    statsOf: (familyId: number): FamilyStats | null => familyStats[familyId] ?? null,
    clearError: () => setError(""),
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
      const ok = await run(async () => {
        const res = await sb().from("families").insert({ name: n });
        if (res.error) throw new db.DbError(res.error.message, res.error.code);
      });
      return ok ? "" : "Гэр бүл нэмж чадсангүй";
    },

    /** Гишүүн үүсгэх (UC09). PIN-гүй үүснэ, анх нэвтрэхдээ өөрөө үүсгэнэ. Алдааг цонхон дотор харуулна. */
    async createMember(m: NewMember): Promise<string> {
      const username = m.username.trim().toLowerCase();
      const name = m.name.trim();
      if (!name) return "Нэрийг оруулна уу";
      if (!USERNAME_RE.test(username)) return "Нэвтрэх нэр 3–30 тэмдэгт: жижиг латин үсэг, тоо, _ эсвэл .";
      if (members.some((x) => x.username === username) || me.username === username) return "Ийм нэвтрэх нэр бүртгэлтэй байна";
      if (!live) {
        setMembers((prev) => [...prev, { id: `new-${Date.now()}`, username, name, role: m.role, familyId: m.familyId, hasPin: false }]);
        return "";
      }
      try {
        // Давхардал, эрхийг Supabase дахин шалгана (жишээ нь өөр админ яг одоо ижил нэр үүсгэсэн бол)
        await dbCreateMember(sb(), { familyId: m.familyId, username, name, role: m.role });
        await reload();
        return "";
      } catch (e) {
        return message(e);
      }
    },

    /** Үүрэг солих: эцэг эх ↔ сурагч. Админы үүргийг өөрчлөхгүй. */
    setRole(id: string, role: "parent" | "child") {
      if (!live) {
        setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role } : m)));
        return;
      }
      void run(() => setMemberRole(sb(), id, role));
    },

    /** PIN шинэчлэх (UC12): PIN арилж, бүх төхөөрөмжөөс гарна. Дараа нэвтрэхдээ шинээр үүсгэнэ. */
    resetPin(id: string) {
      if (!live) {
        setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, hasPin: false } : m)));
        return;
      }
      void run(() => resetMemberPin(sb(), id));
    },

    /** Бүртгэл устгах (UC13): хуваарь, төлөвлөгөөний хамт, профайлын зураг Storage-оос устна. */
    deleteMember(id: string) {
      if (id === me.id) return setError("Өөрийн бүртгэлийг устгах боломжгүй");
      if (!live) {
        setMembers((prev) => prev.filter((m) => m.id !== id));
        return;
      }
      void run(() => dbDeleteMember(sb(), id));
    },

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
