-- =========================================================
-- ZYNTHERA · Base de datos en Supabase
-- Pega TODO este archivo en Supabase > SQL Editor > New query > Run
-- =========================================================

-- 1) Precios y disponibilidad públicos (los ve cualquier visitante)
create table if not exists productos_publicos (
  id          text primary key,          -- igual al "id" de data/productos.json
  precio      numeric default 0,         -- precio unidad al público (COP). 0 = "Consultar precio"
  precio_kit  numeric default 0,         -- precio kit x10 al público (COP)
  disponible  boolean default true
);
alter table productos_publicos enable row level security;
drop policy if exists "lectura publica" on productos_publicos;
create policy "lectura publica" on productos_publicos for select using (true);

insert into productos_publicos (id) values
 ('retatrutide'),('tirzepatide'),('tesamorelin'),('lipo-c'),('nad'),('ghk-cu'),
 ('bpc-157'),('kit-ghk-cu'),('pt-141'),('semax'),('selank')
on conflict (id) do nothing;

-- 2) Distribuidores aprobados (uno por usuario de Supabase Auth)
create table if not exists distribuidores (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  nombre   text,
  empresa  text,
  ciudad   text,
  telefono text,
  activo   boolean default true,
  creado   timestamptz default now()
);
alter table distribuidores enable row level security;
drop policy if exists "cada distribuidor ve su ficha" on distribuidores;
create policy "cada distribuidor ve su ficha" on distribuidores
  for select to authenticated using (user_id = auth.uid());

-- 3) Precios de distribuidor (solo los ven distribuidores activos)
create table if not exists precios_distribuidor (
  producto_id   text primary key references productos_publicos(id) on delete cascade,
  precio_unidad numeric default 0,
  precio_kit    numeric default 0,
  minimo        int default 1
);
alter table precios_distribuidor enable row level security;
drop policy if exists "solo distribuidores activos" on precios_distribuidor;
create policy "solo distribuidores activos" on precios_distribuidor
  for select to authenticated
  using (exists (select 1 from distribuidores d where d.user_id = auth.uid() and d.activo));

insert into precios_distribuidor (producto_id)
  select id from productos_publicos
on conflict (producto_id) do nothing;

-- 4) Solicitudes del formulario "Quiero ser distribuidor"
--    Cualquiera puede ENVIAR, nadie puede LEER desde la página (solo tú, en el panel de Supabase)
create table if not exists solicitudes_distribuidor (
  id       bigint generated always as identity primary key,
  creado   timestamptz default now(),
  nombre   text not null,
  empresa  text,
  telefono text not null,
  email    text not null,
  ciudad   text not null,
  nit      text,
  tipo     text,
  volumen  text,
  mensaje  text,
  estado   text default 'nueva'
);
alter table solicitudes_distribuidor enable row level security;
drop policy if exists "cualquiera envia solicitud" on solicitudes_distribuidor;
create policy "cualquiera envia solicitud" on solicitudes_distribuidor
  for insert to anon, authenticated with check (true);

-- 5) Permisos para que la página pueda usar las tablas (Data API)
grant usage on schema public to anon, authenticated;
grant select on productos_publicos to anon, authenticated;
grant select on distribuidores to authenticated;
grant select on precios_distribuidor to authenticated;
grant insert on solicitudes_distribuidor to anon, authenticated;
