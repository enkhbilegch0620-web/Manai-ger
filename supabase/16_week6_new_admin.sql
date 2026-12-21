-- =====================================================================
--  «Манай гэр» — 16_week6_new_admin.sql
--  6-р долоо хоног · Гишүүн 2: ЖИНХЭНЭ админы бүртгэл үүсгэх.
--
--  Туршилтын «admin» (PIN 1234) нь нээлттэй README-д бичигдсэн тул солих ёстой.
--  1) Доорх хоёр утгыг өөрчилнө.  2) Run.
--  3) ШУУД сайт руу орж шинэ нэрээрээ нэвтэрч PIN-ээ үүсгэнэ
--     (PIN үүсгэх хүртэл энэ нэрийг мэдсэн хэн ч PIN тавьж чадна).
-- =====================================================================

do $$
declare
  v_username text := 'ЭНД_НЭВТРЭХ_НЭР';   -- ← жишээ нь: bold_admin  (жижиг латин үсэг, тоо, _ .)
  v_name     text := 'Админ';             -- ← харагдах нэр
  v_id       uuid := gen_random_uuid();
begin
  v_username := trim(v_username);
  if v_username !~ '^[a-z0-9_.]{3,30}$' then
    raise exception 'v_username-ийг өөрчилнө үү: 3–30 тэмдэгт, жижиг латин үсэг, тоо, _ эсвэл .';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_username || '@manai-ger.local') then
    raise exception '«%» нэр бүртгэлтэй байна', v_username;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated',
    v_username || '@manai-ger.local',
    extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'),
                       'username', v_username, 'role', 'admin', 'pin_set', false),
    jsonb_build_object('name', v_name), now(), now(), '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, provider, identity_data,
                               last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text, 'email',
          jsonb_build_object('sub', v_id::text, 'email', v_username || '@manai-ger.local', 'email_verified', true),
          now(), now(), now());
end $$;

select username as "Админы нэр", case when pin_set then 'PIN-тэй' else 'PIN үүсгээгүй: одоо нэвтэрнэ үү' end as "Төлөв"
  from public.profiles where role = 'admin' order by created_at;
