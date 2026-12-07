# Zynthera Labs · Sitio web

Sitio de catálogo de Zynthera Labs: fichas de producto con fuentes científicas, pedidos por WhatsApp, envíos con Inter Rapidísimo, formulario de distribuidores, zona privada de distribuidores y asistente "Zyn".

Publicado con **GitHub Pages**: `https://zyntheraperformance.com/`

## Archivos importantes

| Archivo | Para qué sirve |
|---|---|
| `assets/config.js` | **Lo único que debes editar normalmente**: WhatsApp, correo, redes, claves de Supabase y aviso legal. |
| `data/productos.json` | Catálogo: nombres, presentaciones, fichas, fuentes y precios base. |
| `img/` | Fotos de los productos (`.webp`) y logos. El logo de Inter Rapidísimo va en `img/inter-rapidisimo.png`. |
| `supabase/schema.sql` | Crea las tablas de la zona de distribuidores. |

## 1. Configurar WhatsApp

En `assets/config.js` escribe tu número con el indicativo, solo números:

```js
whatsapp: "573001234567",
```

## 2. Conectar Supabase (zona de distribuidores)

1. Crea una cuenta gratis en supabase.com y un proyecto nuevo (región: São Paulo o East US).
2. Ve a **SQL Editor > New query**, pega todo `supabase/schema.sql` y pulsa **Run**.
3. Ve a **Project Settings > API** y copia **Project URL** y la clave **anon public**.
4. Pégalas en `assets/config.js` en `supabaseUrl` y `supabaseAnonKey`. La clave *anon* es pública por diseño; **nunca** pegues la clave `service_role`.
5. En **Authentication > URL Configuration**, pon en *Site URL*: `https://zyntheraperformance.com/`.

### Aprobar a un distribuidor

1. **Authentication > Users > Add user**: escribe su correo y una contraseña temporal (marca *Auto confirm*).
2. Copia el **UID** del usuario.
3. **Table Editor > distribuidores > Insert row**: pega el UID en `user_id`, y llena nombre, empresa y ciudad. `activo = true`.
4. Envíale su correo y contraseña. Puede cambiarla con "Olvidé mi contraseña".

### Cambiar precios sin tocar código

- **Precios al público**: `Table Editor > productos_publicos` (precio, precio_kit, disponible).
- **Precios de distribuidor**: `Table Editor > precios_distribuidor`.
- **Solicitudes de distribuidores**: `Table Editor > solicitudes_distribuidor`.

Mientras Supabase no esté conectado, el sitio funciona igual: el formulario de distribuidores se envía por WhatsApp y la zona de distribuidores muestra "en configuración".

## Testimonios (solo reales)

Edita `data/testimonios.json`. Cada testimonio necesita la autorización de la persona (`"autorizado": true`):

```json
[
  { "nombre": "Laura G.", "ciudad": "Medellín", "tipo": "Estética", "texto": "Su texto tal como lo escribió.", "autorizado": true }
]
```

## Laboratorios de los COA

En `assets/config.js`, lista `laboratorios`. Agrega solo los laboratorios de los que tengas certificados.

## 4. Panel de administración (`/admin.html`)

1. En Supabase > SQL Editor corre `supabase/admin.sql` (crea las tablas `catalogo`, `testimonios`, `admins`, el bucket de fotos y los permisos).
2. Crea tu usuario en Authentication > Users > Add user (marca *Auto confirm*).
3. Corre `supabase/hacerme-admin.sql` cambiando el correo por el tuyo.
4. Entra a `https://zyntheraperformance.com/admin.html`, inicia sesión y pulsa **Cargar catálogo actual** (solo la primera vez).

Desde el panel: pedidos de protocolo (estado y guía), catálogo (precios, presentaciones, fotos, agotado, ocultar, nuevos productos), precios mayoristas por caja de 10, solicitudes, distribuidores, biblioteca de COA y testimonios. La página pública lee el catálogo de Supabase; si no puede, usa `data/productos.json` como respaldo.

## Páginas de producto
Cada producto tiene su página propia (zyntheraperformance.com/<id>/), generada desde `data/productos.json` con `python3 tools/paginas.py`. Al cambiar productos o precios en el JSON, vuelve a correr ese comando; también actualiza `sitemap.xml`.
