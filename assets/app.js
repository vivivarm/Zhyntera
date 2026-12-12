/* Zynthera Labs — lógica del sitio */
(() => {
'use strict';
const C = window.ZYN_CONFIG || {};
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = new Intl.NumberFormat('es-CO', {style:'currency', currency:'COP', maximumFractionDigits:0});
const cop = n => fmt.format(Number(n) || 0);
const tel = () => { try { return String(C.whatsappCod ? atob(C.whatsappCod) : (C.whatsapp || '')).replace(/\D/g, ''); } catch (e) { return ''; } };
const waLink = msg => tel() ? `https://wa.me/${tel()}?text=${encodeURIComponent(msg)}` : '';
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
let toastT;
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); };

const S = { prods: [], grupos: [], secciones: [], objetivos: [], obj: '', sel: {}, niveles: {}, cat: 'Todas', ev: 0, q: '', cart: {}, sb: null, session: null, dist: null, dprices: {}, dcart: {} };
try { S.cart = JSON.parse(localStorage.getItem('zyn-cart') || '{}') || {}; } catch (e) { S.cart = {}; }
const saveCart = () => { try { localStorage.setItem('zyn-cart', JSON.stringify(S.cart)); } catch (e) {} };
try { S.cli = JSON.parse(localStorage.getItem('zyn-cli') || 'null') || undefined; } catch (e) {}
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const fechaCorta = iso => { try { return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long' }); } catch (e) { return ''; } };
const byId = id => S.prods.find(p => p.id === id) || (S.grupos.find(g => g.id === id) || {}).items?.[0];
const grp = id => S.grupos.find(g => g.id === id);
const curItem = g => g.items.find(i => i.id === S.sel[g.id]) || g.items[0];
const objName = k => (S.objetivos.find(o => o[0] === k) || [k, k])[1];
const SECIC = { flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>', bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>', dna: '<path d="M7 3c0 6 10 6 10 12s-10 6-10 6M17 3c0 6-10 6-10 12M8 7h8M8 17h8"/>', brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>', tool: '<path d="M14 6a4 4 0 0 0 5 5l-9 9a2 2 0 0 1-3-3l9-9a4 4 0 0 1-2-2z"/>' };
const dots = n => `<span class="dots" aria-hidden="true">${[1,2,3,4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
const evTag = n => n && S.niveles[n] ? `<span class="ev">${dots(n)}${esc(S.niveles[n][0])}</span>` : '';

/* ---------------- Catálogo ---------------- */
function renderFilters() {
  const cats = ['Todas', ...S.secciones.map(s => s.nombre)];
  if ($('#cats')) $('#cats').innerHTML = cats.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${c === S.cat}">${esc(c)}</button>`).join('');
  $('#evs').innerHTML = [0,4,3,2,1].map(n => `<button class="chip ev" data-ev="${n}" aria-pressed="${n === S.ev}">${n ? dots(n) + esc(S.niveles[n][0]) : 'Toda la evidencia'}</button>`).join('');
  const sel = $('#goalSel'); if (sel && !sel.options.length) sel.innerHTML = '<option value="">Selecciona tu objetivo…</option>' + S.objetivos.map(([k, t, e]) => `<option value="${esc(k)}">${e} ${esc(t)}</option>`).join('');
  if (sel) sel.value = S.obj;
}
function addCtl(p) {
  if (!p.disponible) return `<button class="btn" disabled>Agotado</button>`;
  const c = S.cart[p.id] || 0;
  if (c) return `<div class="qty"><button data-act="dec" data-id="${esc(p.id)}" aria-label="Quitar uno">−</button><span>${c}</span><button data-act="inc" data-id="${esc(p.id)}" aria-label="Agregar uno">+</button></div>`;
  return `<button class="btn pri" data-act="inc" data-id="${esc(p.id)}">${p.accesorio ? 'Agregar' : 'Al protocolo'}</button>`;
}
const conAgua = g => !g.accesorio && !['lipo-c', 'kit-ghk-cu'].includes(g.padre || g.id);
const AGUA = '<div class="freewater"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z" fill="currentColor"/></svg><span><b>Incluye agua bacteriostática gratis</b></span></div>';
const priceHtml = p => p.precio ? `<span class="price">${cop(p.precio)}</span>` : `<span class="price ask">Consultar precio</span>`;
const mgOf = g => { if (g.mg) return g.mg; const pr = g.presentacion || ''; const m = pr.match(/\d+(?:[.,]\d+)?\s?mg\b(?:\s*\([^)]*\))?/i) || pr.match(/\d+(?:[.,]\d+)?\s?ml\b/i); return m ? m[0] : ''; };
const doseChips = (g, it) => g.accesorio ? '' : `<div class="avail"><span>${g.items.length > 1 ? 'Presentaciones disponibles' : 'Presentación disponible'}</span><div class="doses" role="group" aria-label="Presentaciones disponibles">${g.items.length > 1 ? g.items.map(x => `<button class="dose" data-var="${esc(x.id)}" data-grp="${esc(g.id)}" aria-pressed="${x.id === it.id}">${esc(x.dosis)}</button>`).join('') : `<span class="dose static">${esc(mgOf(g) || 'Consultar mg')}</span>`}</div></div>`;
function card(g) {
  const p = curItem(g);
  return `<article class="pc reveal"><button class="pic" data-open="${esc(p.id)}" aria-label="Ver ficha de ${esc(p.nombre)}"><img src="${esc(p.img)}" alt="${esc(p.nombre)} — foto del vial" loading="lazy"><span class="stock ${p.disponible ? '' : 'out'}">${p.disponible ? 'Disponible' : 'Agotado'}</span></button>
  <div class="pb"><h3>${esc(g.nombre)}</h3><div class="pres">${esc(g.items.length > 1 ? p.dosis + ' · ' + g.presentacion : g.presentacion)}</div>${doseChips(g, p)}${evTag(g.evidencia)}
  ${(g.objetivos || []).length ? `<div class="otags">${g.objetivos.map(o => `<span>${esc(objName(o))}</span>`).join('')}</div>` : ''}
  <p class="que">${esc(g.que)}</p>
  ${conAgua(g) ? AGUA : ''}<div class="prow">${priceHtml(p)}</div>
  <div class="acts"><button class="btn" data-open="${esc(p.id)}">Ver ficha</button>${addCtl(p)}</div></div></article>`;
}
function renderGrid() {
  const q = S.q.trim().toLowerCase();
  const ok = g => (S.cat === 'Todas' || g.categoria === S.cat) && (!S.ev || g.evidencia === S.ev) && (!S.obj || (g.objetivos || []).includes(S.obj)) &&
    (!q || [g.nombre, g.categoria, g.presentacion, g.que, ...(g.estudiado || []), ...(g.objetivos || []).map(objName), ...g.items.map(i => i.dosis || '')].join(' ').toLowerCase().includes(q));
  const list = S.grupos.filter(ok);
  const ob = $('#goalInfo');
  if (S.obj) { const w = waLink(`Hola, mi objetivo es: ${objName(S.obj)}. Quiero asesoría para armar mi protocolo personalizado.`);
    ob.hidden = false; ob.innerHTML = `<div><b>${list.length} ${list.length === 1 ? 'producto estudiado' : 'productos estudiados'} para: ${esc(objName(S.obj))}</b><span>Tu protocolo no se arma solo con el objetivo: parte de un análisis inicial clínico y del concepto de nuestro equipo. La dosis se personaliza según tu objetivo, tu estado de salud y tu estilo de vida.</span></div>${w ? `<a class="btn wa" href="${esc(w)}" target="_blank" rel="noopener">Quiero asesoría para este objetivo</a>` : ''}<button class="btn" data-obj="">Ver todo</button>`; }
  else ob.hidden = true;
  if (!list.length) { $('#grid').innerHTML = `<div class="empty">No encontramos productos con ese filtro. Prueba otra búsqueda o pregúntale a Zyn, nuestro asistente.</div>`; return; }
  const filtering = !!(S.obj || q || S.ev);
  S.open = S.open || new Set();
  $('#grid').innerHTML = S.secciones.map((s, i) => { const gs = list.filter(g => g.categoria === s.nombre); if (!gs.length) return '';
    const open = filtering || S.open.has(s.nombre); const sid = 'sec' + i;
    const thumbs = gs.slice(0, 4).map(g => `<img src="${esc(curItem(g).img)}" alt="" loading="lazy">`).join('');
    return `<section class="secblk ${open ? 'open' : ''}" aria-label="${esc(s.nombre)}"><button class="sechead" data-sec="${esc(s.nombre)}" aria-expanded="${open}" aria-controls="${sid}"><span class="secic"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${SECIC[s.ic] || ''}</svg></span><span class="sect"><b>${esc(s.nombre)}</b><small>${esc(s.sub)}</small></span><span class="secthumbs" aria-hidden="true">${thumbs}</span><span class="secn">${gs.length} ${gs.length === 1 ? 'producto' : 'productos'}</span><span class="chev" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></button><div class="secbody" id="${sid}" ${open ? '' : 'hidden'}><div class="grid">${open ? gs.map(card).join('') : ''}</div></div></section>`; }).join('');
  observe();
}
function renderAll() { renderFilters(); renderGrid(); renderCart(); }

/* ---------------- Ficha ---------------- */
function openSheet(id) {
  const p = byId(id); if (!p) return; id = p.id; const g = grp(p.padre);
  $('#sbox').innerHTML = `<div class="shero"><button class="iconbtn sclose" data-act="closesheet" aria-label="Cerrar ficha">✕</button>
    <div class="simgs"><img id="simg" src="${esc(p.img)}" alt="${esc(p.nombre)}">${(p.galeria || []).length ? `<div class="sthumbs">${p.galeria.map((gi, k) => `<button data-act="simg" data-src="${esc(gi.img)}" aria-pressed="${k === 0}"><img src="${esc(gi.img)}" alt=""><span>${esc(gi.txt)}</span></button>`).join('')}</div>` : ''}</div>
    <div><span class="tag" style="position:static">${esc(p.categoria)}</span><h2 style="margin-top:12px">${esc(g.nombre)}</h2>
    <p class="pres" style="margin:8px 0 12px">${esc(g.items.length > 1 ? p.dosis + ' · ' + g.presentacion : g.presentacion)}</p>${doseChips(g, p).replace(/data-var/g, 'data-svar')}${evTag(p.evidencia)}
    <div class="prow" style="margin:16px 0 14px">${priceHtml(p)}${p.precioKit ? `<span class="kit" style="color:#55665D">Kit x10 ${cop(p.precioKit)}</span>` : ''}</div>
    <div style="display:grid">${addCtl(p)}</div><button class="btn sm sharebtn" data-act="share" data-pid="${esc(g.id || p.padre || p.id)}" data-pn="${esc(g.nombre || p.nombre)}"><svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v12M7 8l5-5 5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Compartir este producto</button></div></div>
    <div class="sbody">
      ${conAgua(p) ? AGUA : ''}
      <div class="sec"><h3>QUÉ ES</h3><p>${esc(p.que)}</p>${p.nota ? `<p class="note" style="font-size:15px">${esc(p.nota)}</p>` : ''}</div>
      ${(p.objetivos || []).length ? `<div class="sec"><h3>OBJETIVOS EN ESTUDIO</h3><div class="otags">${p.objetivos.map(o => `<span>${esc(objName(o))}</span>`).join('')}</div></div>` : ''}
      ${(p.estudiado || []).length ? `<div class="sec"><h3>QUÉ SE HA ESTUDIADO</h3><ul class="goals">${(p.estudiado || []).map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
      ${p.dato ? `<div class="fact"><b class="grad">${esc(p.dato.valor)}</b>${esc(p.dato.texto)}</div>` : ''}
      ${p.accesorio ? '' : `<div class="sec"><h3>ESTADO REGULATORIO</h3><div class="status">${dots(p.evidencia)}<span>${esc(p.estado)}</span></div></div>`}
      ${p.accesorio ? '' : (() => { const cs = (S.coas || []).filter(c => c.producto_id === p.padre); return `<div class="sec"><h3>CERTIFICADOS DE ANÁLISIS (COA)</h3>${cs.length ? `<div class="gdl">${cs.map(coaRow).join('')}</div>` : ''}<p class="note" style="margin-top:10px;font-size:14px">${cs.length ? 'Cada certificado corresponde a un lote. ' : ''}¿Quieres el COA del lote de tu compra? <a href="#calidad" data-act="closesheet">Solicítalo aquí</a>.</p></div>`; })()}
      ${p.accesorio ? '' : `<div class="sec"><h3>GUÍAS CLÍNICAS PARA DESCARGAR</h3><div class="gdl">${[...(p.guias || []), ...(S.guiaGeneral ? [S.guiaGeneral] : [])].map(gd => `<a class="gdoc" href="${esc(gd.url)}" target="_blank" rel="noopener" download><span class="gpdf">PDF</span><span><b>${esc(gd.titulo)}</b><small>Información clínica · sin dosis</small></span><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`).join('')}</div><p class="note" style="margin-top:10px;font-size:14px">Las guías no incluyen dosis: tu protocolo lo define nuestro equipo tras tu análisis inicial.</p></div>`}
      ${(p.fuentes || []).length ? `<div class="sec"><h3>FUENTES</h3><ol class="src">${(p.fuentes || []).map(s => safeUrl(s.url) ? `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.titulo)}</a></li>` : '').join('')}</ol></div>` : ''}
      <p class="note">${esc(C.aviso)}</p>
    </div>`;
  $('#sheet').classList.add('on'); $('#sbox').scrollTop = 0; if (S.sheet !== id) track('producto', p.nombre); S.sheet = id;
  document.body.style.overflow = 'hidden';
  if (location.hash !== '#p-' + id) history.replaceState(null, '', '#p-' + id);
}
function closeSheet() {
  $('#sheet').classList.remove('on'); S.sheet = null; document.body.style.overflow = '';
  if (location.hash.startsWith('#p-')) history.replaceState(null, '', '#' + (curView === 'inicio' ? 'inicio' : curView === 'catalogo' ? 'catalogo' : (VIEWS[curView] || ['inicio'])[0]));
}

/* ---------------- Carrito ---------------- */
const lines = () => Object.entries(S.cart).map(([id, c]) => ({ p: byId(id), c })).filter(l => l.p && l.c > 0);
function pedidoTexto() {
  const ls = lines(), c = S.cli || {}, tot = ls.reduce((a, l) => a + l.c * (l.p.precio || 0), 0);
  const out = [`Hola ${C.marca || 'Zynthera'}, quiero iniciar un protocolo personalizado con:`, ''];
  ls.forEach(l => out.push(`• ${l.c} x ${l.p.nombre} (${l.p.presentacion})${l.p.precio ? ' — ' + cop(l.p.precio * l.c) : ''}`));
  out.push('', 'Cada vial con su agua bacteriostática, jeringas y toallitas con alcohol.', 'Quiero asesoría y acompañamiento para mi protocolo.', '', `Total estimado: ${cop(tot)}${ls.some(l => !l.p.precio) ? ' (+ productos por cotizar)' : ''}`);
  out.push('', 'Mis datos:'); if (c.nom) out.push(`Nombre: ${c.nom}`); if (c.ciu) out.push(`Ciudad: ${c.ciu}`); if (c.dir) out.push(`Dirección: ${c.dir}`); if (c.mail) out.push(`Correo: ${c.mail}`); if (c.cel) out.push(`Celular: ${c.cel}`); if (c.not) out.push(`Notas: ${c.not}`);
  return out.join('\n');
}
function renderCart() {
  const ls = lines(), n = ls.reduce((a, l) => a + l.c, 0), tot = ls.reduce((a, l) => a + l.c * (l.p.precio || 0), 0), c = S.cli || {};
  $('#cc').textContent = n;
  const wl = waLink(pedidoTexto());
  $('#cartBody').innerHTML = ls.length ? `${ls.map(l => `<div class="line"><img src="${esc(l.p.img)}" alt=""><div><b>${esc(l.p.nombre)}</b><div class="note">${l.p.precio ? cop(l.p.precio) : 'Por cotizar'}</div></div>
    <div class="qty"><button data-act="dec" data-id="${esc(l.p.id)}" aria-label="Quitar uno">−</button><span>${l.c}</span><button data-act="inc" data-id="${esc(l.p.id)}" aria-label="Agregar uno">+</button></div></div>`).join('')}
    <div class="tot"><span>Total estimado</span><span>${cop(tot)}</span></div>
    <p class="note">Tu protocolo incluye por cada vial su agua bacteriostática, jeringas y toallitas con alcohol, en caja Zynthera, con asesoría y acompañamiento. El costo del envío y la forma de pago se confirman por WhatsApp.</p>
    <p class="shipnote"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="18" r="1.8" fill="currentColor"/><circle cx="17" cy="18" r="1.8" fill="currentColor"/></svg><span>En la mayoría de ciudades de Colombia tu pedido llega <b>al día hábil siguiente</b>.</span></p>
    <h4 class="dt">Tus datos de envío</h4>
    <label>Nombre completo*<input id="cNom" value="${esc(c.nom || '')}" autocomplete="name" required></label>
    <label>Ciudad*<input id="cCiu" value="${esc(c.ciu || '')}" autocomplete="address-level2" required></label>
    <label>Dirección*<input id="cDir" value="${esc(c.dir || '')}" autocomplete="street-address" required></label>
    <label>Correo electrónico*<input id="cMail" type="email" value="${esc(c.mail || '')}" autocomplete="email" required></label>
    <label>Número celular*<input id="cCel" type="tel" value="${esc(c.cel || '')}" autocomplete="tel" inputmode="tel" required></label>
    <label>Notas<textarea id="cNot" placeholder="Indicaciones para la entrega, horario, etc.">${esc(c.not || '')}</textarea></label>
    <p class="formmsg" id="cMsg" role="status"></p>
    ${wl ? `<a class="btn wa big w" id="waLink" href="${esc(wl)}" target="_blank" rel="noopener">Solicitar protocolo por WhatsApp</a>` : `<p class="note">El WhatsApp de la tienda aún no está configurado. Copia tu solicitud y envíala a nuestro asesor.</p>`}
    <button class="btn w" data-act="copy">Copiar solicitud</button>
    <button class="btn w" data-act="vaciar" style="color:var(--bad)">Vaciar protocolo</button>`
    : `<div class="empty">Tu protocolo está vacío.<br>Elige productos desde el catálogo con el botón «Al protocolo».</div>${ultimoHtml()}`;
}
function ultimoHtml() {
  const u = lsGet('zyn-ultimo'); if (!u || !u.cart) return '';
  const it = Object.entries(u.cart).map(([id, c]) => [byId(id), c]).filter(([p, c]) => p && c > 0);
  if (!it.length) return '';
  return `<div class="repeat"><h4>Tu último pedido${u.fecha ? ' · ' + esc(fechaCorta(u.fecha)) : ''}</h4><ul>${it.map(([p, c]) => `<li>${c} × ${esc(p.nombre)}${p.disponible ? '' : ' <span class="note">(agotado)</span>'}</li>`).join('')}</ul><button class="btn pri w" data-act="repetir">Repetir mi último pedido</button></div>`;
}
const openCart = o => { if (o) renderCart(); $('#drawer').classList.toggle('open', o); $('#shade').classList.toggle('on', o); document.body.style.overflow = o ? 'hidden' : ''; };
function addToCart(id, d) {
  const p = byId(id); if (!p || (!p.disponible && d > 0)) return;
  const v = (S.cart[id] || 0) + d;
  if (d > 0) track('carrito', p.nombre);
  if (v <= 0) delete S.cart[id]; else S.cart[id] = v;
  saveCart(); renderGrid(); renderCart(); if (S.sheet) openSheet(S.sheet);
  if (d > 0) toast(`${p.nombre} agregado a tu protocolo`);
}

/* ---------------- Hero ---------------- */
function renderHero() {
  const pick = ['ghk-cu', 'retatrutide-20', 'glow'].map(byId).filter(Boolean);
  const hs = [270, 330, 270];
  $('#vials').innerHTML = pick.map((p, i) => `<button data-open="${esc(p.id)}" style="--h:${hs[i]}px;z-index:${[1,3,1][i]}" aria-label="Ver ficha de ${esc(p.nombre)}"><img src="${esc(p.img)}" alt=""></button>`).join('');
  $('#stN').textContent = S.grupos.length;
  const st = $('#stage'), v = $('#vials');
  if (matchMedia('(hover:hover)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    st.addEventListener('mousemove', e => { const r = st.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; v.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 10}deg)`; });
    st.addEventListener('mouseleave', () => v.style.transform = '');
  }
  const words = ['Protocolos 100 % personalizados', 'Envíos a Colombia y al exterior', 'Pureza HPLC 99 % garantizada', 'COA del lote que compras, verificable en el laboratorio', 'Protocolos con acompañamiento completo', 'Fichas con fuentes científicas', 'Envíos a toda Colombia con Inter Rapidísimo', 'Personal certificado en péptidos', 'Acompañamiento en todo tu proceso', 'Programa de distribuidores y mayoristas', 'Medidor de evidencia en cada producto'];
  $('#mtrack').innerHTML = [...words, ...words].map(w => `<span>${esc(w)}</span>`).join('');
  $('#legend').innerHTML = [4,3,2,1].map(n => `<div class="lg reveal"><span class="n">0${n}</span>${dots(n)}<h3>${esc(S.niveles[n][0])}</h3><p>${esc(S.niveles[n][1])}</p></div>`).join('');
}

/* ---------------- FAQ y pie ---------------- */
const FAQ = [
  ['¿Cómo funciona un protocolo?', 'Eliges los productos con el botón «Al protocolo» y nos envías la solicitud por WhatsApp. Un asesor revisa tu caso, diseña tu protocolo personalizado y te acompaña hasta alcanzar tus objetivos.'],
  ['¿Qué incluye la caja del protocolo?', 'Cada vial de producto (polvo liofilizado) viene con su vial de agua bacteriostática, jeringas y toallitas con alcohol, en caja Zynthera.'],
  ['¿Cuál es la diferencia con la compra al por mayor?', 'El protocolo es para clientes finales e incluye caja, accesorios y acompañamiento. La compra al por mayor es para distribuidores y mayoristas: solo los viales, en cajas de 10, con precios especiales en la zona de distribuidores y mayoristas.'],
  ['¿A dónde envían?', 'Despachamos a toda Colombia con Inter Rapidísimo, que tiene cobertura en más de 1.100 municipios, y también hacemos envíos al exterior, en especial a Latinoamérica. Te compartimos la guía para que rastrees tu envío.'],
  ['¿Cuánto tarda en llegar mi pedido?', 'En la mayoría de ciudades de Colombia tu protocolo llega al día hábil siguiente al despacho. Los pedidos al por mayor llegan en máximo 2 a 3 días hábiles. Los envíos internacionales dependen del país de destino.'],
  ['¿Hacen envíos internacionales?', 'Sí. Escríbenos con tu país y tu pedido y te confirmamos la transportadora, el costo, los tiempos y la forma de pago. Cada país tiene sus propias normas de importación: verifica que el producto pueda ingresar al tuyo antes de comprar.'],
  ['¿Qué significa el medidor de evidencia?', 'Indica qué tan probado está cada producto en personas: desde evidencia limitada (estudios en animales o laboratorio) hasta aprobado (principio activo aprobado por una agencia sanitaria para una indicación específica).'],
  ['¿Me acompañan durante el proceso?', 'Sí. Nuestro personal está certificado en el uso de péptidos y te acompaña durante todo el proceso, en cada tratamiento y en cada protocolo.'],
  ['¿Por qué no publican dosis?', 'Porque no existen dosis estándar: cada cuerpo es distinto. Cada protocolo parte de un análisis inicial clínico, y la dosis es completamente personalizada según tu objetivo, tu estado de salud y tu estilo de vida (rutina, actividad física, alimentación y descanso), con el concepto profesional de nuestro equipo.'],
  ['¿Cómo me vuelvo distribuidor o mayorista?', 'Diligencia la solicitud de distribuidor o mayorista. Revisamos tu información y, si es aprobada, te damos acceso a la zona de distribuidores y mayoristas con precios especiales.'],
  ['¿Puedo ver el certificado de análisis de mi producto?', 'Sí. Compartimos el certificado de análisis (COA) del mismo lote que compras, emitido por un laboratorio independiente, con la pureza y el número de lote. Puedes verificarlo en la web del laboratorio. Solicítalo en la sección Calidad con el producto, la fecha de tu compra y tu correo.'],
  ['¿Por qué los viales llegan en polvo y no listos para usar?', 'Los péptidos se despachan liofilizados (en polvo), su forma más estable, que no requiere cadena de frío durante el envío. Así ves la calidad y el color del polvo, y te acompañamos en el proceso de reconstitución.'],
  ['¿Los miligramos del vial son la dosis?', 'No. Los mg indican la cantidad de péptido que contiene el vial, no la dosis ni el volumen de líquido. La forma de uso la define nuestro equipo según tu análisis inicial clínico.'],
  ['¿Qué es una mezcla, como CJC-1295 + Ipamorelin o Glow?', 'Es un vial que combina dos o más péptidos. En la ficha verás la cantidad total y los componentes; las proporciones no siempre son iguales entre ellos.'],
  ['¿Puedo pedir documentación antes de comprar?', 'Sí. Puedes solicitar el COA antes de tu compra; siempre corresponde al mismo lote del producto que recibes.'],
  ['¿Cómo debo guardar mis viales?', 'En polvo (liofilizados) guárdalos en un lugar fresco, seco y protegido de la luz. Una vez reconstituidos, tu asesor te indica cómo conservarlos.'],
  ['¿Qué medios de pago aceptan?', 'Transferencia bancaria, consignación y tarjetas débito o crédito. Tu asesor te confirma los datos al cerrar tu pedido.'],
  ['¿Qué pasa si mi producto llega dañado o equivocado?', 'Escríbenos con tu número de pedido, conserva el empaque y envíanos fotos del producto, la etiqueta y la caja. Revisamos tu caso de inmediato.'],
  ['¿La información reemplaza una consulta?', 'No. Las fichas son educativas y se basan en fuentes científicas públicas. Siempre consulta a un profesional de la salud.']
];
function renderFaq() {
  $('#faqList').innerHTML = FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  $('#lema').textContent = C.lema || '';
  $('#legal').textContent = `© ${new Date().getFullYear()} ${C.marca || 'Zynthera Labs'}, una línea de negocio de Zynthera Performance. ${C.aviso || ''}`;
  const fc = $('#fContact'); let h = '<h4>Contacto</h4>';
  if (tel()) h += `<a href="${esc(waLink('Hola, quiero información de Zynthera'))}" target="_blank" rel="noopener">Escríbenos por WhatsApp</a>`;
  if (C.ciudad) h += `<span>${esc(C.ciudad)}</span>`;
  if (C.correo) h += `<a href="mailto:${esc(C.correo)}">${esc(C.correo)}</a>`;
  [['Instagram', C.instagram], ['Facebook', C.facebook], ['TikTok', C.tiktok]].forEach(([n, u]) => { if (safeUrl(u)) h += `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`; });
  if (h === '<h4>Contacto</h4>') h += '<a href="#" data-chat="1">Escríbele a Zyn, nuestro asistente</a>';
  fc.innerHTML = h;
}

/* ---------------- Calidad / COA ---------------- */
function renderCalidad() {
  const ib = $('#intlBtn'); if (ib) { const l = waLink('Hola, quiero cotizar un envío internacional.\nPaís:\nCiudad:\nProductos:'); if (l) ib.href = l; else ib.hidden = true; }
  const fi = $('#coaForm [name=fecha]'); if (fi) fi.max = new Date().toISOString().slice(0, 10);
  const labs = C.laboratorios && C.laboratorios.length ? C.laboratorios : ['Janoshik Analytical'];
  $('#labs').innerHTML = labs.map(l => `<span>${esc(l)}</span>`).join('');
  $('#coaProd').innerHTML = S.grupos.filter(g => !g.accesorio).map(g => `<option>${esc(g.nombre)}</option>`).join('');
}
function submitCoa(e) {
  e.preventDefault();
  const f = e.target, m = $('#coaMsg'), fecha = f.fecha.value, correo = f.correo.value.trim();
  const okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  f.fecha.classList.toggle('invalid', !fecha); f.correo.classList.toggle('invalid', !okMail);
  if (!fecha || !okMail) { m.className = 'formmsg err'; m.textContent = !fecha ? 'Elige la fecha de tu compra.' : 'Escribe un correo válido.'; return; }
  const fd = new Date(fecha + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
  const l = waLink(`Hola ${C.marca}, quiero el certificado de análisis (COA) de mi producto.\nProducto: ${f.producto.value}\nFecha de compra: ${fd}\nCorreo: ${correo}`);
  m.className = 'formmsg ok';
  m.innerHTML = l ? `<a class="btn wa w" href="${esc(l)}" target="_blank" rel="noopener">Abrir WhatsApp con tu solicitud</a>` : 'Escríbenos por el asistente Zyn con la fecha de tu compra y tu correo.';
}

/* ---------------- Testimonios (solo reales, desde data/testimonios.json) ---------------- */
async function loadCoas() {
  if (!S.sb) return;
  try { const { data } = await S.sb.from('coas').select('producto_id,producto,lote,laboratorio,fecha_analisis,pureza,archivo_url').eq('publicado', true).order('fecha_analisis', { ascending: false, nullsFirst: false }); S.coas = data || []; renderCoaLib(); if (S.sheet) openSheet(S.sheet); } catch (e) {}
}
const coaRow = c => `<a class="gdoc" href="${esc(c.archivo_url)}" target="_blank" rel="noopener"><span class="gpdf">COA</span><span><b>${esc(c.producto || '')}${c.lote ? ' · Lote ' + esc(c.lote) : ''}</b><small>${esc([c.laboratorio, c.pureza ? 'Pureza ' + c.pureza : '', c.fecha_analisis ? new Date(c.fecha_analisis + 'T12:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }) : ''].filter(Boolean).join(' · '))}</small></span><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`;
function renderCoaLib() {
  const w = $('#coaLibWrap'); if (!w) return; const cs = S.coas || [];
  w.hidden = !cs.length; $('#coaLib').innerHTML = cs.slice(0, 12).map(coaRow).join('');
}
async function loadTestimoniosDb() {
  if (!S.sb) return;
  try { const { data } = await S.sb.from('testimonios').select('nombre,ciudad,tipo,texto').eq('publicado', true).eq('autorizado', true).order('creado', { ascending: false }); if (data && data.length) { S.testDb = data; renderTestimonios(); } } catch (e) {}
}
async function renderTestimonios() {
  let t = [];
  try { const r = await fetch('data/testimonios.json?v=' + Date.now()); t = (await r.json()).filter(x => x.autorizado); } catch (e) {}
  t = [...(S.testDb || []), ...t];
  const cta = `<div class="tcta"><div><h3>¿Ya trabajaste con nosotros?</h3><p class="note" style="margin-top:6px">Cuéntanos tu experiencia y, con tu autorización, la publicamos aquí.</p></div>${tel() ? `<a class="btn pri" href="${esc(waLink('Hola, quiero compartir mi experiencia con Zynthera'))}" target="_blank" rel="noopener">Compartir mi experiencia</a>` : ''}</div>`;
  $('#tgrid').innerHTML = t.map(x => `<figure class="tcard"><q>${esc(x.texto)}</q><figcaption class="who"><span class="av">${esc((x.nombre || '?').charAt(0))}</span><span><b>${esc(x.nombre)}</b>${esc([x.tipo, x.ciudad].filter(Boolean).join(' · '))}</span></figcaption></figure>`).join('') + cta;
}

/* ---------------- Formulario distribuidores ---------------- */
async function submitDist(e) {
  e.preventDefault();
  const f = e.target, msg = $('#distMsg'); msg.className = 'formmsg'; msg.textContent = '';
  let ok = true;
  $$('#distForm [required]').forEach(i => { const bad = i.type === 'checkbox' ? !i.checked : !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)); i.classList.toggle('invalid', bad); if (bad) ok = false; });
  if (!ok) { msg.classList.add('err'); msg.textContent = 'Revisa los campos marcados.'; return; }
  const d = Object.fromEntries(new FormData(f)); delete d.acepto; if (d.pais) { d.ciudad = `${d.ciudad.trim()}, ${d.pais}`; delete d.pais; }
  const extra = `Nivel: ${d.nivel} · Pedido inicial: ${d.inicial}${d.redes && d.redes.trim() ? ' · Redes/web: ' + d.redes.trim() : ''}`; d.mensaje = d.mensaje ? `${extra}\n${d.mensaje}` : extra; delete d.inicial; delete d.redes; delete d.nivel;
  const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Enviando…';
  let saved = false;
  if (S.sb) { try { const { error } = await S.sb.from('solicitudes_distribuidor').insert(d); saved = !error; if (error) console.error('Supabase:', error); } catch (x) { console.error(x); } }
  btn.disabled = false; btn.textContent = 'Enviar solicitud';
  const txt = `Hola, quiero ser distribuidor de ${C.marca}.\nNombre: ${d.nombre}\nEmpresa: ${d.empresa || '—'}\nCiudad: ${d.ciudad}\nCelular: ${d.telefono}\nCorreo: ${d.email}\nTipo: ${d.tipo}\nCompra mensual: ${d.volumen}\n${d.mensaje}`;
  const wl = waLink(txt);
  if (saved) { f.reset(); msg.classList.add('ok'); msg.innerHTML = `¡Gracias! Recibimos tu solicitud y te contactaremos pronto.${wl ? ` <a href="${esc(wl)}" target="_blank" rel="noopener">Avísanos también por WhatsApp</a>.` : ''}`; }
  else if (wl) { msg.classList.add('err'); msg.innerHTML = `No pudimos guardar tu solicitud en este momento. <a class="btn wa w" style="margin-top:10px" href="${esc(wl)}" target="_blank" rel="noopener">Enviarla por WhatsApp</a>`; }
  else { msg.classList.add('err'); msg.textContent = 'El formulario aún no está conectado. Escríbenos por el asistente Zyn.'; }
}

/* ---------------- Zona distribuidores ---------------- */
function renderZona() {
  const box = $('#zonaBox');
  if (!S.sb) {
    box.innerHTML = `<div class="zcard"><div><div class="lock">${lockSvg}</div><span class="eyebrow">Zona de distribuidores y mayoristas</span><h2>Tu espacio con precios especiales</h2>
    <p class="sub">Los distribuidores y mayoristas aprobados ingresan aquí para ver su lista de precios y enviar pedidos al por mayor.</p></div>
    <div class="card"><h3>Ingreso</h3><p class="note" style="margin:10px 0 16px">La zona de distribuidores y mayoristas se está configurando. Mientras tanto, solicita tu acceso con el formulario de distribuidores y mayoristas.</p>
    <a class="btn pri big w" href="#distribuidores">Solicitar acceso</a></div></div>`;
    return;
  }
  if (!S.session) {
    box.innerHTML = `<div class="zcard"><div><div class="lock">${lockSvg}</div><span class="eyebrow">Zona de distribuidores y mayoristas</span><h2>Tu espacio con precios especiales</h2>
    <p class="sub">Ingresa con el correo y la contraseña que te asignamos al aprobar tu solicitud.</p></div>
    <form class="card form" id="loginForm"><h3>Ingreso de distribuidores y mayoristas</h3>
    <label>Correo<input name="email" type="email" required autocomplete="username"></label>
    <label>Contraseña<input name="password" type="password" required autocomplete="current-password"></label>
    <button class="btn pri big w" type="submit">Ingresar</button>
    <button class="btn w" type="button" data-act="reset">Olvidé mi contraseña</button>
    <p class="formmsg" id="loginMsg" role="status"></p>
    <p class="note">¿Aún no eres distribuidor o mayorista? <a href="#distribuidores">Solicita tu acceso</a>.</p></form></div>`;
    return;
  }
  if (!S.dist) {
    box.innerHTML = `<div class="card"><h3>Tu cuenta está en revisión</h3><p class="note" style="margin:10px 0 16px">Ingresaste como ${esc(S.session.user.email)}, pero tu cuenta aún no está activa como distribuidor o mayorista. Te avisaremos cuando quede aprobada.</p><button class="btn" data-act="logout">Cerrar sesión</button></div>`;
    return;
  }
  const rows = S.prods.filter(p => S.dprices[p.id]);
  const kit = p => { const dp = S.dprices[p.id]; return Number(dp.precio_kit) || (Number(dp.precio_unidad) || 0) * 10; };
  const ls = rows.filter(p => (S.dcart[p.id] || 0) > 0), tot = ls.reduce((a, p) => a + S.dcart[p.id] * kit(p), 0), cajas = ls.reduce((a, p) => a + S.dcart[p.id], 0);
  const esD = S.dist.nivel === 'distribuidor', minC = esD ? MIN_DIST : 1, falta = cajas > 0 && cajas < minC;
  box.innerHTML = `<div class="zdash"><div class="zhead"><div><span class="eyebrow">Zona de distribuidores y mayoristas · Nivel ${esD ? 'Distribuidor' : 'Mayorista'}</span><h2>Hola, ${esc(S.dist.nombre || 'distribuidor')}</h2><p class="sub" style="margin-top:6px">${esc(S.dist.empresa || '')}${S.dist.ciudad ? ' · ' + esc(S.dist.ciudad) : ''}</p></div><button class="btn" data-act="logout">Cerrar sesión</button></div>
    ${!cajas && (lsGet('zyn-dult-' + (S.session?.user?.id || '')) || {}).cart ? `<div class="repeat z"><span>¿Quieres pedir lo mismo de la última vez${(lsGet('zyn-dult-' + S.session.user.id) || {}).fecha ? ' (' + esc(fechaCorta(lsGet('zyn-dult-' + S.session.user.id).fecha)) + ')' : ''}?</span><button class="btn pri" data-act="drepetir">Repetir mi último pedido</button></div>` : ''}
    <p class="znote">Tu nivel es <b>${esD ? 'Distribuidor' : 'Mayorista'}</b>: pedido mínimo de <b>${minC} ${minC === 1 ? 'caja' : 'cajas'} de 10 viales</b> (solo viales, sin accesorios). Elige cuántas cajas quieres de cada producto. Tus pedidos llegan en <b>máximo 2 a 3 días hábiles</b>.${esD ? '' : ` Con compras desde ${MIN_DIST} cajas por pedido puedes pasar al nivel Distribuidor, con mejores precios.`}</p>
    <div style="overflow-x:auto"><table class="ztable"><thead><tr><th>Producto</th><th class="n">Precio público</th><th class="n">Tu precio por vial</th><th class="n">Caja x10</th><th class="n">Cajas</th></tr></thead><tbody>
    ${rows.map(p => { const dp = S.dprices[p.id], u = Number(dp.precio_unidad) || 0, save = p.precio && u ? Math.round((1 - u / p.precio) * 100) : 0;
      return `<tr><td><img src="${esc(p.img)}" alt=""><b>${esc(p.nombre)}</b><div class="note">${esc(p.presentacion)}</div></td>
      <td class="n" data-l="Público:">${p.precio ? cop(p.precio) : '—'}</td><td class="n" data-l="Tu precio por vial:"><b>${u ? cop(u) : 'Consultar'}</b>${save > 0 ? `<span class="save">−${save}%</span>` : ''}</td>
      <td class="n" data-l="Caja x10:"><b>${kit(p) ? cop(kit(p)) : '—'}</b></td>
      <td class="n"><div class="qty"><button data-act="ddec" data-id="${esc(p.id)}" aria-label="Quitar una caja">−</button><span>${S.dcart[p.id] || 0}</span><button data-act="dinc" data-id="${esc(p.id)}" aria-label="Agregar una caja">+</button></div></td></tr>`; }).join('') || '<tr><td colspan="5" class="note">Aún no hay precios cargados para tu cuenta.</td></tr>'}
    </tbody></table></div>
    <div class="zfoot"><span class="price">${cajas ? `${cajas} ${cajas === 1 ? 'caja' : 'cajas'} (${cajas * 10} viales) · ` : ''}Total: ${cop(tot)}</span>${falta ? `<span class="note">${minC - cajas === 1 ? 'Te falta 1 caja' : `Te faltan ${minC - cajas} cajas`} para el pedido mínimo de ${minC} cajas.</span>` : ''}${ls.length && !falta ? (waLink('x') ? `<a class="btn wa big" href="${esc(waLink(dPedido(ls, tot)))}" target="_blank" rel="noopener">Enviar pedido al por mayor</a>` : `<button class="btn big" data-act="dcopy">Copiar pedido</button>`) : ''}</div></div>`;
}
const dKit = p => { const dp = S.dprices[p.id] || {}; return Number(dp.precio_kit) || (Number(dp.precio_unidad) || 0) * 10; };
const dPedido = (ls, tot) => [`Pedido al por mayor (nivel ${S.dist.nivel === 'distribuidor' ? 'Distribuidor' : 'Mayorista'}) — ${S.dist.nombre || ''} (${S.dist.empresa || ''}, ${S.dist.ciudad || ''})`, '', ...ls.map(p => `• ${S.dcart[p.id]} ${S.dcart[p.id] === 1 ? 'caja' : 'cajas'} x10 (${S.dcart[p.id] * 10} viales) de ${p.nombre} — ${cop(S.dcart[p.id] * dKit(p))}`), '', `Total: ${cop(tot)}`].join('\n');
const MIN_DIST = 3; // cajas mínimas por pedido en el nivel Distribuidor
const lockSvg = '<svg width="38" height="38" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor"/></svg>';
async function loadDist() {
  if (!S.sb || !S.session) { S.dist = null; S.dprices = {}; renderZona(); return; }
  const uid = S.session.user.id;
  let { data: d } = await S.sb.from('distribuidores').select('nombre,empresa,ciudad,activo,nivel').eq('user_id', uid).maybeSingle();
  if (!d) ({ data: d } = await S.sb.from('distribuidores').select('nombre,empresa,ciudad,activo').eq('user_id', uid).maybeSingle());
  S.dist = d && d.activo ? { ...d, nivel: d.nivel || 'mayorista' } : null;
  let pr = [];
  if (S.dist) { const t = S.dist.nivel === 'distribuidor' ? 'precios_distribuidor' : 'precios_mayorista';
    let r = await S.sb.from(t).select('producto_id,precio_unidad,precio_kit,minimo');
    if (r.error && t === 'precios_mayorista') r = await S.sb.from('precios_distribuidor').select('producto_id,precio_unidad,precio_kit,minimo');
    pr = r.data || []; }
  S.dprices = {}; (pr || []).forEach(r => S.dprices[r.producto_id] = r);
  renderZona();
}
async function login(e) {
  e.preventDefault(); const f = e.target, m = $('#loginMsg'); m.className = 'formmsg'; m.textContent = 'Ingresando…';
  const { error } = await S.sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
  if (error) { m.classList.add('err'); m.textContent = 'Correo o contraseña incorrectos.'; }
}


document.addEventListener('click', e => { const a = e.target.closest('#zonaBox .zfoot a.btn.wa, #zonaBox [data-act="dcopy"]'); if (a && S.session && Object.keys(S.dcart).length) lsSet('zyn-dult-' + S.session.user.id, { cart: { ...S.dcart }, fecha: new Date().toISOString() }); }, true);
/* ---------------- Rastreo de pedido (Inter Rapidísimo) ---------------- */
const INTER_URL = 'https://siguetuenvio.interrapidisimo.com/';
$('#trackForm')?.addEventListener('submit', async e => {
  e.preventDefault(); const g = e.target.guia.value.replace(/\D/g, ''), m = $('#trackMsg'); m.className = 'formmsg';
  const w = window.open(INTER_URL, '_blank', 'noopener');
  if (g) { let ok = false; try { await navigator.clipboard.writeText(g); ok = true; } catch (x) {} m.classList.add('ok'); m.textContent = ok ? `Copiamos tu guía ${g}. En la página de Inter Rapidísimo, pégala en "Número de guía" y toca Consultar.` : `Escribe tu guía ${g} en la página de Inter Rapidísimo y toca Consultar.`; }
  else { m.classList.add('ok'); m.textContent = 'Abrimos la página de Inter Rapidísimo. Escribe ahí tu número de guía.'; }
  if (!w) location.href = INTER_URL;
  track('vista', 'rastreo');
});
/* ---------------- Asistente Zyn ---------------- */
const chat = { open: false, started: false };
const cb = () => $('#cbody');
function say(html, who = 'bot', delay = 450) {
  return new Promise(res => {
    if (who === 'me') { cb().insertAdjacentHTML('beforeend', `<div class="msg me">${html}</div>`); cb().scrollTop = 1e6; return res(); }
    const t = document.createElement('div'); t.className = 'msg bot'; t.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>'; cb().appendChild(t); cb().scrollTop = 1e6;
    setTimeout(() => { t.innerHTML = html; cb().scrollTop = 1e6; res(); }, delay);
  });
}
function opts(list, input) {
  $('#copts').innerHTML = list.map((o, i) => `<button data-co="${i}" class="${o.wa ? 'wa' : ''}">${esc(o.t)}</button>`).join('') + (input ? `<input id="cin" placeholder="Escribe tu pregunta…" aria-label="Escribe tu pregunta">` : '');
  chat.opts = list;
}
const asesorOpt = (m = 'Hola, quiero hablar con un asesor de Zynthera') => ({ t: 'Hablar con un asesor', wa: 1, go: () => asesor(m) });
const menuOpts = () => [
  { t: 'Tengo un objetivo', go: objetivos }, { t: 'Ver productos', go: productos }, { t: 'Protocolos', go: comoPido }, { t: 'Envíos', go: envios },
  { t: 'Distribuidores y mayoristas', go: distribuidor }, { t: 'Acompañamiento', go: acompana }, asesorOpt()
];
async function menu(text = '¿En qué más te ayudo?') { await say(text); opts(menuOpts(), true); }
async function start() {
  chat.started = true;
  await say(`¡Hola! Soy <b>Zyn</b>, el asistente de ${esc(C.marca || 'Zynthera')}. Te ayudo a conocer los productos, hacer tu pedido o hablar con un asesor.`, 'bot', 600);
  await menu('¿Qué necesitas hoy?');
}
async function productos() {
  const cats = S.secciones.map(s => s.nombre);
  await say('Tenemos estas líneas. ¿Cuál te interesa?');
  opts([...cats.map(c => ({ t: c, go: () => porCat(c) })), { t: 'Volver al menú', go: () => menu() }]);
}
async function porCat(c) {
  const ps = S.grupos.filter(g => g.categoria === c);
  await say(`En <b>${esc(c)}</b> tenemos: ${ps.map(p => esc(p.nombre)).join(', ')}.`);
  opts([...ps.map(p => ({ t: p.nombre, go: () => producto(p.id) })), { t: 'Volver', go: productos }]);
}
async function objetivos() {
  await say('Cuéntame, ¿cuál es tu objetivo principal?');
  opts([...S.objetivos.map(([k, t, e]) => ({ t: `${e} ${t}`, go: () => porObj(k) })), { t: 'Volver al menú', go: () => menu() }]);
}
async function porObj(k) {
  const ps = S.grupos.filter(g => (g.objetivos || []).includes(k));
  S.obj = k; S.cat = 'Todas'; renderFilters(); renderGrid();
  await say(`Para <b>${esc(objName(k))}</b> se han estudiado: ${ps.map(p => esc(p.nombre)).join(', ')}.<br><br>Ojo: cada protocolo parte de un análisis inicial clínico y la dosis se personaliza según tu objetivo, tu estado de salud y tu estilo de vida. Ya te filtré el catálogo con este objetivo.`);
  opts([...ps.map(p => ({ t: p.nombre, go: () => producto(p.id) })), asesorOpt(`Hola, mi objetivo es: ${objName(k)}. Quiero asesoría para armar mi protocolo.`), { t: 'Otro objetivo', go: objetivos }]);
}
async function producto(id) {
  const g = grp(id) || grp((byId(id) || {}).padre); if (!g) return menu(); const p = g.items[0];
  const pr = g.items.filter(i => i.precio).map(i => i.precio), desde = pr.length ? Math.min(...pr) : 0;
  await say(`<b>${esc(g.nombre)}</b> · ${esc(g.presentacion)}<br>${esc(g.que)}<br><br>${g.evidencia ? `Evidencia: <b>${esc(S.niveles[g.evidencia][0])}</b>. ` : ''}${desde ? (g.items.length > 1 ? 'Desde <b>' : 'Precio: <b>') + cop(desde) + '</b>.' : 'El precio te lo confirma un asesor.'}`, 'bot', 650);
  const addGo = async it => { addToCart(it.id, 1); await say(`Listo, agregué ${esc(it.nombre)} a tu protocolo.`); opts([{ t: 'Ver mi protocolo', go: () => openCart(true) }, { t: 'Seguir viendo', go: productos }, asesorOpt(`Hola, quiero información sobre ${g.nombre}`)]); };
  opts([{ t: 'Ver ficha completa', go: () => { openSheet(p.id); } }, { t: 'Agregar al protocolo', go: async () => { if (g.items.length > 1) { await say('¿Qué presentación quieres?'); return opts(g.items.map(it => ({ t: `${it.dosis} · ${it.precio ? cop(it.precio) : 'consultar'}`, go: () => addGo(it) }))); } addToCart(id = p.id, 1); await say(`Listo, agregué ${esc(p.nombre)} a tu protocolo.`); opts([{ t: 'Ver mi protocolo', go: () => openCart(true) }, { t: 'Seguir viendo', go: productos }, asesorOpt(`Hola, quiero información sobre ${p.nombre}`)]); } }, asesorOpt(`Hola, quiero información sobre ${p.nombre}`), { t: 'Menú', go: () => menu() }]);
}
async function comoPido() {
  await say('Nuestros <b>protocolos</b> son personalizados: incluyen cada vial con su agua bacteriostática, jeringas y toallitas con alcohol en caja Zynthera, más asesoría y acompañamiento hasta alcanzar tus objetivos.<br><br>Para pedirlo:<br>1. Elige productos con <b>Al protocolo</b>.<br>2. Abre tu protocolo (arriba a la derecha).<br>3. Toca <b>Solicitar protocolo por WhatsApp</b>.');
  opts([{ t: 'Ver mi protocolo', go: () => openCart(true) }, { t: 'Ver productos', go: productos }, asesorOpt('Hola, quiero asesoría para iniciar un protocolo'), { t: 'Menú', go: () => menu() }]);
}
async function envios() {
  await say('Enviamos a toda Colombia con <b>Inter Rapidísimo</b>, que llega a más de 1.100 municipios, y también hacemos <b>envíos al exterior</b>, en especial a Latinoamérica. En la mayoría de ciudades de Colombia tu pedido llega al día hábil siguiente, y los pedidos al por mayor en máximo 2 a 3 días hábiles. Cuando despachamos te compartimos la guía para que rastrees tu pedido.');
  opts([{ t: '¿Cuánto cuesta el envío?', go: async () => { await say('El valor depende de tu ciudad y del tamaño del pedido. Un asesor te lo confirma con tu pedido.'); opts([asesorOpt('Hola, quiero saber el valor del envío a mi ciudad'), { t: 'Menú', go: () => menu() }]); } }, { t: 'Menú', go: () => menu() }]);
}
async function distribuidor() {
  await say('¡Qué bien! La compra <b>al por mayor</b> es para distribuidores y mayoristas en Colombia y otros países (estéticas, centros de bienestar y emprendedores): solo los viales, en cajas de 10, con precios especiales en tu zona privada, material de marca y capacitación.');
  opts([{ t: 'Diligenciar solicitud', go: () => { toggleChat(false); location.hash = '#distribuidores'; } }, { t: 'Ya soy distribuidor o mayorista', go: () => { toggleChat(false); location.hash = '#zona'; } }, asesorOpt('Hola, quiero ser distribuidor o mayorista de Zynthera'), { t: 'Menú', go: () => menu() }]);
}
async function acompana() {
  await say('Nuestro personal está certificado en el uso de péptidos. No trabajamos con dosis estándar: cada protocolo parte de un análisis inicial clínico y la dosis se personaliza según tu objetivo, tu estado de salud y tu estilo de vida. Te acompañamos en todo el proceso hasta alcanzar tus objetivos.');
  opts([asesorOpt('Hola, quiero acompañamiento con mi proceso'), { t: 'Menú', go: () => menu() }]);
}
async function asesor(m) {
  const l = waLink(m);
  if (l) { await say(`Te conecto con un asesor por WhatsApp. <a href="${esc(l)}" target="_blank" rel="noopener">Abrir WhatsApp</a>`); window.open(l, '_blank', 'noopener'); }
  else await say('Nuestro WhatsApp de atención se está configurando. Mientras tanto puedes dejar tu pedido listo o diligenciar la solicitud de distribuidor o mayorista.');
  opts([{ t: 'Menú', go: () => menu() }]);
}
const KW = [[/objetivo|bajar|peso|adelgaz|grasa|piel|dorm|sueñ|energ|memoria|ansiedad|libido|lesi/, objetivos], [/env[ií]o|inter|rapid|domicil|lleg/, envios], [/distribu|mayor|est[ée]tica|revend/, distribuidor], [/pedid|compr|pag|precio|cu[aá]nto/, comoPido], [/acompa|protocolo|tratamiento|asesor|certific/, acompana], [/producto|cat[aá]logo|p[ée]ptido/, productos]];
async function free(text) {
  await say(esc(text), 'me');
  const t = text.toLowerCase();
  const p = S.grupos.find(p => t.includes(p.nombre.toLowerCase().split(' ')[0].replace('+', '')) || t.includes(p.id));
  if (p) return producto(p.id);
  for (const [re, fn] of KW) if (re.test(t)) return fn();
  await say('No estoy seguro de haber entendido. Puedo mostrarte opciones o conectarte con un asesor.');
  opts(menuOpts(), true);
}
function toggleChat(o) {
  chat.open = o ?? !chat.open; $('#chat').hidden = !chat.open; $('#chatfab').setAttribute('aria-expanded', chat.open);
  if (chat.open && !chat.started) start();
}

/* ---------------- Eventos ---------------- */
document.addEventListener('click', async e => {
  const co = e.target.closest('[data-co]');
  if (co) { const o = chat.opts[+co.dataset.co]; await say(esc(o.t), 'me'); o.go(); return; }
  const gb = e.target.closest('[data-g]'); if (gb) { const g = $('#gallery'); g.scrollBy({ left: +gb.dataset.g * g.clientWidth * 0.8, behavior: 'smooth' }); return; }
  if (e.target.id === 'sheet') return closeSheet();
  if (e.target.closest('[data-chat]')) { e.preventDefault(); return toggleChat(true); }
  const b = e.target.closest('[data-act],[data-cat],[data-ev],[data-open],[data-obj],[data-var],[data-svar],[data-sec]'); if (!b) return;
  if (b.dataset.sec) { S.open = S.open || new Set(); const n = b.dataset.sec; S.open.has(n) ? S.open.delete(n) : S.open.add(n); renderGrid(); const h = [...document.querySelectorAll('.sechead')].find(x => x.dataset.sec === n); if (h && S.open.has(n)) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (b.dataset.var) { S.sel[b.dataset.grp] = b.dataset.var; return renderGrid(); }
  if (b.dataset.svar) { S.sel[b.dataset.grp] = b.dataset.svar; renderGrid(); return openSheet(b.dataset.svar); }
  if (b.dataset.obj !== undefined && !b.dataset.act) { S.obj = b.dataset.obj; renderFilters(); renderGrid(); return; }
  if (b.dataset.open) { openCart(false); return openSheet(b.dataset.open); }
  if (b.dataset.cat) { S.cat = b.dataset.cat; renderFilters(); return renderGrid(); }
  if (b.dataset.ev !== undefined && !b.dataset.act) { S.ev = +b.dataset.ev; renderFilters(); return renderGrid(); }
  const a = b.dataset.act, id = b.dataset.id;
  if (a === 'inc') addToCart(id, 1);
  else if (a === 'dec') addToCart(id, -1);
  else if (a === 'cart') { closeSheet(); openCart(true); }
  else if (a === 'close') openCart(false);
  else if (a === 'closesheet') closeSheet();
  else if (a === 'simg') { $('#simg').src = b.dataset.src; $$('.sthumbs button').forEach(x => x.setAttribute('aria-pressed', x === b)); }
  else if (a === 'vaciar') { S.cart = {}; saveCart(); renderAll(); }
  else if (a === 'share') { const u = `${location.origin}/${b.dataset.pid}/`, n = b.dataset.pn; if (navigator.share) { try { await navigator.share({ title: `${n} · Zynthera Labs`, url: u }); } catch (x) {} } else { try { await navigator.clipboard.writeText(u); toast('Enlace copiado: ' + u); } catch (x) { prompt('Copia el enlace:', u); } } }
  else if (a === 'repetir') { const u = lsGet('zyn-ultimo') || {}; S.cart = {}; Object.entries(u.cart || {}).forEach(([k, c]) => { const p = byId(k); if (p && p.disponible && c > 0) S.cart[k] = c; }); saveCart(); renderAll(); toast(Object.keys(S.cart).length ? 'Listo: cargamos tu último pedido. Revisa tus datos y envíalo.' : 'Los productos de tu último pedido no están disponibles ahora'); }
  else if (a === 'drepetir') { const u = lsGet('zyn-dult-' + (S.session?.user?.id || '')) || {}; S.dcart = {}; Object.entries(u.cart || {}).forEach(([k, c]) => { if (S.dprices[k] && c > 0) S.dcart[k] = c; }); renderZona(); toast('Cargamos tu último pedido al por mayor'); }
  else if (a === 'copy') { try { await navigator.clipboard.writeText(pedidoTexto()); toast('Pedido copiado'); } catch (x) { toast('No se pudo copiar'); } }
  else if (a === 'dinc') { S.dcart[id] = (S.dcart[id] || 0) + 1; renderZona(); }
  else if (a === 'ddec') { S.dcart[id] = Math.max(0, (S.dcart[id] || 0) - 1); renderZona(); }
  else if (a === 'dcopy') { const ls = S.prods.filter(p => (S.dcart[p.id] || 0) > 0); try { await navigator.clipboard.writeText(dPedido(ls, ls.reduce((x, p) => x + S.dcart[p.id] * dKit(p), 0))); toast('Pedido copiado'); } catch (x) { toast('No se pudo copiar'); } }
  else if (a === 'logout') { await S.sb.auth.signOut(); }
  else if (a === 'reset') { const em = $('#loginForm').email.value.trim(), m = $('#loginMsg'); if (!em) { m.className = 'formmsg err'; m.textContent = 'Escribe tu correo primero.'; return; } await S.sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname + '#zona' }); m.className = 'formmsg ok'; m.textContent = 'Si el correo está registrado, te enviamos un enlace para cambiar la contraseña.'; }
});
function datosPedidoOk() {
  const req = [['cNom', v => v.trim().length > 2], ['cCiu', v => v.trim().length > 1], ['cDir', v => v.trim().length > 4], ['cMail', v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())], ['cCel', v => v.replace(/\D/g, '').length >= 7]];
  let ok = true; req.forEach(([id, f]) => { const el = $('#' + id); const bad = !el || !f(el.value); if (el) el.classList.toggle('invalid', bad); if (bad) ok = false; });
  const m = $('#cMsg'); if (m) { m.className = ok ? 'formmsg' : 'formmsg err'; m.textContent = ok ? '' : 'Completa tus datos de envío para enviar la solicitud.'; }
  if (!ok) { const f = $('#drawer .invalid'); if (f) f.focus(); }
  return ok;
}
document.addEventListener('click', e => { const w = e.target.closest('#waLink, [data-act=copy]'); if (!w || !w.closest('#drawer')) return; if (!datosPedidoOk()) { e.preventDefault(); e.stopImmediatePropagation(); return; } savePedido(); }, true);
function savePedido() {
  if (!S.sb) return;
  const c = S.cli || {}, ls = lines();
  const items = ls.map(l => ({ id: l.p.id, nombre: l.p.nombre, cantidad: l.c, precio: l.p.precio || 0 }));
  const key = JSON.stringify([c, items]); if (S.lastPedido === key) return; S.lastPedido = key;
  const total = items.reduce((a, i) => a + i.cantidad * i.precio, 0);
  track('pedido', `${items.length} productos`);
  lsSet('zyn-ultimo', { cart: { ...S.cart }, fecha: new Date().toISOString() });
  S.sb.from('pedidos').insert({ nombre: (c.nom || '').trim(), ciudad: (c.ciu || '').trim(), direccion: (c.dir || '').trim(), correo: (c.mail || '').trim(), celular: (c.cel || '').trim(), notas: (c.not || '').trim(), items, total }).then(({ error }) => { if (error) { console.warn('pedido no guardado', error.message); S.lastPedido = null; } });
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { S.q = t.value; renderGrid(); }
  else if (t.id === 'goalSel') { S.obj = t.value; renderFilters(); renderGrid(); if (S.obj) setTimeout(() => $('#goalInfo').scrollIntoView({ behavior: 'smooth', block: 'start' }), 50); }
  else if (['cNom', 'cCiu', 'cDir', 'cMail', 'cCel', 'cNot'].includes(t.id)) { S.cli = { nom: $('#cNom').value, ciu: $('#cCiu').value, dir: $('#cDir').value, mail: $('#cMail').value, cel: $('#cCel').value, not: $('#cNot').value }; lsSet('zyn-cli', { ...S.cli, not: '' }); t.classList.remove('invalid'); if ($('#cMsg') && $('#cMsg').textContent) datosPedidoOk(); const w = $('#waLink'); if (w) w.href = waLink(pedidoTexto()); }
});
document.addEventListener('submit', e => { if (e.target.id === 'coaForm') return submitCoa(e); if (e.target.id === 'distForm') submitDist(e); else if (e.target.id === 'loginForm') login(e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { openCart(false); closeSheet(); if (chat.open) toggleChat(false); }
  if (e.key === 'Enter' && e.target.id === 'cin' && e.target.value.trim()) { const v = e.target.value.trim(); e.target.value = ''; free(v); }
});
$('#chatfab').addEventListener('click', () => { $('#zbubble').hidden = true; toggleChat(); });
$('#zbubble').addEventListener('click', e => { $('#zbubble').hidden = true; if (!e.target.closest('#zbx')) toggleChat(true); });
setTimeout(() => { let seen = false; try { seen = sessionStorage.getItem('zyn-hi') === '1'; sessionStorage.setItem('zyn-hi', '1'); } catch (x) {} if (!seen && !chat.open) $('#zbubble').hidden = false; }, 3500);
$('#chatClose').addEventListener('click', () => toggleChat(false));
$('#menu').addEventListener('click', () => { const o = $('#nav').classList.toggle('open'); $('#menu').setAttribute('aria-expanded', o); });
$('#nav').addEventListener('click', e => { const a = e.target.closest('a'); if (a) { $('#nav').classList.remove('open'); $('#menu').setAttribute('aria-expanded', false); if (a.getAttribute('href') === location.hash) route(); } });

/* ---------------- Medición de visitas (sin cookies; solo el panel puede verla) ---------------- */
const TZP = { Bogota: 'Colombia', Mexico_City: 'México', Monterrey: 'México', Cancun: 'México', Tijuana: 'México', Merida: 'México', Lima: 'Perú', Guayaquil: 'Ecuador', Caracas: 'Venezuela', Santiago: 'Chile', Buenos_Aires: 'Argentina', Cordoba: 'Argentina', Mendoza: 'Argentina', Panama: 'Panamá', Costa_Rica: 'Costa Rica', Guatemala: 'Guatemala', El_Salvador: 'El Salvador', Tegucigalpa: 'Honduras', Managua: 'Nicaragua', Santo_Domingo: 'Rep. Dominicana', Puerto_Rico: 'Puerto Rico', Montevideo: 'Uruguay', Asuncion: 'Paraguay', La_Paz: 'Bolivia', Sao_Paulo: 'Brasil', Havana: 'Cuba', Madrid: 'España', Canary: 'España', New_York: 'Estados Unidos', Chicago: 'Estados Unidos', Denver: 'Estados Unidos', Los_Angeles: 'Estados Unidos', Phoenix: 'Estados Unidos', Toronto: 'Canadá' };
const TK = (() => {
  let off = false, ses = '', pais = '', origen = 'Directo';
  try { off = localStorage.getItem('zyn-nomedir') === '1'; } catch (x) {}
  try { ses = sessionStorage.getItem('zyn-s') || ''; if (!ses) { ses = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('zyn-s', ses); } } catch (x) { ses = Math.random().toString(36).slice(2, 12); }
  try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; pais = TZP[tz.split('/').pop()] || (tz.startsWith('Europe/') ? 'Europa' : tz) || ''; } catch (x) {}
  try {
    const u = new URLSearchParams(location.search).get('utm_source');
    let o = u || sessionStorage.getItem('zyn-o') || '';
    if (!o && document.referrer) { const h = new URL(document.referrer).hostname; if (h !== location.hostname) o = h; }
    if (o) sessionStorage.setItem('zyn-o', o);
    const m = o.toLowerCase();
    origen = !m ? 'Directo' : /instagram/.test(m) ? 'Instagram' : /facebook|fb\./.test(m) ? 'Facebook' : /google/.test(m) ? 'Google' : /whatsapp|wa\.me/.test(m) ? 'WhatsApp' : /tiktok/.test(m) ? 'TikTok' : /bing/.test(m) ? 'Bing' : m.slice(0, 60);
  } catch (x) {}
  const disp = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Celular' : /iPad|Tablet/i.test(navigator.userAgent) ? 'Tablet' : 'Computador';
  return { off, ses, pais, origen, disp, cola: [] };
})();
function track(evento, detalle) {
  if (TK.off) return;
  const row = { sesion: TK.ses, evento, detalle: String(detalle || '').slice(0, 120), pais: TK.pais.slice(0, 60), origen: TK.origen, dispositivo: TK.disp };
  if (!S.sb) { TK.cola.push(row); return; }
  S.sb.from('visitas').insert(row).then(() => {}, () => {});
}
function flushTrack() { if (S.sb && TK.cola.length) { const rs = TK.cola.splice(0); S.sb.from('visitas').insert(rs).then(() => {}, () => {}); } }
document.addEventListener('click', e => { const a = e.target.closest('a[href*="wa.me/"]'); if (a) track('whatsapp', (a.textContent || '').trim().slice(0, 60) || 'WhatsApp'); }, true);
const VIEWS = { inicio: ['inicio', 'explora', 'testimonios'], catalogo: ['catalogo', 'evidencia'], comprar: ['modalidades'], calidad: ['calidad', 'real'], nosotros: ['historia', 'testimonios'], envios: ['envios'], distribuidores: ['distribuidores', 'zona'], faq: ['faq'] };
const SECV = {}; Object.entries(VIEWS).forEach(([v, ids]) => ids.forEach(id => { if (!SECV[id]) SECV[id] = v; }));
SECV.testimonios = 'nosotros'; SECV.rastreo = 'envios';
let curView = '';
function route(scroll = true) {
  const h = location.hash.slice(1);
  if (h.startsWith('p-')) { if (!curView) route2('catalogo', null, false); return; }
  const v = SECV[h] || (VIEWS[h] ? h : 'inicio');
  route2(v, h, scroll);
}
function route2(v, target, scroll) {
  const show = new Set(VIEWS[v]);
  document.querySelectorAll('main > section[id]').forEach(s => { s.hidden = !show.has(s.id); });
  const mq = document.querySelector('.marquee'); if (mq) mq.hidden = v !== 'inicio';
  document.querySelectorAll('.nav a[data-view]').forEach(a => a.classList.toggle('active', a.dataset.view === v));
  const changed = curView !== v; if (changed) track('vista', v); curView = v; requestAnimationFrame(() => document.querySelectorAll('main section:not([hidden]) .reveal').forEach(e => e.classList.add('in')));
  document.querySelectorAll('main .reveal').forEach(e => e.classList.add('in'));
  if (!scroll) return;
  const el = target && document.getElementById(target);
  if (el && target !== VIEWS[v][0]) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  else window.scrollTo({ top: 0, behavior: changed ? 'auto' : 'smooth' });
}
window.addEventListener('hashchange', () => { const h = location.hash; if (h.startsWith('#p-')) openSheet(h.slice(3)); else { $('#nav')?.classList.remove('open'); route(); } });
route(false);

/* ---------------- Animaciones al hacer scroll ---------------- */
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -40px' }) : null;
function observe() { $$('.reveal:not(.in)').forEach(el => io ? io.observe(el) : el.classList.add('in')); }

/* ---------------- Inicio ---------------- */
function setCatalog(list) {
  S.grupos = list.map(g => ({ ...g, items: (g.variantes && g.variantes.length ? g.variantes.map(v => ({ ...g, ...v, nombre: `${g.nombre} ${v.dosis}`, presentacion: `${v.dosis} · ${g.presentacion}` })) : [{ ...g }]).map(i => { delete i.variantes; i.padre = g.id; return i; }) }));
  S.prods = S.grupos.flatMap(g => g.items);
}
async function init() {
  try {
    const r = await fetch('data/productos.json?v=20261211a', { cache: 'no-cache' });
    const d = await r.json(); S.niveles = d.niveles; S.secciones = d.secciones || []; S.objetivos = d.objetivos || []; S.guiaGeneral = d.guiaGeneral || null;
    setCatalog(d.productos);
  } catch (e) { $('#grid').innerHTML = '<div class="empty">No se pudo cargar el catálogo. Recarga la página.</div>'; return; }
  for (const k in S.cart) if (!byId(k)) delete S.cart[k];
  renderHero(); renderAll(); renderFaq(); renderZona(); renderCalidad(); renderTestimonios();
  $$('section h2, .pillars article, .carrier, #distForm, .mode').forEach(el => el.classList.add('reveal')); observe();
  if (location.hash.startsWith('#p-')) openSheet(location.hash.slice(3));
  if (C.supabaseUrl && C.supabaseAnonKey && window.supabase) {
    try {
      S.sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
      flushTrack();
      renderZona();
      S.sb.auth.onAuthStateChange((_ev, sess) => { S.session = sess; S.dcart = {}; loadDist(); });
      const timeout = new Promise(r => setTimeout(() => r({ data: null }), 8000));
      const { data: cat } = await Promise.race([S.sb.from('catalogo').select('datos,orden').eq('activo', true).order('orden'), timeout]);
      if (cat && cat.length) { setCatalog(cat.map(r => r.datos)); for (const k in S.cart) if (!byId(k)) delete S.cart[k]; renderHero(); renderAll(); renderCalidad(); }
      loadTestimoniosDb(); loadCoas();
    } catch (e) { console.error(e); }
  }
  if (location.hash.startsWith('#p-') && S.sheet) openSheet(location.hash.slice(3));
}
init();
})();
