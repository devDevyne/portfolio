-- 이미 적용된 Supabase 마이그레이션 20261007051604 (admin_site_profile)의 사본.
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to authenticated;

create policy admin_users_self_read on public.admin_users
for select to authenticated using (user_id = (select auth.uid()));

grant insert (type, label, content, use_yn, disp_yn, sort_order),
  update (type, label, content, use_yn, disp_yn, sort_order), delete
on public.site_profile to authenticated;
grant usage on sequence public.site_profile_id_seq to authenticated;

create policy site_profile_admin_access on public.site_profile for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

comment on table public.admin_users is '관리자 명부. 일반 API로 등록하거나 수정할 수 없음.';
