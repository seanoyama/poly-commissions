create or replace function public.poly_commissions_create_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, name)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'name'
  );
  return new;
end;
$$;

create trigger poly_commissions_user_profile_created
after insert on auth.users
for each row
execute function public.poly_commissions_create_user_profile();

alter table public.users enable row level security;
alter table public.posts enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

grant select on public.users, public.posts to anon, authenticated;
grant select, insert on public.chats, public.messages to authenticated;
grant insert on public.posts to authenticated;

create policy poly_commissions_users_read
on public.users
for select
to anon, authenticated
using (true);

create policy poly_commissions_posts_read
on public.posts
for select
to anon, authenticated
using (true);

create policy poly_commissions_posts_insert
on public.posts
for insert
to authenticated
with check (auth.uid() = user_id);

create policy poly_commissions_chats_read
on public.chats
for select
to authenticated
using (auth.uid() = user_one or auth.uid() = user_two);

create policy poly_commissions_chats_insert
on public.chats
for insert
to authenticated
with check (
  auth.uid() in (user_one, user_two)
  and user_one <> user_two
  and exists (
    select 1
    from public.posts
    where posts.id = chats.post_id
      and posts.user_id in (chats.user_one, chats.user_two)
  )
);

create policy poly_commissions_messages_read
on public.messages
for select
to authenticated
using (
  exists (
    select 1
    from public.chats
    where chats.id = messages.chat_id
      and auth.uid() in (chats.user_one, chats.user_two)
  )
);

create policy poly_commissions_messages_insert
on public.messages
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.chats
    where chats.id = messages.chat_id
      and auth.uid() in (chats.user_one, chats.user_two)
  )
);
