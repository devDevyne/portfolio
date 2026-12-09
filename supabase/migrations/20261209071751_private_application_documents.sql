create table public.document_applications (
  id uuid primary key default gen_random_uuid(),
  company text not null check (char_length(btrim(company)) between 1 and 120),
  job_title text not null check (char_length(btrim(job_title)) between 1 and 120),
  posting_url text check (length(posting_url) <= 2000 and posting_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references public.document_applications(id) on delete restrict,
  kind text not null check (kind in ('resume','cover-letter','portfolio')),
  title text not null check (char_length(btrim(title)) between 1 and 150),
  body_markdown text not null default '' check (length(body_markdown) <= 250000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_files (
  id uuid primary key,
  application_id uuid references public.document_applications(id) on delete restrict,
  kind text not null check (kind in ('resume','cover-letter','portfolio')),
  document_id uuid references public.application_documents(id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 150),
  original_name text not null check (char_length(original_name) between 1 and 255),
  extension text not null check (extension in ('pdf','docx')),
  byte_size integer not null check (byte_size between 1 and 4194304),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  object_path text generated always as (
    (case when application_id is null then 'base' else 'applications/' || application_id::text end)
    || '/' || kind || '/' || id::text || '.' || extension
  ) stored unique,
  state text not null default 'pending' check (state in ('pending','ready','deleting')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index application_documents_application_idx on public.application_documents(application_id);
create index document_files_application_idx on public.document_files(application_id);
create index document_files_document_idx on public.document_files(document_id);

create function public.set_application_record_updated_at() returns trigger
language plpgsql security invoker set search_path = ''
as $$ begin new.updated_at = clock_timestamp(); return new; end; $$;
revoke all on function public.set_application_record_updated_at() from public, anon, authenticated;

create trigger document_applications_updated_at before update on public.document_applications
for each row execute function public.set_application_record_updated_at();
create trigger application_documents_updated_at before update on public.application_documents
for each row execute function public.set_application_record_updated_at();
create trigger document_files_updated_at before update on public.document_files
for each row execute function public.set_application_record_updated_at();

create function public.check_document_file_link() returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  if new.document_id is not null and not exists (
    select 1 from public.application_documents d
    where d.id = new.document_id and d.kind = new.kind
      and d.application_id is not distinct from new.application_id
  ) then
    raise exception 'The linked document must have the same application and kind' using errcode = '23503';
  end if;
  return new;
end;
$$;
revoke all on function public.check_document_file_link() from public, anon, authenticated;
create trigger document_file_link before insert or update of document_id on public.document_files
for each row execute function public.check_document_file_link();

alter table public.document_applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.document_files enable row level security;

revoke all on public.document_applications, public.application_documents, public.document_files from public, anon, authenticated;
grant select, delete on public.document_applications, public.application_documents, public.document_files to authenticated;
grant insert (company, job_title, posting_url), update (company, job_title, posting_url)
  on public.document_applications to authenticated;
grant insert (application_id, kind, title, body_markdown), update (title, body_markdown)
  on public.application_documents to authenticated;
grant insert (id, application_id, kind, document_id, title, original_name, extension, byte_size, sha256),
  update (title, document_id, state) on public.document_files to authenticated;

create policy document_applications_admin_access on public.document_applications for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy application_documents_admin_access on public.application_documents for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));
create policy document_files_admin_access on public.document_files for all to authenticated
using (exists (select 1 from public.admin_users where user_id = (select auth.uid())))
with check (exists (select 1 from public.admin_users where user_id = (select auth.uid())));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('application-documents', 'application-documents', false, 4194304,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']);

create policy application_files_upload on storage.objects for insert to authenticated
with check (
  bucket_id = 'application-documents'
  and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
  and exists (
    select 1 from public.document_files
    where object_path = name and state = 'pending'
    for share
  )
);
create policy application_files_read on storage.objects for select to authenticated
using (
  bucket_id = 'application-documents'
  and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
);
create policy application_files_delete on storage.objects for delete to authenticated
using (
  bucket_id = 'application-documents'
  and exists (select 1 from public.admin_users where user_id = (select auth.uid()))
);
