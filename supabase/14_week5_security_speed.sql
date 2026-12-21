-- =====================================================================
--  «Манай гэр» — 14_week5_security_speed.sql
--  5-р долоо хоног · Гишүүн 2: RLS-ийг дахин шалгаж олсон цоорхойг хаах,
--  удаан query-нүүдийг хурдасгах, админы статистикийн цагийн бүсийг засах.
--
--  01–12-ын дараа ажиллуулна. Дахин ажиллуулахад алдаа гарахгүй. Өгөгдөл өөрчлөхгүй.
--  ⚠ 03, 08, 12-ыг дахин ажиллуулбал энэ файлыг ч дахин ажиллуулна.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Хэрэглэгч зөвхөн апп-д хэрэгтэй багануудыг бичнэ
--    RLS мөрийг шалгадаг, баганыг шалгадаггүй. Тиймээс баганаар GRANT өгнө.
-- ---------------------------------------------------------------------

-- shopping: өмнө нь хүүхэд ordered_by-г өөрөөрөө сольж, бусдын захиалгыг устгаж чаддаг байсан.
--           got_by, got_at-ийг shopping_set_got() trigger бөглөнө.
revoke insert, update on public.shopping from authenticated;
grant insert (text, qty, family_id, ordered_by) on public.shopping to authenticated;
grant update (got)                              on public.shopping to authenticated;

-- chores: эцэг эх created_at / created_by-г өөрчилж тайлан, статистикийг гажуудуулж чаддаг байсан.
revoke insert, update on public.chores from authenticated;
grant insert (title, member_id, mode, once_date, family_id, created_by) on public.chores to authenticated;
grant update (title, member_id, mode, once_date)                        on public.chores to authenticated;

-- chore_done: photo_path-ийг зөвхөн set_chore_photo() бичнэ.
revoke insert, update on public.chore_done from authenticated;
grant insert (chore_id, done_date, done_by) on public.chore_done to authenticated;

-- Хүснэгт хоослох зэрэг эрх апп-д хэрэггүй (TRUNCATE нь RLS-ийг тойрдог)
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. Туслах функцууд: жагсаалтыг query бүрт НЭГ удаа тооцно
--    Өмнө нь in_my_family(...) мөр бүр дээр дуудагддаг тул мөр олшрох тусам удааширдаг байсан.
-- ---------------------------------------------------------------------
create or replace function private.my_member_ids()
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(p.id), '{}')
    from public.profiles p
   where p.family_id = (select family_id from public.profiles where id = auth.uid());
$$;

create or replace function private.my_chore_ids()
returns bigint[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(c.id), '{}')
    from public.chores c
   where c.family_id = (select family_id from public.profiles where id = auth.uid());
$$;

revoke all on function private.my_member_ids() from public, anon;
revoke all on function private.my_chore_ids()  from public, anon;
grant execute on function private.my_member_ids() to authenticated;
grant execute on function private.my_chore_ids()  to authenticated;

-- Хуваарь засах эрх: өмнөхтэй ижил, гэхдээ админ өөртөө хуваарь үүсгэхгүй (Дүрэм 7)
create or replace function private.can_edit_schedule(p_member uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
     where p.id = p_member
       and p.role <> 'admin'
       and (p.id = auth.uid()
            or (p.pin_set = false
                and p.family_id = (select family_id from public.profiles where id = auth.uid())))
  );
$$;

-- ---------------------------------------------------------------------
-- 3. RLS дүрмүүд
-- ---------------------------------------------------------------------
alter policy chore_days_select on public.chore_days
  using (chore_id = any ((select private.my_chore_ids())::bigint[]));

alter policy chore_done_select on public.chore_done
  using (chore_id = any ((select private.my_chore_ids())::bigint[]));

-- «Хийсэн» гэж зөвхөн өөрийнхөө нэрээр тэмдэглэнэ (өмнө нь өөр гишүүний нэрээр болдог байсан)
alter policy chore_done_insert on public.chore_done
  with check (private.chore_in_my_family(chore_id) and done_by = (select auth.uid()));

alter policy schedule_days_select on public.schedule_days
  using (member_id = any ((select private.my_member_ids())::uuid[]));

alter policy lessons_select on public.lessons
  using (member_id = any ((select private.my_member_ids())::uuid[]));

alter policy plans_select on public.plans
  using (member_id = any ((select private.my_member_ids())::uuid[]));

-- ---------------------------------------------------------------------
-- 4. Индекс: админы статистик хугацаагаар хайдаг
-- ---------------------------------------------------------------------
create index if not exists chore_done_date_idx on public.chore_done (done_date);

-- ---------------------------------------------------------------------
-- 5. admin_daily_activity: өдөр бүрд бүх хугацааг дахин тооцдог байсныг нэг удаа болгов
-- ---------------------------------------------------------------------
create or replace function public.admin_daily_activity(p_days int default 14)
returns table (day date, expected int, done int, shopping_added int)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_days int  := least(greatest(coalesce(p_days, 14), 1), 90);
  v_from date := current_date - (v_days - 1);
begin
  perform private.require_admin();
  return query
  with e as (
    select x.day as d, count(*)::int as n
      from private.expected_chores(v_from, current_date) x group by 1
  ), dn as (
    select x.done_date as d, count(*)::int as n
      from public.chore_done x
     where x.done_date between v_from and current_date group by 1
  ), sh as (
    select s.created_at::date as d, count(*)::int as n
      from public.shopping s
     where s.created_at >= v_from group by 1
  )
  select g::date, coalesce(e.n, 0), coalesce(dn.n, 0), coalesce(sh.n, 0)
    from generate_series(v_from, current_date, interval '1 day') g
    left join e  on e.d  = g::date
    left join dn on dn.d = g::date
    left join sh on sh.d = g::date
   order by 1;
end;
$$;
revoke all on function public.admin_daily_activity(int) from public, anon;
grant execute on function public.admin_daily_activity(int) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Цагийн бүс: сервер UTC тул Монголын 00:00–08:00 цагт «өнөөдөр» нь өчигдөр байсан.
--    Эдгээр функц дотор current_date, ::date нь Улаанбаатарын цагаар тооцогдоно.
-- ---------------------------------------------------------------------
alter function private.expected_chores(date, date) set timezone = 'Asia/Ulaanbaatar';
alter function public.admin_overview(int)          set timezone = 'Asia/Ulaanbaatar';
alter function public.admin_family_stats(int)      set timezone = 'Asia/Ulaanbaatar';
alter function public.admin_daily_activity(int)    set timezone = 'Asia/Ulaanbaatar';

commit;
