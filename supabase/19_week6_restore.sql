-- =====================================================================
--  «Манай гэр» — 19_week6_restore.sql
--  6-р долоо хоног · Гишүүн 2: 18_week6_backup.sql-ийн нөөцөөс сэргээх.
--
--  ЗӨВХӨН ХООСОН санд ажиллана (шинэ Supabase төсөл дээр 01, 02, 03, 06, 08, 10, 12, 14-ийн
--  дараа, 04_seed-гүйгээр). Гэр бүл эсвэл бүртгэл байвал зогсоно, юу ч дарж бичихгүй.
--
--  1) Доорх ЭНД_JSON-ийн оронд нөөц файлын агуулгыг бүтнээр нь тавина.  2) Run.
--  3) Админ ЭХЭЛЖ нэвтэрч PIN-ээ үүсгэнэ, дараа нь гишүүд (бүгд PIN-гүй сэргэнэ).
-- =====================================================================

do $restore$
declare
  v_text text := $backup$ЭНД_JSON$backup$;
  b      jsonb;
  t      text;
begin
  begin
    b := v_text::jsonb;
  exception when others then
    raise exception 'ЭНД_JSON-ийн оронд нөөц файлын агуулгыг бүтнээр нь тавина уу';
  end;
  if b ->> 'app' is distinct from 'manai-ger' or b ->> 'version' is distinct from '1' then
    raise exception 'Энэ нь «Манай гэр»-ийн нөөц файл биш байна';
  end if;
  if exists (select 1 from public.families) or exists (select 1 from public.profiles) then
    raise exception 'Сан хоосон биш байна. Сэргээхийг зөвхөн хоосон санд ажиллуулна';
  end if;

  insert into public.families (id, name, created_at) overriding system value
  select id, name, created_at from jsonb_populate_recordset(null::public.families, b -> 'families');

  -- Бүртгэлүүд: profiles-ийн мөрийг handle_new_user() trigger үүсгэнэ
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token)
  select '00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated',
         p.username || '@manai-ger.local',
         extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
         jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'username', p.username,
                            'role', p.role, 'family_id', p.family_id, 'pin_set', false),
         jsonb_build_object('name', p.name), p.created_at, now(), '', '', '', ''
    from jsonb_populate_recordset(null::public.profiles, b -> 'profiles') p;

  insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
  select gen_random_uuid(), p.id, p.id::text, 'email',
         jsonb_build_object('sub', p.id::text, 'email', p.username || '@manai-ger.local', 'email_verified', true),
         now(), now(), now()
    from jsonb_populate_recordset(null::public.profiles, b -> 'profiles') p;

  -- Зургийн файл сэргэхгүй тул avatar_path, photo_path хоосон үлдэнэ
  update public.profiles d set hue = p.hue, created_at = p.created_at
    from jsonb_populate_recordset(null::public.profiles, b -> 'profiles') p where d.id = p.id;

  insert into public.chores (id, title, member_id, mode, once_date, created_by, family_id, created_at)
  overriding system value
  select id, title, member_id, mode, once_date, created_by, family_id, created_at
    from jsonb_populate_recordset(null::public.chores, b -> 'chores');
  insert into public.chore_days (chore_id, weekday)
  select chore_id, weekday from jsonb_populate_recordset(null::public.chore_days, b -> 'chore_days');
  insert into public.chore_done (chore_id, done_date, done_by)
  select chore_id, done_date, done_by from jsonb_populate_recordset(null::public.chore_done, b -> 'chore_done');
  insert into public.schedule_days (member_id, weekday, place, start_time, end_time, note)
  select member_id, weekday, place, start_time, end_time, note
    from jsonb_populate_recordset(null::public.schedule_days, b -> 'schedule_days');
  insert into public.lessons (id, member_id, weekday, start_time, end_time, name, room, teacher)
  overriding system value
  select id, member_id, weekday, start_time, end_time, name, room, teacher
    from jsonb_populate_recordset(null::public.lessons, b -> 'lessons');
  insert into public.plans (id, member_id, plan_date, from_time, to_time, text, created_at)
  overriding system value
  select id, member_id, plan_date, from_time, to_time, text, created_at
    from jsonb_populate_recordset(null::public.plans, b -> 'plans');
  insert into public.shopping (id, text, qty, ordered_by, got, got_by, got_at, family_id, created_at)
  overriding system value
  select id, text, qty, ordered_by, got, got_by, got_at, family_id, created_at
    from jsonb_populate_recordset(null::public.shopping, b -> 'shopping');

  -- Дараагийн id-г тааруулна
  foreach t in array array['families', 'chores', 'lessons', 'plans', 'shopping'] loop
    execute format('select setval(pg_get_serial_sequence(%L, ''id''), coalesce(max(id), 0) + 1, false) from public.%I',
                   'public.' || t, t);
  end loop;
end $restore$;

select (select count(*) from public.families) as "Гэр бүл", (select count(*) from public.profiles) as "Бүртгэл",
       (select count(*) from public.chores) as "Ажил", (select count(*) from public.shopping) as "Захиалга";
