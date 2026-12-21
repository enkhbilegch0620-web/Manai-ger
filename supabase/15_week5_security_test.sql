-- =====================================================================
--  «Манай гэр» — 15_week5_security_test.sql
--  5-р долоо хоног · Гишүүн 2: өөр гэр бүлийн өгөгдөл рүү хандахыг оролдох тест.
--
--  14-ийн дараа ажиллуулна. Өөрөө 2 гэр бүл үүсгэж шалгаад бүгдийг ROLLBACK хийнэ:
--  seed өгөгдөл шаардахгүй, жинхэнэ өгөгдөлд нөлөөлөхгүй.
--  Амжилттай бол эцэст нь «БҮХ ШАЛГАЛТ АМЖИЛТТАЙ» мөр, алдаа бол "FAIL: ..." гарна.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- Бэлтгэл: А = халдагчийн гэр, Б = хохирогчийн гэр
-- ---------------------------------------------------------------------
create temp table t (k text primary key, id uuid, n bigint) on commit drop;
grant select on t to authenticated;

with f as (
  insert into public.families (name) values ('__тест А__'), ('__тест Б__') returning id, name)
insert into t select case when name like '%А%' then 'famA' else 'famB' end, null, id from f;

insert into t (k, id)
select k, gen_random_uuid()
  from unnest(array['admin', 'aParent', 'aChild', 'aNew', 'bParent', 'bChild', 'bNew']) k;

insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated',
       'zz_test_' || lower(k) || '@manai-ger.local',
       jsonb_build_object(
         'username',  'zz_test_' || lower(k),
         'role',      case when k = 'admin' then 'admin' when k like '%Parent' then 'parent' else 'child' end,
         'family_id', case when k <> 'admin' then
                        (select f.n from t f where f.k = 'fam' || upper(left(t.k, 1))) end,
         'pin_set',   k not like '%New'),
       jsonb_build_object('name', k)
  from t where id is not null;

with c as (
  insert into public.chores (title, member_id, mode, created_by, family_id)
  select 'ажил ' || x, (select id from t where k = x || 'Child'), 'weekly',
         (select id from t where k = x || 'Parent'), (select n from t where k = 'fam' || upper(x))
    from unnest(array['a', 'b']) x
  returning id, title)
insert into t select 'chore' || upper(right(title, 1)), null, id from c;

insert into public.chore_days (chore_id, weekday) select n, 1 from t where k like 'chore_';
insert into public.chore_done (chore_id, done_date, done_by)
select (select n from t where k = 'chore' || upper(x)), date '2020-01-06', (select id from t where k = x || 'Child')
  from unnest(array['a', 'b']) x;
insert into public.schedule_days (member_id, weekday, place)
select id, 1, 'school' from t where k in ('aChild', 'bChild');
insert into public.lessons (member_id, weekday, start_time, end_time, name)
select id, 1, '08:00', '09:00', 'хичээл' from t where k in ('aChild', 'bChild');
insert into public.plans (member_id, plan_date, from_time, text)
select id, date '2020-01-06', '15:00', 'төлөвлөгөө' from t where k in ('aChild', 'bChild');

with s as (
  insert into public.shopping (text, ordered_by, family_id)
  select 'бараа ' || x, (select id from t where k = x || 'Parent'), (select n from t where k = 'fam' || upper(x))
    from unnest(array['a', 'b']) x
  returning id, text)
insert into t select 'shop' || upper(right(text, 1)), null, id from s;

insert into storage.objects (bucket_id, name)
select v.b, (select n from t where k = 'famB') || '/' || v.f || '/zz.jpg'
  from (values ('avatars',      (select id::text from t where k = 'bChild')),
               ('chore-photos', (select n::text  from t where k = 'choreB'))) v (b, f);

-- Ажиллуулаад харагдсан / өөрчлөгдсөн мөрийн тоог буцаана. Эрхгүй, олдсонгүй бол -1.
create function pg_temp.try(p_sql text) returns int language plpgsql as $$
declare n int;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
exception when sqlstate '42501' or sqlstate 'P0002' or sqlstate '22023' then
  return -1;
end $$;

create function pg_temp.no(p_what text, p_sql text) returns void language plpgsql as $$
begin
  if pg_temp.try(p_sql) > 0 then
    raise exception 'FAIL: % (болох ёсгүй үйлдэл боллоо)', p_what;
  end if;
end $$;

create function pg_temp.yes(p_what text, p_sql text) returns void language plpgsql as $$
begin
  if pg_temp.try(p_sql) <= 0 then
    raise exception 'FAIL: % (болох ёстой үйлдэл болсонгүй)', p_what;
  end if;
end $$;

create function pg_temp.login(p_who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', (select id from pg_temp.t where k = p_who), 'role', 'authenticated')::text, true);
end $$;

-- ---------------------------------------------------------------------
-- 1. А гэрийн хүн Б гэрийн өгөгдөл рүү хандахыг оролдоно
-- ---------------------------------------------------------------------
create function pg_temp.attack(w text) returns void language plpgsql as $$
declare
  fb bigint; cb bigint; sb bigint; mb uuid; nb uuid; me uuid;
begin
  select n  into fb from pg_temp.t where k = 'famB';
  select n  into cb from pg_temp.t where k = 'choreB';
  select n  into sb from pg_temp.t where k = 'shopB';
  select id into mb from pg_temp.t where k = 'bChild';
  select id into nb from pg_temp.t where k = 'bNew';
  select id into me from pg_temp.t where k = w;
  perform pg_temp.login(w);

  -- Унших
  perform pg_temp.no(w || ': families унших',      format('select 1 from public.families where id = %s', fb));
  perform pg_temp.no(w || ': profiles унших',      format('select 1 from public.profiles where family_id = %s', fb));
  perform pg_temp.no(w || ': chores унших',        format('select 1 from public.chores where family_id = %s', fb));
  perform pg_temp.no(w || ': chore_days унших',    format('select 1 from public.chore_days where chore_id = %s', cb));
  perform pg_temp.no(w || ': chore_done унших',    format('select 1 from public.chore_done where chore_id = %s', cb));
  perform pg_temp.no(w || ': schedule_days унших', format('select 1 from public.schedule_days where member_id = %L', mb));
  perform pg_temp.no(w || ': lessons унших',       format('select 1 from public.lessons where member_id = %L', mb));
  perform pg_temp.no(w || ': plans унших',         format('select 1 from public.plans where member_id = %L', mb));
  perform pg_temp.no(w || ': shopping унших',      format('select 1 from public.shopping where family_id = %s', fb));
  perform pg_temp.no(w || ': зураг унших',         format('select 1 from storage.objects where name like %L', fb || '/%'));
  perform pg_temp.no(w || ': member_week()',       format('select 1 from public.member_week(%L)', mb));
  perform pg_temp.no(w || ': search_members()',    format('select 1 from public.search_members(p_family_id => %s)', fb));
  perform pg_temp.no(w || ': search_chores()',     format('select 1 from public.search_chores(p_member_id => %L)', mb));

  -- Нэмэх
  perform pg_temp.no(w || ': chores нэмэх',        format('insert into public.chores (title, mode, family_id) values (''x'', ''daily'', %s)', fb));
  perform pg_temp.no(w || ': chore_days нэмэх',    format('insert into public.chore_days values (%s, 5)', cb));
  perform pg_temp.no(w || ': chore_done нэмэх',    format('insert into public.chore_done (chore_id, done_date) values (%s, ''2020-01-13'')', cb));
  perform pg_temp.no(w || ': toggle_chore_done()', format('select public.toggle_chore_done(%s, ''2020-01-13'')', cb));
  perform pg_temp.no(w || ': хуваарь нэмэх',       format('insert into public.schedule_days (member_id, weekday, place) values (%L, 3, ''rest'')', nb));
  perform pg_temp.no(w || ': хичээл нэмэх',        format('insert into public.lessons (member_id, weekday, start_time, end_time, name) values (%L, 1, ''10:00'', ''11:00'', ''x'')', mb));
  perform pg_temp.no(w || ': төлөвлөгөө нэмэх',    format('insert into public.plans (member_id, plan_date, from_time, text) values (%L, ''2020-01-07'', ''10:00'', ''x'')', nb));
  perform pg_temp.no(w || ': захиалга нэмэх',      format('insert into public.shopping (text, family_id) values (''x'', %s)', fb));
  perform pg_temp.no(w || ': зураг нэмэх',         format('insert into storage.objects (bucket_id, name) values (''chore-photos'', ''%s/%s/h.jpg'')', fb, cb));

  -- Засах, устгах
  perform pg_temp.no(w || ': нэр засах',           format('update public.profiles set name = ''x'' where id = %L', mb));
  perform pg_temp.no(w || ': ажил засах',          format('update public.chores set title = ''x'' where id = %s', cb));
  perform pg_temp.no(w || ': update_chore()',      format('select public.update_chore(%s, ''x'', null, ''daily'')', cb));
  perform pg_temp.no(w || ': хуваарь засах',       format('update public.schedule_days set note = ''x'' where member_id = %L', mb));
  perform pg_temp.no(w || ': хичээл засах',        format('update public.lessons set name = ''x'' where member_id = %L', mb));
  perform pg_temp.no(w || ': төлөвлөгөө засах',    format('update public.plans set text = ''x'' where member_id = %L', mb));
  perform pg_temp.no(w || ': захиалга тэмдэглэх',  format('update public.shopping set got = true where id = %s', sb));
  perform pg_temp.no(w || ': ажил устгах',         format('delete from public.chores where id = %s', cb));
  perform pg_temp.no(w || ': тэмдэглэл устгах',    format('delete from public.chore_done where chore_id = %s', cb));
  perform pg_temp.no(w || ': хуваарь устгах',      format('delete from public.schedule_days where member_id = %L', mb));
  perform pg_temp.no(w || ': хичээл устгах',       format('delete from public.lessons where member_id = %L', mb));
  perform pg_temp.no(w || ': төлөвлөгөө устгах',   format('delete from public.plans where member_id = %L', mb));
  perform pg_temp.no(w || ': захиалга устгах',     format('delete from public.shopping where id = %s', sb));
  perform pg_temp.no(w || ': set_chore_photo()',   format('select public.set_chore_photo(%s, ''2020-01-06'', null)', cb));

  -- Эрхээ өсгөх, админы үйлдэл
  perform pg_temp.no(w || ': админ болох',         format('update public.profiles set role = ''admin'' where id = %L', me));
  perform pg_temp.no(w || ': гэр бүлээ солих',     format('update public.profiles set family_id = %s where id = %L', fb, me));
  perform pg_temp.no(w || ': гэр бүл нэмэх',       'insert into public.families (name) values (''__x__'')');
  perform pg_temp.no(w || ': гэр бүл устгах',      format('delete from public.families where id = %s', fb));
  perform pg_temp.no(w || ': admin_overview()',    'select * from public.admin_overview()');
  perform pg_temp.no(w || ': admin_family_stats()',   'select * from public.admin_family_stats()');
  perform pg_temp.no(w || ': admin_daily_activity()', 'select * from public.admin_daily_activity()');
  perform pg_temp.no(w || ': admin_set_role()',    format('select public.admin_set_role(%L, ''parent'')', me));
  perform pg_temp.no(w || ': admin_reset_pin()',   format('select public.admin_reset_pin(%L)', mb));
  perform pg_temp.no(w || ': admin_delete_member()',  format('select public.admin_delete_member(%L)', mb));
  perform pg_temp.no(w || ': admin_create_member()',  format('select public.admin_create_member(%s, ''zz_test_h'', ''x'', ''child'')', fb));
end $$;

set local role authenticated;

do $$
begin
  perform pg_temp.attack('aParent');
  perform pg_temp.attack('aChild');
  perform pg_temp.attack('aNew');
  raise notice 'OK: өөр гэр бүлийн өгөгдөлд хандаж чадахгүй';
end $$;

-- ---------------------------------------------------------------------
-- 2. Нэг гэр бүл дотор: 14-өөр хаасан цоорхойнууд, админы хязгаар
-- ---------------------------------------------------------------------
do $$
declare fa bigint; ca bigint; sa bigint; par uuid; me uuid; b uuid; adm uuid;
begin
  select n  into fa  from pg_temp.t where k = 'famA';
  select n  into ca  from pg_temp.t where k = 'choreA';
  select n  into sa  from pg_temp.t where k = 'shopA';
  select id into par from pg_temp.t where k = 'aParent';
  select id into me  from pg_temp.t where k = 'aChild';
  select id into b   from pg_temp.t where k = 'bChild';
  select id into adm from pg_temp.t where k = 'admin';

  perform pg_temp.login('aChild');
  perform pg_temp.no('хүүхэд бусдын захиалгыг өөрийн болгох', format('update public.shopping set ordered_by = %L where id = %s', me, sa));
  perform pg_temp.no('хүүхэд бусдын захиалгыг устгах',        format('delete from public.shopping where id = %s', sa));
  perform pg_temp.no('got_by хуурамчаар бичих',               format('update public.shopping set got = true, got_by = %L where id = %s', b, sa));
  perform pg_temp.no('өөр хүний нэрээр «хийсэн» тэмдэглэх',   format('insert into public.chore_done (chore_id, done_date, done_by) values (%s, ''2020-01-20'', %L)', ca, par));
  perform pg_temp.no('photo_path шууд бичих',                 format('insert into public.chore_done (chore_id, done_date, photo_path) values (%s, ''2020-01-20'', ''x'')', ca));
  perform pg_temp.no('хүүхэд ажил өгөх',                      format('insert into public.chores (title, mode, family_id) values (''x'', ''daily'', %s)', fa));

  perform pg_temp.login('aParent');
  perform pg_temp.no('created_at өөрчлөх', format('update public.chores set created_at = ''2000-01-01'' where id = %s', ca));
  perform pg_temp.no('created_by өөрчлөх', format('update public.chores set created_by = %L where id = %s', me, ca));

  perform pg_temp.login('admin');
  perform pg_temp.no('админ гэрийн ажил харах',   'select 1 from public.chores');
  perform pg_temp.no('админ захиалга харах',      'select 1 from public.shopping');
  perform pg_temp.no('админ ажлын зураг харах',   'select 1 from storage.objects where bucket_id = ''chore-photos''');
  perform pg_temp.no('админ өөртөө хуваарь нэмэх', format('insert into public.schedule_days (member_id, weekday, place) values (%L, 1, ''rest'')', adm));
  raise notice 'OK: гэр бүл доторх болон админы хязгаар';
end $$;

-- ---------------------------------------------------------------------
-- 3. Апп-ын хэрэглэдэг үйлдлүүд хэвээр ажиллана
-- ---------------------------------------------------------------------
do $$
declare fa bigint; ca bigint; sa bigint; me uuid; nw uuid;
begin
  select n  into fa from pg_temp.t where k = 'famA';
  select n  into ca from pg_temp.t where k = 'choreA';
  select n  into sa from pg_temp.t where k = 'shopA';
  select id into me from pg_temp.t where k = 'aChild';
  select id into nw from pg_temp.t where k = 'aNew';

  perform pg_temp.login('aChild');
  perform pg_temp.yes('тэмдэглэл харах',         format('select 1 from public.chore_done where chore_id = %s', ca));
  perform pg_temp.yes('хичээл харах',            format('select 1 from public.lessons where member_id = %L', me));
  perform pg_temp.yes('«хийсэн» тэмдэглэх',      format('select public.toggle_chore_done(%s, ''2020-01-13'')', ca));
  perform pg_temp.yes('тэмдэглэгдсэн',           format('select 1 from public.chore_done where chore_id = %s and done_date = ''2020-01-13'' and done_by = %L', ca, me));
  perform pg_temp.yes('тэмдэглэгээг болиулах',   format('select public.toggle_chore_done(%s, ''2020-01-13'')', ca));
  perform pg_temp.yes('захиалга нэмэх',          'insert into public.shopping (text, qty) values (''x'', null) returning id');
  perform pg_temp.yes('захиалга авсан',          format('update public.shopping set got = true where id = %s', sa));
  perform pg_temp.yes('got_by автоматаар',       format('select 1 from public.shopping where id = %s and got_by = %L and got_at is not null', sa, me));
  perform pg_temp.yes('захиалга буцаах',         format('update public.shopping set got = false where id = %s', sa));
  perform pg_temp.yes('хуваарь хадгалах',        format('insert into public.schedule_days (member_id, weekday, place) values (%L, 1, ''school'') on conflict (member_id, weekday) do update set place = excluded.place', me));
  perform pg_temp.yes('анх нэвтрээгүйн хуваарь', format('insert into public.schedule_days (member_id, weekday, place) values (%L, 2, ''school'')', nw));
  perform pg_temp.yes('төлөвлөгөө нэмэх',        format('insert into public.plans (member_id, plan_date, from_time, text) values (%L, ''2020-01-07'', ''10:00'', ''x'') returning id', me));
  perform pg_temp.yes('нэрээ засах',             format('update public.profiles set name = ''x'' where id = %L', me));

  perform pg_temp.login('aParent');
  perform pg_temp.yes('ажил өгөх',               format('select public.add_chore(''x'', array[%L, %L]::uuid[], ''weekly'', null, array[1, 3]::smallint[])', me, nw));
  perform pg_temp.yes('ажил засах',              format('select public.update_chore(%s, ''y'', %L, ''weekly'', null, array[2]::smallint[])', ca, me));
  perform pg_temp.yes('засвар хадгалагдсан',     'select 1 from public.search_chores(''y'') where weekdays = array[2]::smallint[]');
  perform pg_temp.yes('ажил устгах',             format('delete from public.chores where id = %s', ca));
  perform pg_temp.yes('захиалга устгах',         format('delete from public.shopping where id = %s', sa));

  perform pg_temp.login('admin');
  perform pg_temp.yes('нийт тойм',               'select * from public.admin_overview()');
  perform pg_temp.yes('гэр бүлийн статистик',    'select * from public.admin_family_stats()');
  if (select count(*) from public.admin_daily_activity(14)) <> 14 then
    raise exception 'FAIL: admin_daily_activity(14) 14 мөр буцаах ёстой';
  end if;
  perform pg_temp.yes('гэр бүл устгах',          format('delete from public.families where id = %s', fa));
  raise notice 'OK: апп-ын үйлдлүүд хэвээр ажиллана';
end $$;

reset role;

-- ---------------------------------------------------------------------
-- 4. Нэвтрээгүй хүн (anon) юунд ч хандахгүй, RLS бүх хүснэгтэд асаалттай
-- ---------------------------------------------------------------------
do $$
declare r record;
begin
  for r in select c.oid, c.relname, c.relrowsecurity from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' loop
    if not r.relrowsecurity then
      raise exception 'FAIL: % хүснэгтэд RLS унтраалттай', r.relname;
    end if;
    if has_table_privilege('anon', r.oid, 'select, insert, update, delete, truncate')
       or has_any_column_privilege('anon', r.oid, 'select, insert, update') then
      raise exception 'FAIL: нэвтрээгүй хүн % хүснэгтэд эрхтэй', r.relname;
    end if;
    if has_table_privilege('authenticated', r.oid, 'truncate') then
      raise exception 'FAIL: хэрэглэгч % хүснэгтийг хоослож чадна', r.relname;
    end if;
  end loop;

  for r in select p.oid, p.proname from pg_proc p
            where p.pronamespace = 'public'::regnamespace
              and p.prorettype not in ('trigger'::regtype, 'event_trigger'::regtype)
              and p.proname <> 'login_state' loop
    if has_function_privilege('anon', r.oid, 'execute') then
      raise exception 'FAIL: нэвтрээгүй хүн %() дуудаж чадна', r.proname;
    end if;
  end loop;
  raise notice 'OK: нэвтрээгүй хүн юунд ч хандахгүй';
end $$;

rollback;

select 'БҮХ ШАЛГАЛТ АМЖИЛТТАЙ' as "Үр дүн";
