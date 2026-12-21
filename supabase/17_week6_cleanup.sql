-- =====================================================================
--  «Манай гэр» — 17_week6_cleanup.sql
--  6-р долоо хоног · Гишүүн 2: 04_seed.sql-ийн туршилтын өгөгдлийг цэвэрлэх.
--
--  ⚠ УСТГАНА, БУЦААХГҮЙ. Эхлээд 18_week6_backup.sql-ээр нөөцөлж, хадгална.
--
--  1) Энэ хэвээр нь Run дарна → юу ч устгахгүй, зөвхөн юу устахыг харуулна.
--  2) Зөв бол доорх v_confirm-ийг true болгож дахин Run дарна.
--
--  Зөвхөн seed-ийн 7 бүртгэл (id нь 00000000-0000-4000-a000-…) ба тэдний 2 гэр бүлийг устгана.
--  Туршилтын гэр бүлд жинхэнэ гишүүн нэмсэн бол зогсоно.
-- =====================================================================

do $$
declare
  v_confirm boolean := false;      -- ← шалгасны дараа true болгоно
  v_fams    bigint[];
  v_real    text;
begin
  if not v_confirm then return; end if;

  -- 1. Өөр, PIN-тэй админ байх ёстой (эс бөгөөс системд хэн ч нэвтэрч чадахгүй болно)
  if not exists (select 1 from public.profiles
                  where role = 'admin' and pin_set and id::text not like '00000000-0000-4000-a000-%') then
    raise exception 'Эхлээд 16_week6_new_admin.sql-ээр жинхэнэ админ үүсгэж, нэвтэрч PIN-ээ тавина уу';
  end if;

  -- 2. Туршилтын гэр бүлүүд
  select coalesce(array_agg(distinct family_id), '{}') into v_fams
    from public.profiles
   where id::text like '00000000-0000-4000-a000-%' and family_id is not null;

  -- 3. Тэдгээрт жинхэнэ хүн байвал зогсоно
  select string_agg(username, ', ') into v_real
    from public.profiles
   where family_id = any (v_fams) and id::text not like '00000000-0000-4000-a000-%';
  if v_real is not null then
    raise exception 'Туршилтын гэр бүлд seed-ээс бусад гишүүн байна: %. Эхлээд тэднийг яахаа шийднэ үү', v_real;
  end if;

  delete from public.families where id = any (v_fams);                        -- ажил, хуваарь, захиалга хамт устна
  delete from auth.users where id::text like '00000000-0000-4000-a000-%';     -- үлдсэн seed админ
end $$;

-- Одоогийн байдал: «устгана» гэсэн мөрүүд 2-р алхамд устна
with seed_fams as (
  select distinct family_id as id from public.profiles
   where id::text like '00000000-0000-4000-a000-%' and family_id is not null
)
select 'гэр бүл' as "Төрөл", f.name as "Нэр",
       case when s.id is not null then 'устгана' else 'үлдэнэ' end as "Төлөв",
       format('%s гишүүн, %s ажил, %s захиалга',
              (select count(*) from public.profiles p where p.family_id = f.id),
              (select count(*) from public.chores c where c.family_id = f.id),
              (select count(*) from public.shopping h where h.family_id = f.id)) as "Дэлгэрэнгүй"
  from public.families f left join seed_fams s on s.id = f.id
union all
select 'бүртгэл', p.username,
       case when p.id::text like '00000000-0000-4000-a000-%' then 'устгана' else 'үлдэнэ' end,
       p.role || case when p.pin_set then '' else ', PIN-гүй' end
  from public.profiles p
union all
-- Файлыг SQL-ээр устгаж болохгүй: Dashboard → Storage дээр эдгээр хавтсыг устгана
select 'зураг', o.bucket_id || '/' || o.name, 'Storage дээр гараар устгана', ''
  from storage.objects o
 where o.bucket_id in ('avatars', 'chore-photos')
   and (exists (select 1 from seed_fams s where s.id::text = (storage.foldername(o.name))[1])
        or not exists (select 1 from public.families f where f.id::text = (storage.foldername(o.name))[1]))
 order by 1, 3, 2;
