-- =========================================================
-- ZYNTHERA · Panel de administración
-- Pega TODO este archivo en Supabase > SQL Editor > New query > Run
-- (Se puede correr varias veces sin problema.)
-- =========================================================

-- 1) Administradores (usuarios de Supabase Auth con permiso para editar)
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado  timestamptz default now()
);
alter table admins enable row level security;
drop policy if exists "cada admin se ve" on admins;
create policy "cada admin se ve" on admins for select to authenticated using (user_id = auth.uid());

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 2) Catálogo editable (cada fila = un producto con todas sus presentaciones)
create table if not exists catalogo (
  id          text primary key,
  orden       int default 0,
  activo      boolean default true,
  datos       jsonb not null,
  actualizado timestamptz default now()
);
alter table catalogo enable row level security;
drop policy if exists "catalogo lectura" on catalogo;
create policy "catalogo lectura" on catalogo for select using (activo or public.is_admin());
drop policy if exists "catalogo admin escribe" on catalogo;
create policy "catalogo admin escribe" on catalogo for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 3) Testimonios (solo se publican los autorizados)
create table if not exists testimonios (
  id         bigint generated always as identity primary key,
  creado     timestamptz default now(),
  nombre     text not null,
  ciudad     text,
  tipo       text default 'Protocolo',
  texto      text not null,
  autorizado boolean default false,
  publicado  boolean default false
);
alter table testimonios enable row level security;
drop policy if exists "testimonios publicos" on testimonios;
create policy "testimonios publicos" on testimonios for select using ((publicado and autorizado) or public.is_admin());
drop policy if exists "testimonios admin" on testimonios;
create policy "testimonios admin" on testimonios for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 4) Permisos de administración sobre las tablas existentes
drop policy if exists "admin productos" on productos_publicos;
create policy "admin productos" on productos_publicos for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin precios" on precios_distribuidor;
create policy "admin precios" on precios_distribuidor for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin distribuidores" on distribuidores;
create policy "admin distribuidores" on distribuidores for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin solicitudes" on solicitudes_distribuidor;
create policy "admin solicitudes" on solicitudes_distribuidor for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on catalogo, testimonios to anon, authenticated;
grant insert, update, delete on catalogo, testimonios, productos_publicos, precios_distribuidor, distribuidores, solicitudes_distribuidor to authenticated;
grant select on solicitudes_distribuidor, admins to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 5) Fotos de productos (bucket público "catalogo"; solo administradores suben)
insert into storage.buckets (id, name, public) values ('catalogo', 'catalogo', true)
on conflict (id) do update set public = true;
drop policy if exists "fotos catalogo lectura" on storage.objects;
create policy "fotos catalogo lectura" on storage.objects for select using (bucket_id = 'catalogo');
drop policy if exists "fotos catalogo admin" on storage.objects;
create policy "fotos catalogo admin" on storage.objects for all to authenticated
  using (bucket_id = 'catalogo' and public.is_admin()) with check (bucket_id = 'catalogo' and public.is_admin());
