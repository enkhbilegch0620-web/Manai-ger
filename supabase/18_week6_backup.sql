-- =====================================================================
--  «Манай гэр» — 18_week6_backup.sql
--  6-р долоо хоног · Гишүүн 2: нөөц хуулбар авах. Зөвхөн уншина, юу ч өөрчлөхгүй.
--
--  Run → үр дүнгийн нэг нүдний утгыг хуулж manai-ger-ОГНОО.json нэрээр хадгална.
--  ⚠ Гэр бүлүүдийн хувийн мэдээлэл агуулна: GitHub, чатад БҮҮ тавь.
--    (repo-гийн backups/ хавтас .gitignore-д орсон.)
--
--  Орохгүй зүйлс: PIN (сэргээсний дараа гишүүн бүр шинээр үүсгэнэ), Storage дахь зураг.
--  Сэргээх: 19_week6_restore.sql
-- =====================================================================

select jsonb_build_object(
  'app',           'manai-ger',
  'version',       1,
  'taken_at',      now(),
  'families',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.families x),
  'profiles',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at, x.id), '[]') from public.profiles x),
  'chores',        (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.chores x),
  'chore_days',    (select coalesce(jsonb_agg(to_jsonb(x) order by x.chore_id, x.weekday), '[]') from public.chore_days x),
  'chore_done',    (select coalesce(jsonb_agg(to_jsonb(x) order by x.chore_id, x.done_date), '[]') from public.chore_done x),
  'schedule_days', (select coalesce(jsonb_agg(to_jsonb(x) order by x.member_id, x.weekday), '[]') from public.schedule_days x),
  'lessons',       (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.lessons x),
  'plans',         (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.plans x),
  'shopping',      (select coalesce(jsonb_agg(to_jsonb(x) order by x.id), '[]') from public.shopping x)
) as backup;
