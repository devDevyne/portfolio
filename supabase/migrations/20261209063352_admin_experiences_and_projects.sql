grant insert (company_name, start_month, end_month, department, position, job_function,
  summary_title, summary, use_yn, disp_yn, sort_order),
  update (company_name, start_month, end_month, department, position, job_function,
  summary_title, summary, use_yn, disp_yn, sort_order), delete
on public.experiences to authenticated;
grant usage on sequence public.experiences_id_seq to authenticated;

create policy experiences_admin_access on public.experiences for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

grant insert (experience_id, category, slug, title, summary, start_month, end_month,
  role, technologies, highlights, body_markdown, use_yn, disp_yn, sort_order),
  update (experience_id, category, slug, title, summary, start_month, end_month,
  role, technologies, highlights, body_markdown, use_yn, disp_yn, sort_order), delete
on public.projects to authenticated;
grant usage on sequence public.projects_id_seq to authenticated;

create policy projects_admin_access on public.projects for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
