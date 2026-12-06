-- Convierte tu usuario en administrador.
-- 1) Antes, crea tu usuario en Authentication > Users > Add user (con tu correo y una contraseña).
-- 2) Cambia el correo de abajo por el tuyo y dale Run.
insert into admins (user_id)
select id from auth.users where email = 'TU_CORREO@ejemplo.com'
on conflict (user_id) do nothing;

-- Comprueba: debe salir tu correo.
select u.email from admins a join auth.users u on u.id = a.user_id;
