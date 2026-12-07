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

-- 6) Pedidos de protocolo (la página los guarda; solo administradores los ven)
create table if not exists pedidos (
  id        bigint generated always as identity primary key,
  creado    timestamptz default now(),
  nombre    text not null,
  ciudad    text,
  direccion text,
  correo    text,
  celular   text,
  notas     text,
  items     jsonb not null default '[]',
  total     numeric default 0,
  estado    text default 'nuevo',
  guia      text
);
alter table pedidos enable row level security;
drop policy if exists "cualquiera crea pedido" on pedidos;
create policy "cualquiera crea pedido" on pedidos for insert to anon, authenticated with check (estado = 'nuevo' and guia is null);
drop policy if exists "admin pedidos" on pedidos;
create policy "admin pedidos" on pedidos for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant insert on pedidos to anon, authenticated;
grant select, update, delete on pedidos to authenticated;

-- 7) Biblioteca de certificados de análisis (COA)
create table if not exists coas (
  id             bigint generated always as identity primary key,
  creado         timestamptz default now(),
  producto_id    text not null,
  producto       text,
  lote           text,
  laboratorio    text,
  fecha_analisis date,
  pureza         text,
  archivo_url    text not null,
  publicado      boolean default true
);
alter table coas enable row level security;
drop policy if exists "coas publicos" on coas;
create policy "coas publicos" on coas for select using (publicado or public.is_admin());
drop policy if exists "admin coas" on coas;
create policy "admin coas" on coas for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on coas to anon, authenticated;
grant insert, update, delete on coas to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

insert into storage.buckets (id, name, public) values ('coa', 'coa', true)
on conflict (id) do update set public = true;
drop policy if exists "coa lectura" on storage.objects;
create policy "coa lectura" on storage.objects for select using (bucket_id = 'coa');
drop policy if exists "coa admin" on storage.objects;
create policy "coa admin" on storage.objects for all to authenticated
  using (bucket_id = 'coa' and public.is_admin()) with check (bucket_id = 'coa' and public.is_admin());

-- 8) Medición de visitas (sin cookies). El sitio solo puede registrar; solo el admin puede leer.
create table if not exists visitas (
  id          bigint generated always as identity primary key,
  creado      timestamptz default now(),
  sesion      text,
  evento      text not null,
  detalle     text,
  pais        text,
  origen      text,
  dispositivo text
);
create index if not exists visitas_creado on visitas (creado desc);
alter table visitas enable row level security;
drop policy if exists "registrar visita" on visitas;
create policy "registrar visita" on visitas for insert to anon, authenticated
  with check (evento in ('vista','producto','carrito','whatsapp','pedido')
    and coalesce(length(detalle),0) <= 120 and coalesce(length(sesion),0) <= 40
    and coalesce(length(pais),0) <= 60 and coalesce(length(origen),0) <= 60 and coalesce(length(dispositivo),0) <= 20);
drop policy if exists "admin visitas" on visitas;
create policy "admin visitas" on visitas for select to authenticated using (public.is_admin());
drop policy if exists "admin borra visitas" on visitas;
create policy "admin borra visitas" on visitas for delete to authenticated using (public.is_admin());
grant insert on visitas to anon, authenticated;
grant select, delete on visitas to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

-- 9) Dos niveles: MAYORISTA (desde 1 caja) y DISTRIBUIDOR (desde 3 cajas, mejor precio).
--    precios_distribuidor = precios del nivel Distribuidor; precios_mayorista = precios del nivel Mayorista.
--    Cada cuenta solo puede leer los precios de su propio nivel.
alter table distribuidores add column if not exists nivel text not null default 'mayorista';
alter table distribuidores drop constraint if exists distribuidores_nivel_chk;
alter table distribuidores add constraint distribuidores_nivel_chk check (nivel in ('mayorista','distribuidor'));
create table if not exists precios_mayorista (
  producto_id   text primary key references productos_publicos(id) on delete cascade,
  precio_unidad numeric default 0,
  precio_kit    numeric default 0,
  minimo        int default 1
);
alter table precios_mayorista enable row level security;
drop policy if exists "solo distribuidores activos" on precios_distribuidor;
create policy "solo distribuidores activos" on precios_distribuidor for select to authenticated
  using (exists (select 1 from distribuidores d where d.user_id = auth.uid() and d.activo and d.nivel = 'distribuidor'));
drop policy if exists "solo mayoristas activos" on precios_mayorista;
create policy "solo mayoristas activos" on precios_mayorista for select to authenticated
  using (exists (select 1 from distribuidores d where d.user_id = auth.uid() and d.activo and d.nivel = 'mayorista'));
drop policy if exists "admin precios mayorista" on precios_mayorista;
create policy "admin precios mayorista" on precios_mayorista for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select, insert, update, delete on precios_mayorista to authenticated;
-- Precio Mayorista inicial (propuesta): precio Distribuidor + $50.000 por vial (agua bacteriostática + $5.000). Se cambia en el panel.
insert into precios_mayorista (producto_id, precio_unidad, precio_kit, minimo)
  select producto_id, precio_unidad + case when precio_unidad < 100000 then 5000 else 50000 end,
         (precio_unidad + case when precio_unidad < 100000 then 5000 else 50000 end) * 10, 1
  from precios_distribuidor where coalesce(precio_unidad, 0) > 0
on conflict (producto_id) do nothing;
