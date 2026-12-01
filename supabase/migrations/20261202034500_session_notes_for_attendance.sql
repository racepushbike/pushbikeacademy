-- Add optional training material / session notes per attendance session
alter table public.sessions
  add column if not exists session_notes text not null default '';
