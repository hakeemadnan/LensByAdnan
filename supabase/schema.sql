create table profiles(id uuid primary key references auth.users on delete cascade, username text, email text,
 role text not null default 'user' check(role in('user','admin')), created_at timestamptz default now());
create unique index one_admin on profiles(role) where role='admin';
create table categories(id bigint generated always as identity primary key, name text unique not null, description text);
create table photos(id uuid primary key default gen_random_uuid(), title text not null, description text default '',
 image_url text not null, thumbnail_url text not null, category_id bigint references categories on delete set null,
 tags text[] default '{}', is_published boolean default false, deleted_at timestamptz,
 created_at timestamptz default now(), updated_at timestamptz default now());
create table likes(id bigint generated always as identity primary key, user_id uuid not null references profiles on delete cascade,
 photo_id uuid not null references photos on delete cascade, created_at timestamptz default now(), unique(user_id,photo_id));
create table downloads(id bigint generated always as identity primary key, photo_id uuid not null references photos on delete cascade,
 user_id uuid references profiles on delete set null, downloaded_at timestamptz default now());
create table ai_hits(ip text, at timestamptz default now());

create function is_admin() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profiles where id=auth.uid() and role='admin') $$;
create function new_user() returns trigger language plpgsql security definer set search_path=public as
$$ begin insert into profiles(id,email,username) values(new.id,new.email,split_part(new.email,'@',1)); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

alter table profiles enable row level security; alter table categories enable row level security;
alter table photos enable row level security; alter table likes enable row level security;
alter table downloads enable row level security; alter table ai_hits enable row level security;

create policy p_read on profiles for select using(id=auth.uid() or is_admin());
create policy p_edit on profiles for update using(id=auth.uid());
revoke insert,update,delete on profiles from anon,authenticated;
grant update(username) on profiles to authenticated;  -- users cannot change their role

create policy c_read on categories for select using(true);
create policy c_admin on categories for all using(is_admin()) with check(is_admin());
create policy ph_read on photos for select using((is_published and deleted_at is null) or is_admin());
create policy ph_add on photos for insert with check(is_admin());
create policy ph_edit on photos for update using(is_admin()) with check(is_admin());
create policy ph_del on photos for delete using(is_admin() and deleted_at is not null);
create policy l_read on likes for select using(user_id=auth.uid() or is_admin());
create policy l_add on likes for insert with check(user_id=auth.uid() and exists(select 1 from photos where id=photo_id));
create policy l_del on likes for delete using(user_id=auth.uid());
create policy d_add on downloads for insert with check((user_id is null or user_id=auth.uid()) and exists(select 1 from photos where id=photo_id));
create policy d_read on downloads for select using(is_admin());

insert into storage.buckets(id,name,public) values('photos','photos',false);
create policy s_read on storage.objects for select using(bucket_id='photos' and (public.is_admin() or
 exists(select 1 from public.photos p where p.image_url=objects.name or p.thumbnail_url=objects.name)));
create policy s_add on storage.objects for insert with check(bucket_id='photos' and public.is_admin());
create policy s_del on storage.objects for delete using(bucket_id='photos' and public.is_admin());

insert into categories(name) values('Nature'),('Landscapes'),('Mountains'),('Architecture'),('Street Photography'),
('Portraits'),('Wildlife'),('Travel'),('Night Photography'),('Abstract');
