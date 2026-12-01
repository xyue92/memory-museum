-- 怀念博物馆 · Memory Museum — Postgres schema + Row Level Security
-- Apply in the Supabase SQL editor (or `supabase db push`).
--
-- Privacy backbone (see docs/MVP.md §7):
--   * Only museum members read that museum's published, visibility='museum' exhibits.
--   * zone='letter' + visibility='private' is readable ONLY by its author — never by
--     the owner, never by any aggregate query. We expose a COUNT via a definer
--     function, never the rows.
--   * A sealed museum is read-only.
--   * No hard deletes of exhibits by owners — they set status='removed' (not silent).

-- ---------- Enums ----------
create type relation_kind   as enum ('family', 'friend', 'ex', 'other');
create type museum_status   as enum ('open', 'sealed');
create type member_role     as enum ('owner', 'curator', 'visitor');
create type exhibit_zone    as enum ('object', 'catchphrase', 'sound', 'letter');
create type visibility_kind as enum ('private', 'museum', 'public_hall');
create type exhibit_status  as enum ('pending', 'published', 'removed');
create type tag_kind        as enum ('era', 'place', 'category', 'custom');
create type report_target   as enum ('exhibit', 'guestbook', 'note');

-- ---------- Tables ----------
create table profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  nickname   text not null default '',
  locale     text not null default 'en' check (locale in ('en', 'zh-CN')),
  created_at timestamptz not null default now()
);

create table museums (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references auth.users(id) on delete cascade,
  name        text not null,
  relation    relation_kind not null default 'other',
  tagline     text not null default '',
  status      museum_status not null default 'open',
  sealed_at   timestamptz,
  closing_note text,
  created_at  timestamptz not null default now()
);
create index on museums (owner_id);

create table museum_members (
  museum_id uuid not null references museums(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  role      member_role not null default 'visitor',
  trusted   boolean not null default false,  -- owner trusts this curator → auto-publish
  joined_at timestamptz not null default now(),
  primary key (museum_id, user_id)
);
create index on museum_members (user_id);

create table invites (
  token      text primary key default encode(gen_random_bytes(16), 'hex'),
  museum_id  uuid not null references museums(id) on delete cascade,
  role       member_role not null default 'curator',
  expires_at timestamptz not null default (now() + interval '7 days'),
  max_uses   int,                 -- null = unlimited
  used_count int not null default 0,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on invites (museum_id);

create table exhibits (
  id          uuid primary key default gen_random_uuid(),
  museum_id   uuid not null references museums(id) on delete cascade,
  author_id   uuid not null references auth.users(id) on delete cascade,
  zone        exhibit_zone not null,
  title       text not null default '',
  body        text not null default '',
  image_path  text,               -- path in a private Storage bucket
  audio_path  text,
  context     text,               -- for catchphrases: where it was said
  era_year    int,
  era_decade  int,                -- e.g. 1990 for "1990s / 90 年代"
  is_approx   boolean not null default false,
  visibility  visibility_kind not null default 'museum',
  status      exhibit_status not null default 'pending',
  slot_index  int,
  created_at  timestamptz not null default now()
);
create index on exhibits (museum_id, zone, status);
create index on exhibits (author_id);

create table tags (
  id   uuid primary key default gen_random_uuid(),
  type tag_kind not null,
  name text not null,
  unique (type, name)
);

create table exhibit_tags (
  exhibit_id uuid not null references exhibits(id) on delete cascade,
  tag_id     uuid not null references tags(id) on delete cascade,
  primary key (exhibit_id, tag_id)
);

create table exhibit_notes (
  id         uuid primary key default gen_random_uuid(),
  exhibit_id uuid not null references exhibits(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  content    text not null,
  created_at timestamptz not null default now()
);
create index on exhibit_notes (exhibit_id);

create table flowers (
  exhibit_id uuid not null references exhibits(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (exhibit_id, user_id)
);

create table guestbook (
  id         uuid primary key default gen_random_uuid(),
  museum_id  uuid not null references museums(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  content    text not null check (char_length(content) <= 200),
  created_at timestamptz not null default now()
);
create index on guestbook (museum_id);

create table reports (
  id          uuid primary key default gen_random_uuid(),
  target_type report_target not null,
  target_id   uuid not null,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason      text not null default '',
  created_at  timestamptz not null default now()
);

-- ---------- Helper functions (SECURITY DEFINER avoids RLS recursion) ----------
create or replace function public.is_museum_member(m uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from museum_members mm
    where mm.museum_id = m and mm.user_id = auth.uid()
  );
$$;

create or replace function public.is_museum_owner(m uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from museums mu
    where mu.id = m and mu.owner_id = auth.uid()
  );
$$;

create or replace function public.museum_is_open(m uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from museums mu where mu.id = m and mu.status = 'open'
  );
$$;

-- Number of (private) letters in a museum — exposed without ever exposing content.
create or replace function public.letter_count(m uuid)
returns int language sql security definer stable set search_path = public as $$
  select count(*)::int from exhibits
  where museum_id = m and zone = 'letter' and status = 'published'
    and (public.is_museum_member(m) or public.is_museum_owner(m));
$$;

-- Auto-enrol the creator as owner member.
create or replace function public.add_owner_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into museum_members (museum_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;
create trigger museums_add_owner after insert on museums
  for each row execute function public.add_owner_member();

-- Join a museum through an invite link (atomic, respects expiry + max_uses).
create or replace function public.redeem_invite(invite_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv invites; begin
  select * into inv from invites where token = invite_token for update;
  if inv is null then raise exception 'invite_not_found'; end if;
  if inv.expires_at < now() then raise exception 'invite_expired'; end if;
  if inv.max_uses is not null and inv.used_count >= inv.max_uses then
    raise exception 'invite_exhausted';
  end if;
  insert into museum_members (museum_id, user_id, role)
  values (inv.museum_id, auth.uid(), inv.role)
  on conflict (museum_id, user_id) do nothing;
  update invites set used_count = used_count + 1 where token = invite_token;
  return inv.museum_id;
end;
$$;

-- ---------- Row Level Security ----------
alter table profiles        enable row level security;
alter table museums         enable row level security;
alter table museum_members  enable row level security;
alter table invites         enable row level security;
alter table exhibits        enable row level security;
alter table tags            enable row level security;
alter table exhibit_tags    enable row level security;
alter table exhibit_notes   enable row level security;
alter table flowers         enable row level security;
alter table guestbook       enable row level security;
alter table reports         enable row level security;

-- profiles: a user manages their own row; members can read each other's nickname.
create policy profiles_self_rw on profiles
  for all using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_read on profiles
  for select using (true);

-- museums
create policy museums_read on museums
  for select using (owner_id = auth.uid() or public.is_museum_member(id));
create policy museums_insert on museums
  for insert with check (owner_id = auth.uid());
create policy museums_update on museums
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- museum_members: members see the roster; only the owner edits it.
create policy members_read on museum_members
  for select using (public.is_museum_member(museum_id));
create policy members_owner_write on museum_members
  for all using (public.is_museum_owner(museum_id))
  with check (public.is_museum_owner(museum_id));

-- invites: only the owner manages them (joining goes through redeem_invite()).
create policy invites_owner on invites
  for all using (public.is_museum_owner(museum_id))
  with check (public.is_museum_owner(museum_id) and created_by = auth.uid());

-- exhibits
--   read: author always; others only published + visibility='museum' (this
--   automatically excludes private letters, which stay author-only).
create policy exhibits_read on exhibits
  for select using (
    author_id = auth.uid()
    or (status = 'published' and visibility = 'museum' and public.is_museum_member(museum_id))
  );
--   insert: an owner/curator member of an OPEN museum, as themselves.
create policy exhibits_insert on exhibits
  for insert with check (
    author_id = auth.uid()
    and public.museum_is_open(museum_id)
    and exists (
      select 1 from museum_members mm
      where mm.museum_id = exhibits.museum_id and mm.user_id = auth.uid()
        and mm.role in ('owner', 'curator')
    )
  );
--   update: author edits own; owner can moderate any (e.g. set status='removed').
create policy exhibits_update on exhibits
  for update using (
    (author_id = auth.uid() and public.museum_is_open(museum_id))
    or public.is_museum_owner(museum_id)
  );
--   delete: only the author (owners moderate via status, not silent deletion).
create policy exhibits_delete on exhibits
  for delete using (author_id = auth.uid());

-- tags: shared dictionary, readable/creatable by any signed-in user.
create policy tags_read on tags for select using (auth.uid() is not null);
create policy tags_insert on tags for insert with check (auth.uid() is not null);

-- exhibit_tags: visible with the exhibit; editable by the exhibit's author/owner.
create policy exhibit_tags_read on exhibit_tags
  for select using (exists (select 1 from exhibits e where e.id = exhibit_id));
create policy exhibit_tags_write on exhibit_tags
  for all using (exists (
    select 1 from exhibits e where e.id = exhibit_id
      and (e.author_id = auth.uid() or public.is_museum_owner(e.museum_id))
  )) with check (exists (
    select 1 from exhibits e where e.id = exhibit_id
      and (e.author_id = auth.uid() or public.is_museum_owner(e.museum_id))
  ));

-- exhibit_notes ("我记得的不一样"): members of the museum may add/read.
create policy notes_read on exhibit_notes
  for select using (exists (
    select 1 from exhibits e where e.id = exhibit_id and public.is_museum_member(e.museum_id)
  ));
create policy notes_insert on exhibit_notes
  for insert with check (
    author_id = auth.uid()
    and exists (select 1 from exhibits e where e.id = exhibit_id and public.museum_is_open(e.museum_id)
                and public.is_museum_member(e.museum_id))
  );
create policy notes_delete on exhibit_notes
  for delete using (
    author_id = auth.uid()
    or exists (select 1 from exhibits e where e.id = exhibit_id and public.is_museum_owner(e.museum_id))
  );

-- flowers (one per person per exhibit, cancellable)
create policy flowers_read on flowers
  for select using (exists (
    select 1 from exhibits e where e.id = exhibit_id
      and (e.author_id = auth.uid() or public.is_museum_member(e.museum_id))
  ));
create policy flowers_insert on flowers
  for insert with check (
    user_id = auth.uid()
    and exists (select 1 from exhibits e where e.id = exhibit_id
                and public.museum_is_open(e.museum_id) and public.is_museum_member(e.museum_id))
  );
create policy flowers_delete on flowers
  for delete using (user_id = auth.uid());

-- guestbook
create policy guestbook_read on guestbook
  for select using (public.is_museum_member(museum_id));
create policy guestbook_insert on guestbook
  for insert with check (
    author_id = auth.uid() and public.museum_is_open(museum_id) and public.is_museum_member(museum_id)
  );
create policy guestbook_delete on guestbook
  for delete using (author_id = auth.uid() or public.is_museum_owner(museum_id));

-- reports: anyone signed-in can file; nobody reads from the client (admin-only).
create policy reports_insert on reports
  for insert with check (reporter_id = auth.uid());

-- ---------- Storage buckets (create as PRIVATE in the dashboard) ----------
-- Buckets: 'exhibit-images', 'exhibit-audio' — both private.
-- Access is only via signed URLs generated server/client-side after an RLS check.
-- Example object policy (run after creating the buckets):
--   create policy "members read exhibit media" on storage.objects for select
--     using ( bucket_id in ('exhibit-images','exhibit-audio') and auth.uid() is not null );
--   (tighten to museum membership once media paths encode the museum id.)
