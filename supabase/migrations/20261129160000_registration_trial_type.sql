-- Add registration_type ('regular' | 'trial') to registrations for trial class support.

alter table public.registrations
  add column registration_type text not null default 'regular'
  check (registration_type in ('regular', 'trial'));

create or replace function public.set_registration_trial(p_registration_id uuid, p_is_trial boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_reg public.registrations%rowtype;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Sign in is required.';
  end if;

  select * into v_reg from public.registrations where id = p_registration_id;
  if not found then
    raise exception using errcode = 'P0002', message = 'Registration not found.';
  end if;

  if v_reg.registered_by <> v_user_id and not private.registration_admin(v_reg.community_id) then
    raise exception using errcode = '42501', message = 'Not allowed to update this registration.';
  end if;

  update public.registrations
  set registration_type = case when p_is_trial then 'trial' else 'regular' end
  where id = p_registration_id;
end;
$$;
