create table public.users (
  id           uuid primary key,
  name         text not null,
  email        text not null unique,
  avatar_color text,
  created_at   timestamptz not null default now()
);

create table public.documents (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  content    jsonb not null,
  plain_text text not null default '',
  owner_id   uuid not null references public.users(id),
  revision   integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.document_shares (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  permission  text not null check (permission in ('viewer', 'editor')),
  created_at  timestamptz not null default now(),
  unique (document_id, user_id)
);

create table public.document_stars (
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id     uuid not null references public.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (document_id, user_id)
);

create index documents_owner_updated_idx on public.documents (owner_id, updated_at desc);
create index document_shares_user_idx on public.document_shares (user_id);
create index document_stars_user_idx on public.document_stars (user_id);

-- Edit times always come from the database clock.
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- Browsers never query these tables. RLS with no policies denies the public
-- API roles; the server uses the service role and enforces access in code.
alter table public.users enable row level security;
alter table public.documents enable row level security;
alter table public.document_shares enable row level security;
alter table public.document_stars enable row level security;

revoke all on public.users, public.documents, public.document_shares, public.document_stars
  from anon, authenticated;
grant select, insert, update, delete
  on public.users, public.documents, public.document_shares, public.document_stars
  to service_role;
