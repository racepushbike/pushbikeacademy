alter table public.indicators
  add column is_archived boolean not null default false;

comment on column public.indicators.is_archived is
  'Archived indicators remain available in historical progress and are excluded from new assessments and level completion.';

create or replace function private.reject_archived_indicator_assessment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1
    from public.indicators i
    where i.id = new.indicator_id
      and i.is_archived
  ) then
    raise exception using
      errcode = '23514',
      message = 'Archived indicators cannot receive new assessment results.';
  end if;

  return new;
end;
$$;

create trigger assessment_results_active_indicator
  before insert or update of indicator_id on public.assessment_results
  for each row execute function private.reject_archived_indicator_assessment();
