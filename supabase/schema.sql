-- DEXORA STUDIO — Supabase PostgreSQL, Auth RBAC & Storage Schema
-- Run this script in your Supabase SQL Editor before connecting SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists pgcrypto;

-- 1. Authorized Admin Accounts Registry (linked to Supabase Auth users)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('admin', 'owner')),
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_users_email on public.admin_users (lower(email));

-- 2. Project Inquiries Table
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  whatsapp text not null default '',
  company_name text not null default '',
  project_type text not null,
  budget text not null,
  deadline text not null default '',
  project_description text not null,
  reference_website text not null default '',
  attachment_path text,
  attachment_name text,
  attachment_mime text,
  attachment_size integer,
  email_status text not null default 'Pending' check (email_status in ('Pending', 'Sent', 'Failed', 'Skipped')),
  email_error text not null default '',
  status text not null default 'New' check (status in ('New', 'Contacted', 'In Progress', 'Completed')),
  submission_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe idempotent column additions if upgrading an earlier schema
alter table public.inquiries alter column whatsapp set default '';
alter table public.inquiries add column if not exists email_status text not null default 'Pending';
alter table public.inquiries add column if not exists email_error text not null default '';

create index if not exists idx_inquiries_created_at on public.inquiries (created_at desc);
create index if not exists idx_inquiries_project_type on public.inquiries (project_type);
create index if not exists idx_inquiries_status on public.inquiries (status);
create index if not exists idx_inquiries_submission_hash on public.inquiries (submission_hash, created_at desc);

-- 3. Row Level Security (RLS)
alter table public.admin_users enable row level security;
alter table public.inquiries enable row level security;

-- admin_users: Deny anon completely; authenticated users can only check their own admin record
drop policy if exists "Deny anon access to admin_users" on public.admin_users;
create policy "Deny anon access to admin_users"
  on public.admin_users
  for all
  to anon
  using (false)
  with check (false);

drop policy if exists "Authenticated users can read own admin_users row" on public.admin_users;
create policy "Authenticated users can read own admin_users row"
  on public.admin_users
  for select
  to authenticated
  using (auth.uid() = user_id);

-- inquiries: Deny anon/public reads & writes; only authorized admin users (or server service_role) can access
drop policy if exists "Deny public access to inquiries" on public.inquiries;
drop policy if exists "Deny anon access to inquiries" on public.inquiries;
create policy "Deny anon access to inquiries"
  on public.inquiries
  for all
  to anon
  using (false)
  with check (false);

drop policy if exists "Authorized admins can manage inquiries" on public.inquiries;
create policy "Authorized admins can manage inquiries"
  on public.inquiries
  for all
  to authenticated
  using (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'owner')
    or exists (
      select 1
      from public.admin_users a
      where a.user_id = auth.uid()
         or lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  )
  with check (
    coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'owner')
    or exists (
      select 1
      from public.admin_users a
      where a.user_id = auth.uid()
         or lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
  );

-- 4. Explicit Schema & Table Privileges
grant usage on schema public to service_role, authenticated;
grant all privileges on table public.admin_users to service_role;
grant select on table public.admin_users to authenticated;
grant all privileges on table public.inquiries to service_role;
grant select, update on table public.inquiries to authenticated;

-- 5. Private Storage Bucket & Admin Storage RLS Policy for Inquiry Attachments
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'dexora-inquiries',
  'dexora-inquiries',
  false,
  5242880,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Authorized admins can read dexora attachments" on storage.objects;
create policy "Authorized admins can read dexora attachments"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'dexora-inquiries'
    and (
      coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') in ('admin', 'owner')
      or exists (
        select 1
        from public.admin_users a
        where a.user_id = auth.uid()
           or lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
    )
  );

-- 6. Example: Authorize an existing Supabase Auth user as a DEXORA STUDIO admin
-- (After creating your user in Supabase Dashboard -> Authentication -> Users, run:)
-- insert into public.admin_users (user_id, email, role)
-- select id, email, 'owner'
-- from auth.users
-- where lower(email) = lower('studiodexora@gmail.com')
-- on conflict (user_id) do update set email = excluded.email;
