/* Zynthera · Panel de administración (Supabase + RLS: solo usuarios en la tabla admins pueden escribir) */
const C = window.ZYN_CONFIG || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cop = n => '$ ' + Math.round(Number(n) || 0).toLocaleString('es-CO');
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\+/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const num = v => { const n = Number(String(v ?? '').replace(/[^\d]/g, '')); return isFinite(n) ? n : 0; };
const toast = t => { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); };
const A = { sb: null, user: null, cat: [], base: null, precios: {}, sol: [], dist: [], test: [] };

/* ---------- Arranque y sesión ---------- */
async function start() {
  A.base = await fetch('data/productos.json?v=' + Date.now()).then(r => r.json());
  if (!window.supabase || !C.supabaseUrl) { show('login'); $('#loginMsg').textContent = 'Supabase no está configurado.'; return; }
  A.sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
  const { data } = await A.sb.auth.getSession();
  await onSession(data.session);
  A.sb.auth.onAuthStateChange((_e, s) => { if ((s && s.user.id) !== (A.user && A.user.id)) onSession(s); });
}
function show(id) { ['login', 'noadmin', 'app'].forEach(x => $('#' + x).hidden = x !== id); $('#auser').hidden = id === 'login'; }
async function onSession(s) {
  A.user = s ? s.user : null;
  if (!A.user) return show('login');
  $('#aemail').textContent = A.user.email;
  const { data } = await A.sb.from('admins').select('user_id').eq('user_id', A.user.id).maybeSingle();
  if (!data) { $('#naEmail').textContent = A.user.email; return show('noadmin'); }
  show('app'); loadAll();
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, m = $('#loginMsg'); m.className = 'msg'; m.textContent = 'Ingresando…';
  const { error } = await A.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
  if (error) { m.className = 'msg err'; m.textContent = 'Correo o contraseña incorrectos.'; }
});
['#logout', '#logout2'].forEach(s => $(s).addEventListener('click', () => A.sb.auth.signOut()));
$$('.tabs button').forEach(b => b.addEventListener('click', () => {
  $$('.tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  $$('.panel').forEach(p => p.hidden = p.id !== 'p-' + b.dataset.tab);
}));

async function loadAll() { await Promise.all([loadCat(), loadSol(), loadDist(), loadTest(), loadPed()]); await Promise.all([loadPrecios(), loadCoa()]); loadVis(); }

/* ---------- Catálogo ---------- */
const items = g => (g.variantes && g.variantes.length) ? g.variantes.map(v => ({ id: v.id, nombre: `${g.nombre} ${v.dosis}`, precio: v.precio, img: v.img })) : [{ id: g.id, nombre: g.nombre, precio: g.precio, img: g.img }];
async function loadCat() {
  const { data, error } = await A.sb.from('catalogo').select('id,orden,activo,datos').order('orden');
  if (error) { $('#p-cat').innerHTML = `<div class="empty">No se pudo leer el catálogo: ${esc(error.message)}.<br>¿Ya corriste <code>supabase/admin.sql</code>?</div>`; return; }
  A.cat = data || []; renderCat();
}
function renderCat() {
  const P = $('#p-cat');
  if (!A.cat.length) {
    P.innerHTML = `<div class="card"><h2>Tu catálogo aún no está en el panel</h2><p class="mut">Carga los ${A.base.productos.length} productos que hoy tiene la página. Solo se hace una vez; después todo se edita aquí.</p><button class="btn gold big" id="seed">Cargar catálogo actual</button></div>`;
    $('#seed').onclick = seed; return;
  }
  const secs = A.base.secciones.map(s => s.nombre);
  const extra = [...new Set(A.cat.map(r => r.datos.categoria))].filter(c => !secs.includes(c));
  P.innerHTML = `<div class="bar"><h2>Catálogo · ${A.cat.filter(r => r.activo).length} productos visibles</h2><button class="btn gold" id="newP">+ Nuevo producto</button></div>` +
    [...secs, ...extra].map(sec => { const rs = A.cat.filter(r => r.datos.categoria === sec); if (!rs.length) return '';
      return `<div class="sec">${esc(sec)}</div><div class="list">${rs.map(r => { const g = r.datos, its = items(g);
        const precios = its.filter(i => i.precio).map(i => i.precio); const pr = precios.length ? (precios.length > 1 ? `desde ${cop(Math.min(...precios))}` : cop(precios[0])) : 'Consultar precio';
        return `<div class="row ${r.activo ? "" : "off"}"><img src="${esc(g.img || (g.variantes && g.variantes[0] && g.variantes[0].img) || "")}" alt=""><div class="info"><b>${esc(g.nombre)}</b><small>${esc(its.length > 1 ? its.length + ' presentaciones' : (g.mg || g.presentacion || ''))} · ${pr}</small></div>
          <span class="pill ${g.disponible === false ? 'no' : 'ok'}">${g.disponible === false ? 'Agotado' : 'Disponible'}</span>${r.activo ? '' : '<span class="pill wait">Oculto</span>'}
          <div class="acts"><button class="btn sm" data-edit="${esc(r.id)}">Editar</button><button class="btn sm" data-stock="${esc(r.id)}">${g.disponible === false ? 'Marcar disponible' : 'Marcar agotado'}</button><button class="btn sm" data-vis="${esc(r.id)}">${r.activo ? 'Ocultar' : 'Mostrar'}</button></div></div>`; }).join('')}</div>`; }).join('');
  $('#newP').onclick = () => editProduct(null);
  $$('[data-edit]', P).forEach(b => b.onclick = () => editProduct(A.cat.find(r => r.id === b.dataset.edit)));
  $$('[data-stock]', P).forEach(b => b.onclick = async () => { const r = A.cat.find(x => x.id === b.dataset.stock); const d = { ...r.datos, disponible: r.datos.disponible === false }; await saveRow(r.id, d, r.orden, r.activo); });
  $$('[data-vis]', P).forEach(b => b.onclick = async () => { const r = A.cat.find(x => x.id === b.dataset.vis); await saveRow(r.id, r.datos, r.orden, !r.activo); });
}
async function seed() {
  const b = $('#seed'); b.disabled = true; b.textContent = 'Cargando…';
  const rows = A.base.productos.map((g, i) => ({ id: g.id, orden: i * 10, activo: true, datos: g }));
  const { error } = await A.sb.from('catalogo').upsert(rows, { onConflict: 'id', ignoreDuplicates: true });
  if (error) { b.disabled = false; b.textContent = 'Cargar catálogo actual'; return alert('No se pudo cargar: ' + error.message); }
  await ensurePublic(A.base.productos); toast('Catálogo cargado'); loadCat(); loadPrecios();
}
async function ensurePublic(groups) {
  const ids = groups.flatMap(g => items(g).map(i => ({ id: i.id })));
  if (ids.length) await A.sb.from('productos_publicos').upsert(ids, { onConflict: 'id', ignoreDuplicates: true });
}
async function saveRow(id, datos, orden, activo) {
  datos.id = id;
  const { error } = await A.sb.from('catalogo').upsert({ id, orden, activo, datos, actualizado: new Date().toISOString() }, { onConflict: 'id' });
  if (error) { alert('No se pudo guardar: ' + error.message); return false; }
  await ensurePublic([datos]); toast('Guardado'); await loadCat(); loadPrecios(); return true;
}

/* Fotos: recorte 4:5, 900×1125, webp, al bucket "catalogo" */
async function uploadPhoto(file, base) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
  const W = 900, H = 1125, r = W / H; let sw = img.width, sh = img.height, sx = 0, sy = 0;
  if (sw / sh > r) { sw = sh * r; sx = (img.width - sw) / 2; } else { sh = sw / r; sy = (img.height - sh) / 2; }
  const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  const blob = await new Promise(res => c.toBlob(res, 'image/webp', .9));
  const path = `${slug(base) || 'producto'}-${Date.now()}.webp`;
  const { error } = await A.sb.storage.from('catalogo').upload(path, blob, { contentType: 'image/webp', upsert: true });
  if (error) { alert('No se pudo subir la foto: ' + error.message); return null; }
  return A.sb.storage.from('catalogo').getPublicUrl(path).data.publicUrl;
}

function editProduct(row) {
  const g = row ? JSON.parse(JSON.stringify(row.datos)) : { id: '', nombre: '', categoria: A.base.secciones[0].nombre, presentacion: 'Vial 3 ml · polvo liofilizado', mg: '', precio: 0, disponible: true, img: '', evidencia: 1, objetivos: [], que: '', estudiado: [], dato: { valor: '', texto: '' }, estado: '', fuentes: [], guias: [] };
  const isNew = !row; let vars = (g.variantes || []).map(v => ({ ...v }));
  const secOpts = A.base.secciones.map(s => `<option ${s.nombre === g.categoria ? 'selected' : ''}>${esc(s.nombre)}</option>`).join('');
  const objs = A.base.objetivos.map(([k, t]) => `<label><input type="checkbox" name="obj" value="${esc(k)}" ${(g.objetivos || []).includes(k) ? 'checked' : ''}>${esc(t)}</label>`).join('');
  const niv = A.base.niveles || {};
  $('#mbody').innerHTML = `<h2 id="mTitle">${isNew ? 'Nuevo producto' : 'Editar · ' + esc(g.nombre)}</h2>
  <form id="pf" novalidate>
    <div class="grid2">
      <label>Nombre<input name="nombre" value="${esc(g.nombre)}" required></label>
      <label>Línea del catálogo<select name="categoria">${secOpts}</select></label>
      <label>Presentación (texto)<input name="presentacion" value="${esc(g.presentacion)}" placeholder="Vial 3 ml · polvo liofilizado"></label>
      <label>Orden en la lista<input name="orden" type="number" value="${row ? row.orden : (A.cat.length ? Math.max(...A.cat.map(r => r.orden)) + 10 : 0)}"></label>
    </div>
    <div class="checks"><label><input type="checkbox" name="disponible" ${g.disponible === false ? '' : 'checked'}>Disponible</label><label><input type="checkbox" name="accesorio" ${g.accesorio ? 'checked' : ''}>Es accesorio (sin evidencia ni agua gratis)</label></div>
    <div class="photo"><img id="pimg" src="${esc(g.img)}" alt=""><div><label style="margin:0">Foto principal<input type="file" accept="image/*" id="pfile"></label><p class="help">Se recorta en formato vertical 4:5 automáticamente.</p></div></div>

    <div class="sec">Presentaciones y precios</div>
    <p class="help">Si el producto viene en una sola presentación, deja la tabla vacía y usa estos campos. Si viene en varios mg (ej. 10, 20, 30 mg), agrega una fila por presentación.</p>
    <div class="grid2" id="single">
      <label>mg / presentación<input name="mg" value="${esc(g.mg || '')}" placeholder="10 mg"></label>
      <label>Precio al público (COP)<input name="precio" inputmode="numeric" value="${g.precio || ''}" placeholder="0 = Consultar precio"></label>
    </div>
    <div class="tw"><table class="vtable"><thead><tr><th>Dosis</th><th>Precio público</th><th>Foto</th><th></th></tr></thead><tbody id="vbody"></tbody></table></div>
    <button type="button" class="btn sm" id="vadd" style="margin:8px 0 4px">+ Agregar presentación</button>

    <div class="sec">Ficha</div>
    <label>Qué es<textarea name="que">${esc(g.que)}</textarea></label>
    <label>Qué se ha estudiado (una línea por punto)<textarea name="estudiado">${esc((g.estudiado || []).join('\n'))}</textarea></label>
    <div class="grid3">
      <label>Nivel de evidencia<select name="evidencia">${[0, 1, 2, 3, 4].map(n => `<option value="${n}" ${n === g.evidencia ? 'selected' : ''}>${n ? n + ' · ' + esc((niv[n] || [''])[0]) : '— (accesorio)'}</option>`).join('')}</select></label>
      <label>Dato destacado (valor)<input name="dvalor" value="${esc((g.dato || {}).valor)}" placeholder="−20,9 %"></label>
      <label>Dato destacado (texto)<input name="dtexto" value="${esc((g.dato || {}).texto)}"></label>
    </div>
    <label>Estado regulatorio<textarea name="estado" style="min-height:60px">${esc(g.estado)}</textarea></label>
    <label>Fuentes (una por línea: Título | https://enlace)<textarea name="fuentes" style="min-height:70px">${esc((g.fuentes || []).map(f => f.titulo + ' | ' + f.url).join('\n'))}</textarea></label>
    <div class="sec">Objetivos (buscador)</div><div class="checks">${objs}</div>
    <p class="msg" id="pmsg" role="status"></p>
    <div class="mfoot">${isNew ? '' : '<button type="button" class="btn danger" id="pdel">Eliminar</button>'}<button type="button" class="btn" id="pcancel">Cancelar</button><button type="submit" class="btn pri">Guardar</button></div>
  </form>`;
  const vb = $('#vbody');
  const drawV = () => {
    vb.innerHTML = vars.map((v, i) => `<tr><td><input data-v="${i}" data-k="dosis" value="${esc(v.dosis)}" placeholder="10 mg"></td><td><input data-v="${i}" data-k="precio" inputmode="numeric" value="${v.precio || ''}"></td><td><span style="display:flex;gap:8px;align-items:center">${v.img ? `<img src="${esc(v.img)}" alt="">` : ''}<input type="file" accept="image/*" data-vf="${i}" style="max-width:190px"></span></td><td><button type="button" class="btn sm danger" data-vdel="${i}">Quitar</button></td></tr>`).join('') || `<tr><td colspan="4" class="mut">Sin presentaciones múltiples.</td></tr>`;
    $('#single').style.display = vars.length ? 'none' : '';
    $$('[data-v]', vb).forEach(inp => inp.oninput = () => { const v = vars[inp.dataset.v]; v[inp.dataset.k] = inp.dataset.k === 'precio' ? num(inp.value) : inp.value; });
    $$('[data-vdel]', vb).forEach(b => b.onclick = () => { vars.splice(b.dataset.vdel, 1); drawV(); });
    $$('[data-vf]', vb).forEach(inp => inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const nm = $('#pf').nombre.value + '-' + (vars[inp.dataset.vf].dosis || ''); const u = await uploadPhoto(f, nm); if (u) { vars[inp.dataset.vf].img = u; if (inp.dataset.vf === '0' && !g.img) { g.img = u; $('#pimg').src = u; } drawV(); } });
  };
  drawV();
  $('#vadd').onclick = () => { vars.push({ dosis: '', precio: 0, img: g.img || '' }); drawV(); };
  $('#pfile').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('#pmsg').textContent = 'Subiendo foto…'; const u = await uploadPhoto(f, $('#pf').nombre.value); $('#pmsg').textContent = ''; if (u) { g.img = u; $('#pimg').src = u; } };
  $('#pcancel').onclick = closeModal;
  if (!isNew) $('#pdel').onclick = async () => { if (!confirm(`¿Eliminar "${g.nombre}" del catálogo? Esto no se puede deshacer. (Si solo quieres que no se vea, usa "Ocultar").`)) return; const { error } = await A.sb.from('catalogo').delete().eq('id', row.id); if (error) return alert(error.message); closeModal(); toast('Producto eliminado'); loadCat(); };
  $('#pf').onsubmit = async e => {
    e.preventDefault(); const f = e.target, m = $('#pmsg');
    const nombre = f.nombre.value.trim(); if (!nombre) { m.className = 'msg err'; m.textContent = 'Escribe el nombre.'; return; }
    const id = isNew ? slug(nombre) : row.id;
    if (isNew && A.cat.some(r => r.id === id)) { m.className = 'msg err'; m.textContent = 'Ya existe un producto con ese nombre.'; return; }
    const vv = vars.filter(v => String(v.dosis).trim()).map(v => ({ id: v.id || `${id}-${slug(v.dosis).replace(/-?mg$/, '') || slug(v.dosis)}`, dosis: String(v.dosis).trim(), precio: num(v.precio), img: v.img || g.img }));
    const ids = vv.map(v => v.id); if (new Set(ids).size !== ids.length) { m.className = 'msg err'; m.textContent = 'Hay dos presentaciones con la misma dosis.'; return; }
    const d = { ...g, id, nombre, categoria: f.categoria.value, presentacion: f.presentacion.value.trim(), disponible: f.disponible.checked, accesorio: f.accesorio.checked || undefined,
      evidencia: Number(f.evidencia.value), objetivos: $$('input[name=obj]:checked', f).map(x => x.value), que: f.que.value.trim(),
      estudiado: f.estudiado.value.split('\n').map(s => s.trim()).filter(Boolean), dato: f.dvalor.value.trim() || f.dtexto.value.trim() ? { valor: f.dvalor.value.trim(), texto: f.dtexto.value.trim() } : undefined,
      estado: f.estado.value.trim(), fuentes: f.fuentes.value.split('\n').map(l => l.split('|')).filter(p => p.length > 1 && p[1].trim()).map(p => ({ titulo: p[0].trim(), url: p.slice(1).join('|').trim() })) };
    if (vv.length) { d.variantes = vv; delete d.mg; d.precio = 0; if (!d.img) d.img = vv[0].img; } else { delete d.variantes; d.mg = f.mg.value.trim(); d.precio = num(f.precio.value); }
    Object.keys(d).forEach(k => d[k] === undefined && delete d[k]);
    m.className = 'msg'; m.textContent = 'Guardando…';
    if (await saveRow(id, d, Number(f.orden.value) || 0, row ? row.activo : true)) closeModal();
  };
  openModal();
}
function openModal() { $('#modal').hidden = false; document.body.style.overflow = 'hidden'; }
function closeModal() { $('#modal').hidden = true; document.body.style.overflow = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------- Precios mayoristas ---------- */
async function loadPrecios() {
  const [r1, r2] = await Promise.all([A.sb.from('precios_distribuidor').select('producto_id,precio_unidad,precio_kit,minimo'), A.sb.from('precios_mayorista').select('producto_id,precio_unidad,precio_kit,minimo')]);
  A.precios = {}; (r1.data || []).forEach(r => A.precios[r.producto_id] = r);
  A.preciosM = {}; (r2.data || []).forEach(r => A.preciosM[r.producto_id] = r);
  const P = $('#p-pm');
  if (r1.error) { P.innerHTML = `<div class="empty">No se pudieron leer los precios: ${esc(r1.error.message)}</div>`; return; }
  const sinM = !!r2.error;
  const rows = A.cat.filter(r => r.activo).flatMap(r => items(r.datos).map(i => ({ ...i, grupo: r.datos.nombre })));
  const cell = (k, id, v, ph) => `<input data-${k}="${esc(id)}" inputmode="numeric" value="${v || ''}" placeholder="${ph || ''}">`;
  P.innerHTML = `<div class="bar"><h2>Precios mayoristas</h2><button class="btn pri" id="pmSave">Guardar cambios</button></div>
  <p class="help">Dos niveles, por cajas de 10 viales. <b>Distribuidor</b>: pedido mínimo de 3 cajas y el mejor precio. <b>Mayorista</b>: pedido mínimo de 1 caja. Cada cuenta solo ve los precios de su nivel. Si dejas vacío el precio de la caja, se calcula como 10 × el precio por vial.</p>
  ${sinM ? '<p class="help" style="color:var(--gold2)">Para activar el nivel Mayorista, corre otra vez <code>supabase/admin.sql</code> en Supabase.</p>' : ''}
  <div class="card tw" style="padding:8px 12px"><table><thead><tr><th>Producto</th><th>Público</th><th>Distribuidor<br><small>por vial</small></th><th>Distribuidor<br><small>caja x10</small></th>${sinM ? '' : '<th>Mayorista<br><small>por vial</small></th><th>Mayorista<br><small>caja x10</small></th>'}</tr></thead><tbody>${rows.map(i => { const p = A.precios[i.id] || {}, m = A.preciosM[i.id] || {};
    return `<tr><td>${esc(i.nombre)}</td><td class="mut">${i.precio ? cop(i.precio) : '—'}</td><td>${cell('pu', i.id, p.precio_unidad)}</td><td>${cell('pk', i.id, p.precio_kit, p.precio_unidad ? p.precio_unidad * 10 : '')}</td>${sinM ? '' : `<td>${cell('mu', i.id, m.precio_unidad)}</td><td>${cell('mk', i.id, m.precio_kit, m.precio_unidad ? m.precio_unidad * 10 : '')}</td>`}</tr>`; }).join('')}</tbody></table></div>`;
  [['pu', 'pk'], ['mu', 'mk']].forEach(([u, k]) => $$(`[data-${u}]`, P).forEach(inp => inp.oninput = () => { const kk = $(`[data-${k}="${CSS.escape(inp.dataset[u])}"]`, P); if (kk) kk.placeholder = num(inp.value) ? num(inp.value) * 10 : ''; }));
  $('#pmSave').onclick = async () => {
    const val = (k, id) => { const e = $(`[data-${k}="${CSS.escape(id)}"]`, P); return e ? num(e.value) : 0; };
    const up = rows.map(i => { const u = val('pu', i.id), k = val('pk', i.id); return { producto_id: i.id, precio_unidad: u, precio_kit: k || u * 10, minimo: 3 }; });
    await ensurePublic(A.cat.filter(r => r.activo).map(r => r.datos));
    const { error } = await A.sb.from('precios_distribuidor').upsert(up, { onConflict: 'producto_id' });
    if (error) return alert('No se pudo guardar: ' + error.message);
    if (!sinM) { const upM = rows.map(i => { const u = val('mu', i.id), k = val('mk', i.id); return { producto_id: i.id, precio_unidad: u, precio_kit: k || u * 10, minimo: 1 }; });
      const r = await A.sb.from('precios_mayorista').upsert(upM, { onConflict: 'producto_id' }); if (r.error) return alert('No se pudieron guardar los precios Mayorista: ' + r.error.message); }
    toast('Precios guardados'); loadPrecios();
  };
}

/* ---------- Solicitudes ---------- */
const EST = { nueva: ['Nueva', 'wait'], contactada: ['Contactada', 'wait'], aprobada: ['Aprobada', 'ok'], rechazada: ['Rechazada', 'no'] };
async function loadSol() {
  const { data, error } = await A.sb.from('solicitudes_distribuidor').select('*').order('creado', { ascending: false });
  const P = $('#p-sol'); if (error) { P.innerHTML = `<div class="empty">No se pudieron leer las solicitudes: ${esc(error.message)}</div>`; return; }
  A.sol = data || []; $('#solN').textContent = A.sol.filter(s => (s.estado || 'nueva') === 'nueva').length || '';
  P.innerHTML = `<div class="bar"><h2>Solicitudes de distribuidores y mayoristas</h2></div>` + (A.sol.length ? `<div class="list">${A.sol.map(s => { const e = EST[s.estado || 'nueva'] || EST.nueva; const tel = String(s.telefono || '').replace(/\D/g, ''); const wa = tel ? 'https://wa.me/' + (tel.length === 10 ? '57' + tel : tel) : '';
    return `<div class="row"><div class="info"><b>${esc(s.nombre)} ${s.empresa ? '· ' + esc(s.empresa) : ''}</b><small>${esc([s.ciudad, s.tipo, s.volumen].filter(Boolean).join(' · '))} · ${new Date(s.creado).toLocaleDateString('es-CO')}</small>${s.mensaje ? `<small style="display:block;color:var(--ink)">“${esc(s.mensaje)}”</small>` : ''}<small style="display:block">${esc(s.email)} · ${esc(s.telefono)}${s.nit ? ' · NIT/CC ' + esc(s.nit) : ''}</small></div>
    <span class="pill ${e[1]}">${e[0]}</span><div class="acts">${wa ? `<a class="btn sm" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<select data-est="${s.id}" style="min-height:34px;width:auto">${Object.entries(EST).map(([k, v]) => `<option value="${k}" ${k === (s.estado || 'nueva') ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><button class="btn sm danger" data-sdel="${s.id}">Borrar</button></div></div>`; }).join('')}</div>` : '<div class="empty">Aún no hay solicitudes.</div>');
  $$('[data-est]', P).forEach(sel => sel.onchange = async () => { const { error } = await A.sb.from('solicitudes_distribuidor').update({ estado: sel.value }).eq('id', sel.dataset.est); if (error) return alert(error.message); toast('Estado actualizado'); loadSol(); if (sel.value === 'aprobada') toast('Ahora crea su usuario en Supabase y agrégalo en Distribuidores'); });
  $$('[data-sdel]', P).forEach(b => b.onclick = async () => { if (!confirm('¿Borrar esta solicitud? No se puede deshacer.')) return; const { error } = await A.sb.from('solicitudes_distribuidor').delete().eq('id', b.dataset.sdel); if (error) return alert(error.message); toast('Solicitud borrada'); loadSol(); });
}

/* ---------- Distribuidores ---------- */
async function loadDist() {
  const { data, error } = await A.sb.from('distribuidores').select('*').order('creado', { ascending: false });
  const P = $('#p-dist'); if (error) { P.innerHTML = `<div class="empty">No se pudieron leer los distribuidores: ${esc(error.message)}</div>`; return; }
  A.dist = data || [];
  P.innerHTML = `<div class="bar"><h2>Distribuidores y mayoristas</h2><button class="btn gold" id="dNew">+ Agregar distribuidor</button></div>
  <p class="help">Antes de aprobar, revisa su Instagram o negocio y haz una videollamada corta para confirmar a quién le vende. Para agregar uno: 1) en Supabase ve a <b>Authentication → Users → Add user</b>, escribe su correo y una contraseña temporal (marca <i>Auto confirm</i>); 2) copia su <b>User UID</b>; 3) pégalo aquí con “Agregar distribuidor”.</p>` +
  (A.dist.length ? `<div class="list">${A.dist.map(d => `<div class="row ${d.activo ? '' : 'off'}"><div class="info"><b>${esc(d.nombre || 'Sin nombre')} ${d.empresa ? '· ' + esc(d.empresa) : ''}</b><small>${esc([d.ciudad, d.telefono].filter(Boolean).join(' · '))}</small></div><span class="pill wait">${d.nivel === 'distribuidor' ? 'Distribuidor' : 'Mayorista'}</span><span class="pill ${d.activo ? 'ok' : 'no'}">${d.activo ? 'Activo' : 'Inactivo'}</span><div class="acts"><button class="btn sm" data-dedit="${d.user_id}">Editar</button><button class="btn sm" data-dact="${d.user_id}">${d.activo ? 'Desactivar' : 'Activar'}</button></div></div>`).join('')}</div>` : '<div class="empty">Aún no hay distribuidores.</div>');
  $('#dNew').onclick = () => editDist(null);
  $$('[data-dedit]', P).forEach(b => b.onclick = () => editDist(A.dist.find(d => d.user_id === b.dataset.dedit)));
  $$('[data-dact]', P).forEach(b => b.onclick = async () => { const d = A.dist.find(x => x.user_id === b.dataset.dact); const { error } = await A.sb.from('distribuidores').update({ activo: !d.activo }).eq('user_id', d.user_id); if (error) return alert(error.message); toast(d.activo ? 'Desactivado' : 'Activado'); loadDist(); });
}
function editDist(d) {
  const isNew = !d; d = d || { user_id: '', nombre: '', empresa: '', ciudad: '', telefono: '', activo: true };
  $('#mbody').innerHTML = `<h2 id="mTitle">${isNew ? 'Agregar distribuidor' : 'Editar distribuidor'}</h2><form id="df">
    <label>User UID (de Supabase Authentication)<input name="uid" value="${esc(d.user_id)}" ${isNew ? '' : 'readonly'} required placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"></label>
    <div class="grid2"><label>Nombre<input name="nombre" value="${esc(d.nombre)}"></label><label>Empresa / estética<input name="empresa" value="${esc(d.empresa)}"></label><label>Ciudad<input name="ciudad" value="${esc(d.ciudad)}"></label><label>Teléfono<input name="telefono" value="${esc(d.telefono)}"></label></div>
    <label>Nivel<select name="nivel"><option value="mayorista" ${d.nivel !== 'distribuidor' ? 'selected' : ''}>Mayorista (desde 1 caja)</option><option value="distribuidor" ${d.nivel === 'distribuidor' ? 'selected' : ''}>Distribuidor (desde 3 cajas, mejor precio)</option></select></label>
    <div class="checks"><label><input type="checkbox" name="activo" ${d.activo ? 'checked' : ''}>Activo (puede ver los precios de su nivel)</label></div>
    <p class="msg" id="dmsg"></p><div class="mfoot">${isNew ? '' : '<button type="button" class="btn danger" id="ddel">Quitar acceso</button>'}<button type="button" class="btn" id="dcancel">Cancelar</button><button class="btn pri">Guardar</button></div></form>`;
  $('#dcancel').onclick = closeModal;
  if (!isNew) $('#ddel').onclick = async () => { if (!confirm('¿Quitar a este distribuidor? Ya no podrá ver precios mayoristas.')) return; const { error } = await A.sb.from('distribuidores').delete().eq('user_id', d.user_id); if (error) return alert(error.message); closeModal(); toast('Acceso quitado'); loadDist(); };
  $('#df').onsubmit = async e => { e.preventDefault(); const f = e.target, uid = f.uid.value.trim();
    if (!/^[0-9a-f-]{36}$/i.test(uid)) { $('#dmsg').className = 'msg err'; $('#dmsg').textContent = 'El UID no es válido. Cópialo de Authentication → Users.'; return; }
    const { error } = await A.sb.from('distribuidores').upsert({ user_id: uid, nombre: f.nombre.value.trim(), empresa: f.empresa.value.trim(), ciudad: f.ciudad.value.trim(), telefono: f.telefono.value.trim(), activo: f.activo.checked, nivel: f.nivel.value }, { onConflict: 'user_id' });
    if (error) { $('#dmsg').className = 'msg err'; $('#dmsg').textContent = /foreign key/i.test(error.message) ? 'Ese UID no existe en Authentication. Revisa que lo copiaste bien.' : error.message; return; }
    closeModal(); toast('Distribuidor guardado'); loadDist(); };
  openModal();
}

/* ---------- Testimonios ---------- */
async function loadTest() {
  const { data, error } = await A.sb.from('testimonios').select('*').order('creado', { ascending: false });
  const P = $('#p-test'); if (error) { P.innerHTML = `<div class="empty">No se pudieron leer los testimonios: ${esc(error.message)}</div>`; return; }
  A.test = data || [];
  P.innerHTML = `<div class="bar"><h2>Testimonios</h2><button class="btn gold" id="tNew">+ Agregar testimonio</button></div><p class="help">Solo se publican los testimonios que tengan la autorización de la persona y estén marcados como publicados.</p>` +
  (A.test.length ? `<div class="list">${A.test.map(t => `<div class="row ${t.publicado ? '' : 'off'}"><div class="info"><b>${esc(t.nombre)} · ${esc(t.tipo || '')} ${t.ciudad ? '· ' + esc(t.ciudad) : ''}</b><small style="color:var(--ink)">“${esc(t.texto)}”</small></div><span class="pill ${t.autorizado ? 'ok' : 'no'}">${t.autorizado ? 'Autorizado' : 'Sin autorización'}</span><div class="acts"><button class="btn sm" data-tedit="${t.id}">Editar</button><button class="btn sm" data-tpub="${t.id}" ${t.autorizado ? '' : 'disabled'}>${t.publicado ? 'Despublicar' : 'Publicar'}</button></div></div>`).join('')}</div>` : '<div class="empty">Aún no hay testimonios.</div>');
  $('#tNew').onclick = () => editTest(null);
  $$('[data-tedit]', P).forEach(b => b.onclick = () => editTest(A.test.find(t => String(t.id) === b.dataset.tedit)));
  $$('[data-tpub]', P).forEach(b => b.onclick = async () => { const t = A.test.find(x => String(x.id) === b.dataset.tpub); const { error } = await A.sb.from('testimonios').update({ publicado: !t.publicado }).eq('id', t.id); if (error) return alert(error.message); toast(t.publicado ? 'Despublicado' : 'Publicado'); loadTest(); });
}
function editTest(t) {
  const isNew = !t; t = t || { nombre: '', ciudad: '', tipo: 'Protocolo', texto: '', autorizado: false, publicado: false };
  $('#mbody').innerHTML = `<h2 id="mTitle">${isNew ? 'Agregar testimonio' : 'Editar testimonio'}</h2><form id="tf">
    <div class="grid3"><label>Nombre o iniciales<input name="nombre" value="${esc(t.nombre)}" required></label><label>Ciudad<input name="ciudad" value="${esc(t.ciudad)}"></label><label>Tipo<select name="tipo">${['Protocolo', 'Distribuidor', 'Mayorista'].map(x => `<option ${x === t.tipo ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
    <label>Testimonio (tal como lo escribió la persona)<textarea name="texto" required>${esc(t.texto)}</textarea></label>
    <div class="checks"><label><input type="checkbox" name="autorizado" ${t.autorizado ? 'checked' : ''}>La persona autorizó publicarlo</label><label><input type="checkbox" name="publicado" ${t.publicado ? 'checked' : ''}>Publicar en la página</label></div>
    <p class="msg" id="tmsg"></p><div class="mfoot">${isNew ? '' : '<button type="button" class="btn danger" id="tdel">Eliminar</button>'}<button type="button" class="btn" id="tcancel">Cancelar</button><button class="btn pri">Guardar</button></div></form>`;
  $('#tcancel').onclick = closeModal;
  if (!isNew) $('#tdel').onclick = async () => { if (!confirm('¿Eliminar este testimonio?')) return; const { error } = await A.sb.from('testimonios').delete().eq('id', t.id); if (error) return alert(error.message); closeModal(); toast('Eliminado'); loadTest(); };
  $('#tf').onsubmit = async e => { e.preventDefault(); const f = e.target;
    if (!f.nombre.value.trim() || !f.texto.value.trim()) { $('#tmsg').className = 'msg err'; $('#tmsg').textContent = 'Escribe el nombre y el testimonio.'; return; }
    if (f.publicado.checked && !f.autorizado.checked) { $('#tmsg').className = 'msg err'; $('#tmsg').textContent = 'Para publicarlo, la persona debe haberlo autorizado.'; return; }
    const d = { nombre: f.nombre.value.trim(), ciudad: f.ciudad.value.trim(), tipo: f.tipo.value, texto: f.texto.value.trim(), autorizado: f.autorizado.checked, publicado: f.publicado.checked };
    const { error } = isNew ? await A.sb.from('testimonios').insert(d) : await A.sb.from('testimonios').update(d).eq('id', t.id);
    if (error) { $('#tmsg').className = 'msg err'; $('#tmsg').textContent = error.message; return; }
    closeModal(); toast('Testimonio guardado'); loadTest(); };
  openModal();
}

/* ---------- Pedidos ---------- */
const PEST = { nuevo: ['Nuevo', 'wait'], confirmado: ['Confirmado', 'wait'], pagado: ['Pagado', 'ok'], despachado: ['Despachado', 'ok'], entregado: ['Entregado', 'ok'], cancelado: ['Cancelado', 'no'] };
async function loadPed() {
  const { data, error } = await A.sb.from('pedidos').select('*').order('creado', { ascending: false }).limit(300);
  const P = $('#p-ped'); if (error) { P.innerHTML = `<div class="empty">No se pudieron leer los pedidos: ${esc(error.message)}<br>¿Ya corriste la versión más reciente de <code>supabase/admin.sql</code>?</div>`; return; }
  A.ped = data || []; $('#pedN').textContent = A.ped.filter(p => p.estado === 'nuevo').length || '';
  const filtro = A.pedF || 'activos';
  const vis = A.ped.filter(p => filtro === 'todos' || (filtro === 'activos' ? !['entregado', 'cancelado'].includes(p.estado) : p.estado === filtro));
  P.innerHTML = `<div class="bar"><h2>Pedidos de protocolo</h2><select id="pedF" style="width:auto">${[['activos', 'Pendientes'], ['todos', 'Todos'], ...Object.entries(PEST).map(([k, v]) => [k, v[0]])].map(([k, t]) => `<option value="${k}" ${k === filtro ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <p class="help">Cada vez que un cliente toca «Solicitar protocolo por WhatsApp», el pedido queda guardado aquí. Actualiza su estado y agrega la guía cuando lo despaches.</p>` +
  (vis.length ? `<div class="list">${vis.map(p => { const e = PEST[p.estado] || PEST.nuevo; const tel = String(p.celular || '').replace(/\D/g, ''); const wa = tel ? 'https://wa.me/' + (tel.length === 10 ? '57' + tel : tel) : '' + (tel && p.guia ? '?text=' + encodeURIComponent(`Hola${p.nombre ? ' ' + String(p.nombre).split(' ')[0] : ''}, tu pedido de Zynthera Labs ya fue despachado con Inter Rapidísimo 📦\nNúmero de guía: ${p.guia}\nRastréalo aquí: https://siguetuenvio.interrapidisimo.com/\n(también desde zyntheraperformance.com, en «Rastrear mi pedido»)`) : '');
    return `<div class="row" style="align-items:flex-start"><div class="info"><b>#${p.id} · ${esc(p.nombre)} · ${cop(p.total)}</b><small>${new Date(p.creado).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })} · ${esc(p.ciudad || '')}</small>
      <small style="display:block;color:var(--ink);margin-top:4px">${(p.items || []).map(i => `${i.cantidad} × ${esc(i.nombre)}`).join('<br>')}</small>
      <small style="display:block;margin-top:4px">${esc(p.direccion || '')} · ${esc(p.celular || '')} · ${esc(p.correo || '')}</small>${p.notas ? `<small style="display:block">Notas: ${esc(p.notas)}</small>` : ''}${p.guia ? `<small style="display:block;color:var(--gold2)">Guía: ${esc(p.guia)}</small>` : ''}</div>
      <span class="pill ${e[1]}">${e[0]}</span><div class="acts">${wa ? `<a class="btn sm" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<select data-pest="${p.id}" style="min-height:34px;width:auto">${Object.entries(PEST).map(([k, v]) => `<option value="${k}" ${k === p.estado ? 'selected' : ''}>${v[0]}</option>`).join('')}</select><button class="btn sm" data-pguia="${p.id}">${p.guia ? 'Cambiar guía' : 'Agregar guía'}</button></div></div>`; }).join('')}</div>` : '<div class="empty">No hay pedidos en esta vista.</div>');
  $('#pedF').onchange = e => { A.pedF = e.target.value; loadPed(); };
  $$('[data-pest]', P).forEach(s => s.onchange = async () => { const { error } = await A.sb.from('pedidos').update({ estado: s.value }).eq('id', s.dataset.pest); if (error) return alert(error.message); toast('Estado actualizado'); loadPed(); });
  $$('[data-pguia]', P).forEach(b => b.onclick = async () => { const p = A.ped.find(x => String(x.id) === b.dataset.pguia); const g = prompt('Número de guía de Inter Rapidísimo (u otra transportadora):', p.guia || ''); if (g === null) return; const upd = { guia: g.trim() || null }; if (g.trim() && ['nuevo', 'confirmado', 'pagado'].includes(p.estado)) upd.estado = 'despachado'; const { error } = await A.sb.from('pedidos').update(upd).eq('id', p.id); if (error) return alert(error.message); toast('Guía guardada'); loadPed(); });
}

/* ---------- COA ---------- */
async function loadCoa() {
  const { data, error } = await A.sb.from('coas').select('*').order('creado', { ascending: false });
  const P = $('#p-coa'); if (error) { P.innerHTML = `<div class="empty">No se pudo leer la biblioteca de COA: ${esc(error.message)}<br>¿Ya corriste la versión más reciente de <code>supabase/admin.sql</code>?</div>`; return; }
  A.coa = data || [];
  P.innerHTML = `<div class="bar"><h2>Biblioteca de COA</h2><button class="btn gold" id="cNew">+ Subir COA</button></div><p class="help">Los COA publicados aparecen en la ficha de cada producto y en la sección Calidad, para que el cliente los descargue.</p>` +
    (A.coa.length ? `<div class="list">${A.coa.map(c => `<div class="row ${c.publicado ? '' : 'off'}"><div class="info"><b>${esc(c.producto || c.producto_id)}${c.lote ? ' · Lote ' + esc(c.lote) : ''}</b><small>${esc([c.laboratorio, c.pureza ? 'Pureza ' + c.pureza : '', c.fecha_analisis].filter(Boolean).join(' · '))}</small></div><span class="pill ${c.publicado ? 'ok' : 'wait'}">${c.publicado ? 'Publicado' : 'Oculto'}</span><div class="acts"><a class="btn sm" href="${esc(c.archivo_url)}" target="_blank" rel="noopener">Ver</a><button class="btn sm" data-cpub="${c.id}">${c.publicado ? 'Ocultar' : 'Publicar'}</button><button class="btn sm danger" data-cdel="${c.id}">Eliminar</button></div></div>`).join('')}</div>` : '<div class="empty">Aún no hay COA. Sube el primero.</div>');
  $('#cNew').onclick = newCoa;
  $$('[data-cpub]', P).forEach(b => b.onclick = async () => { const c = A.coa.find(x => String(x.id) === b.dataset.cpub); const { error } = await A.sb.from('coas').update({ publicado: !c.publicado }).eq('id', c.id); if (error) return alert(error.message); toast('Actualizado'); loadCoa(); });
  $$('[data-cdel]', P).forEach(b => b.onclick = async () => { if (!confirm('¿Eliminar este COA? No se puede deshacer.')) return; const { error } = await A.sb.from('coas').delete().eq('id', b.dataset.cdel); if (error) return alert(error.message); toast('Eliminado'); loadCoa(); });
}
function newCoa() {
  const prods = (A.cat.length ? A.cat.map(r => r.datos) : A.base.productos).filter(g => !g.accesorio);
  $('#mbody').innerHTML = `<h2 id="mTitle">Subir COA</h2><form id="cf">
    <label>Producto<select name="prod">${prods.map(g => `<option value="${esc(g.id)}">${esc(g.nombre)}</option>`).join('')}</select></label>
    <div class="grid2"><label>Presentación (opcional)<input name="pres" placeholder="Ej: 10 mg"></label><label>Número de lote<input name="lote" placeholder="Ej: MBOP4771"></label>
    <label>Laboratorio<input name="lab" list="labsL" placeholder="Janoshik Analytical"><datalist id="labsL">${(C.laboratorios || []).map(l => `<option value="${esc(l)}">`).join('')}</datalist></label><label>Fecha del análisis<input name="fecha" type="date"></label>
    <label>Pureza HPLC<input name="pureza" placeholder="99,52 %"></label></div>
    <label>Archivo del certificado (PDF o imagen)<input name="file" type="file" accept="application/pdf,image/*" required></label>
    <div class="checks"><label><input type="checkbox" name="pub" checked>Publicar en la página</label></div>
    <p class="msg" id="cmsg"></p><div class="mfoot"><button type="button" class="btn" id="ccancel">Cancelar</button><button class="btn pri">Subir</button></div></form>`;
  $('#ccancel').onclick = closeModal;
  $('#cf').onsubmit = async e => { e.preventDefault(); const f = e.target, m = $('#cmsg'), file = f.file.files[0];
    if (!file) { m.className = 'msg err'; m.textContent = 'Elige el archivo del certificado.'; return; }
    if (file.size > 15e6) { m.className = 'msg err'; m.textContent = 'El archivo pesa más de 15 MB.'; return; }
    m.className = 'msg'; m.textContent = 'Subiendo…';
    const g = prods.find(x => x.id === f.prod.value); const ext = (file.name.split('.').pop() || 'pdf').toLowerCase();
    const path = `${g.id}/${slug(f.lote.value || 'lote')}-${Date.now()}.${ext}`;
    const up = await A.sb.storage.from('coa').upload(path, file, { contentType: file.type || 'application/pdf' });
    if (up.error) { m.className = 'msg err'; m.textContent = 'No se pudo subir: ' + up.error.message; return; }
    const url = A.sb.storage.from('coa').getPublicUrl(path).data.publicUrl;
    const { error } = await A.sb.from('coas').insert({ producto_id: g.id, producto: g.nombre + (f.pres.value.trim() ? ' ' + f.pres.value.trim() : ''), lote: f.lote.value.trim() || null, laboratorio: f.lab.value.trim() || null, fecha_analisis: f.fecha.value || null, pureza: f.pureza.value.trim() || null, archivo_url: url, publicado: f.pub.checked });
    if (error) { m.className = 'msg err'; m.textContent = error.message; return; }
    closeModal(); toast('COA subido'); loadCoa(); };
  openModal();
}

start();

/* ---------- Visitas ---------- */
const VNOM = { inicio: 'Inicio', catalogo: 'Catálogo', comprar: 'Cómo comprar', calidad: 'Calidad', nosotros: 'Nosotros', envios: 'Envíos', distribuidores: 'Distribuidores y mayoristas', faq: 'Preguntas' };
const noMedir = () => { try { return localStorage.getItem('zyn-nomedir') === '1'; } catch (x) { return false; } };
async function loadVis() {
  const P = $('#p-vis'), dias = A.visD || 30;
  const desde = new Date(Date.now() - dias * 864e5).toISOString();
  P.innerHTML = '<div class="empty">Cargando visitas…</div>';
  let rows = [], from = 0;
  while (true) {
    const { data, error } = await A.sb.from('visitas').select('creado,sesion,evento,detalle,pais,origen,dispositivo').gte('creado', desde).order('creado', { ascending: false }).range(from, from + 999);
    if (error) { P.innerHTML = `<div class="empty">No se pudieron leer las visitas: ${esc(error.message)}<br>¿Ya corriste la versión más reciente de <code>supabase/admin.sql</code>?</div>`; return; }
    rows = rows.concat(data || []); if (!data || data.length < 1000 || rows.length >= 20000) break; from += 1000;
  }
  const ses = new Set(rows.map(r => r.sesion)), ev = e => rows.filter(r => r.evento === e);
  const conWa = new Set(ev('whatsapp').map(r => r.sesion)).size;
  const cuenta = (list, key, uniq) => { const m = {}; list.forEach(r => { const k = key(r) || 'Sin dato'; if (uniq) (m[k] = m[k] || new Set()).add(r.sesion); else m[k] = (m[k] || 0) + 1; }); return Object.entries(m).map(([k, v]) => [k, uniq ? v.size : v]).sort((a, b) => b[1] - a[1]); };
  const barras = (t, list, n = 10) => { const top = list.slice(0, n), max = Math.max(1, ...top.map(x => x[1])); return `<div class="card vbox"><h3>${t}</h3>${top.length ? top.map(([k, v]) => `<div class="vrow"><span>${esc(k)}</span><b>${v}</b><i style="width:${Math.round(v / max * 100)}%"></i></div>`).join('') : '<p class="mut">Sin datos todavía.</p>'}</div>`; };
  const porDia = {}; for (let i = dias - 1; i >= 0; i--) porDia[new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })] = new Set();
  rows.forEach(r => { const d = new Date(r.creado).toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }); if (porDia[d]) porDia[d].add(r.sesion); });
  const dv = Object.entries(porDia), dmax = Math.max(1, ...dv.map(x => x[1].size));
  const kpi = (n, t) => `<div class="kpi"><b>${typeof n === 'number' ? n.toLocaleString('es-CO') : n}</b><span>${t}</span></div>`;
  P.innerHTML = `<div class="bar"><h2>Visitas</h2><select id="visD" style="width:auto">${[[7, 'Últimos 7 días'], [30, 'Últimos 30 días'], [90, 'Últimos 90 días']].map(([k, t]) => `<option value="${k}" ${k === dias ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <p class="help">Solo tú ves esta información. No usa cookies ni guarda datos personales: cada visitante es una sesión anónima. El país es aproximado (por la zona horaria del dispositivo).</p>
  <div class="kpis">${kpi(ses.size, 'Visitantes')}${kpi(ev('producto').length, 'Fichas de producto abiertas')}${kpi(ev('carrito').length, 'Productos agregados al protocolo')}${kpi(ev('whatsapp').length, 'Clics en WhatsApp')}${kpi(ev('pedido').length, 'Pedidos enviados')}${kpi((ses.size ? Math.round(conWa / ses.size * 100) : 0) + ' %', 'Visitantes que escribieron por WhatsApp')}</div>
  <div class="card vbox"><h3>Visitantes por día</h3><div class="vdias">${dv.map(([d, v]) => `<i title="${d}: ${v.size}" style="height:${Math.max(2, Math.round(v.size / dmax * 100))}%"></i>`).join('')}</div><div class="vdl"><span>${dv[0][0]}</span><span>${dv[dv.length - 1][0]}</span></div></div>
  <div class="vgrid">${barras('Productos más vistos', cuenta(ev('producto'), r => r.detalle))}${barras('Más agregados al protocolo', cuenta(ev('carrito'), r => r.detalle))}${barras('Países (visitantes)', cuenta(rows, r => r.pais, true))}${barras('De dónde llegan', cuenta(rows, r => r.origen, true))}${barras('Secciones visitadas', cuenta(ev('vista'), r => VNOM[r.detalle] || r.detalle))}${barras('Dispositivo', cuenta(rows, r => r.dispositivo, true))}</div>
  <div class="card" style="margin-top:14px"><label style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="noMedir" ${noMedir() ? 'checked' : ''} style="width:auto"> No contar mis propias visitas en este dispositivo</label><p class="help" style="margin:6px 0 0">Actívalo en tu celular y en tu computador para que tus visitas no se mezclen con las de los clientes.</p></div>`;
  $('#visD').onchange = e => { A.visD = Number(e.target.value); loadVis(); };
  $('#noMedir').onchange = e => { try { e.target.checked ? localStorage.setItem('zyn-nomedir', '1') : localStorage.removeItem('zyn-nomedir'); } catch (x) {} toast(e.target.checked ? 'Tus visitas ya no se cuentan en este dispositivo' : 'Tus visitas se vuelven a contar'); };
}
