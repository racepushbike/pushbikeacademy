-- Give each community one named curriculum package that owns its levels.
create table public.curricula (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (community_id),
  unique (id, community_id)
);
create index curricula_community_id_idx on public.curricula (community_id);
alter table public.curricula enable row level security;

alter table public.levels add column curriculum_id uuid;

-- Preserve existing community levels by grouping them under a default package.
insert into public.curricula (community_id, name)
select id, 'Kurikulum utama'
from public.communities
where exists (select 1 from public.levels where levels.community_id = communities.id)
on conflict (community_id) do nothing;

update public.levels as l
set curriculum_id = c.id
from public.curricula as c
where c.community_id = l.community_id
  and c.name = 'Kurikulum utama'
  and l.community_id is not null;

alter table public.levels
  add constraint levels_curriculum_matches_community
  check ((community_id is null and curriculum_id is null)
      or (community_id is not null and curriculum_id is not null));

alter table public.levels
  add constraint levels_curriculum_community_fkey
  foreign key (curriculum_id, community_id)
  references public.curricula (id, community_id);
create index levels_curriculum_id_idx on public.levels (curriculum_id);

create policy curricula_read_member
  on public.curricula for select to authenticated
  using (private.community_readable(community_id));
create policy curricula_insert_admin
  on public.curricula for insert to authenticated
  with check (private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));
create policy curricula_update_admin
  on public.curricula for update to authenticated
  using (private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));

revoke all on public.curricula from anon, authenticated;
grant select, insert, update on public.curricula to authenticated;
