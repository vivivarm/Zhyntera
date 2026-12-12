"""Genera una página propia por producto (zyntheraperformance.com/<id>/), sitemap.xml y robots.txt
a partir de data/productos.json. Uso: python3 tools/paginas.py"""
import json, html, os, re, shutil, urllib.parse, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://zyntheraperformance.com'
WA_COD = 'NTczMTk0NzAwODYx'  # número de WhatsApp codificado (base64), no queda escrito en la página
V = open(os.path.join(ROOT, 'index.html')).read(); VER = re.search(r'style\.css\?v=([0-9a-z]+)', V).group(1)
d = json.load(open(os.path.join(ROOT, 'data/productos.json')))
OBJ = {o[0]: o[1] for o in d['objetivos']}
e = lambda s: html.escape(str(s or ''), quote=True)
cop = lambda n: '$ ' + f'{int(n):,}'.replace(',', '.')
def img_abs(p): return SITE + '/' + p.split('?')[0]
def con_agua(g): return not g.get('accesorio') and g['id'] not in ('lipo-c', 'kit-ghk-cu', 'agua-bacteriostatica', 'pen')

TPL = '''<!DOCTYPE html>
<html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="product"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:image" content="{img}"><meta property="og:url" content="{url}"><meta property="og:locale" content="es_CO">
<meta name="theme-color" content="#040A13">
<link rel="icon" href="/img/favicon.png?v=4">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/style.css?v={ver}">
<script type="application/ld+json">{ld}</script>
<style>
.pp{{padding:clamp(28px,5vw,64px) 0}}.pp .crumb{{font-size:13px;color:var(--mut);margin-bottom:18px}}.pp .crumb a{{color:var(--mut)}}
.ppg{{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(24px,4vw,56px);align-items:start}}
.ppg .pimg{{border-radius:22px;overflow:hidden;border:1px solid var(--line);background:#06101D}}.ppg .pimg img{{display:block;width:100%;height:auto}}
.ppg h1{{font-size:clamp(34px,4.6vw,52px);margin:10px 0 6px}}.pres2{{color:var(--mut);margin:0 0 14px}}
.vtab{{width:100%;border-collapse:collapse;margin:10px 0 16px}}.vtab td{{padding:10px 4px;border-bottom:1px solid var(--line)}}.vtab td:last-child{{text-align:right;font-weight:700}}
.pacts{{display:flex;gap:10px;flex-wrap:wrap;margin:16px 0}}.psec{{margin-top:28px}}.psec h2{{font-size:20px;margin:0 0 10px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold)}}
.psec ul{{padding-left:18px;color:var(--mut)}}.psec li{{margin:6px 0}}.dato2{{display:flex;gap:16px;align-items:baseline;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--card)}}.dato2 b{{font-size:30px;color:var(--gold2);white-space:nowrap}}
.otags span{{display:inline-block;margin:0 6px 6px 0}}
@media(max-width:860px){{.ppg{{grid-template-columns:minmax(0,1fr)}}}}
</style>
</head><body>
<header class="top" id="top"><div class="bar wrap" style="display:flex;align-items:center;gap:14px;min-height:72px">
<a class="brand" href="/"><img src="/img/logo-180.png?v=4" alt="" width="36" height="36"><span><img class="wm" src="/img/wordmark-zynthera.png?v=2" alt="Zynthera" width="164" height="20"><small>LABS</small></span></a>
<a class="btn" href="/#catalogo" style="margin-left:auto">Ver catálogo</a></div></header>
<main class="pp"><div class="wrap">
<p class="crumb"><a href="/">Inicio</a> › <a href="/#catalogo">Catálogo</a> › {cat} › {name}</p>
<div class="ppg"><div class="pimg"><img src="/{imgrel}" alt="{name}" width="720" height="900"></div>
<div><span class="eyebrow">{cat}</span><h1>{name}</h1><p class="pres2">{pres}</p>{agua}
{variants}
<div class="pacts"><a class="btn pri big" href="/#p-{first}">Agregar a mi protocolo</a><a class="btn wa big" href="/#inicio" data-wamsg="{wamsg}" target="_blank" rel="noopener">Preguntar por WhatsApp</a></div>
<p class="note">Protocolo con análisis inicial clínico; la dosis se define de forma personalizada según tu objetivo, tu estado de salud y tu estilo de vida. Envíos con Inter Rapidísimo: al día hábil siguiente a la mayoría de ciudades de Colombia.</p>
{secs}
</div></div></div></main>
<footer class="foot"><div class="wrap legal"><p>Zynthera Labs es una línea de negocio de <b>Zynthera Performance</b> · <a href="/politicas.html">Políticas</a> · <a href="/#rastreo">Rastrear mi pedido</a> · <a href="/#inicio" data-wamsg="Hola, quiero información de Zynthera">Escríbenos por WhatsApp</a></p>
<p class="note">La información de esta página es educativa y proviene de fuentes científicas públicas. No reemplaza la valoración de un profesional de la salud.</p></div></footer>
<script>(function(){{var n=atob("{wacod}");document.querySelectorAll("[data-wamsg]").forEach(function(a){{a.href="https://wa.me/"+n+"?text="+encodeURIComponent(a.getAttribute("data-wamsg"));}});}})();</script>
</body></html>
'''

urls = [(SITE + '/', '1.0'), (SITE + '/politicas.html', '0.3')]
made = []
for g in d['productos']:
    gid = g['id']
    if not re.fullmatch(r'[a-z0-9-]+', gid): continue
    vs = g.get('variantes') or []
    first = vs[0]['id'] if vs else gid
    imgrel = (vs[0]['img'] if vs and vs[0].get('img') else g.get('img') or 'img/og.jpg').lstrip('/')
    precios = [v['precio'] for v in vs if v.get('precio')] or ([g['precio']] if g.get('precio') else [])
    name, cat = g['nombre'], g.get('categoria', '')
    que = re.sub(r'\s+', ' ', g.get('que') or '').strip()
    desc = (f"{name}: {que}" if que else name)[:155].rstrip() + ('…' if len(que) + len(name) + 2 > 155 else '')
    title = f"{name} · Zynthera Labs" + (f" — desde {cop(min(precios))}" if precios else '')
    if vs:
        rows = ''.join(f"<tr><td>{e(name)} {e(v.get('dosis',''))}</td><td>{cop(v['precio']) if v.get('precio') else 'Consultar precio'}</td></tr>" for v in vs)
    else:
        rows = f"<tr><td>{e(name)}{(' ' + e(g.get('mg'))) if g.get('mg') else ''}</td><td>{cop(g['precio']) if g.get('precio') else 'Consultar precio'}</td></tr>"
    variants = f'<table class="vtab"><tbody>{rows}</tbody></table>'
    secs = ''
    if que: secs += f'<section class="psec"><h2>Qué es</h2><p>{e(que)}</p>' + (f'<p class="note">{e(g["nota"])}</p>' if g.get('nota') else '') + '</section>'
    if g.get('dato') and g['dato'].get('valor'): secs += f'<section class="psec"><div class="dato2"><b>{e(g["dato"]["valor"])}</b><span>{e(g["dato"].get("texto"))}</span></div></section>'
    if g.get('objetivos'): secs += '<section class="psec"><h2>Objetivos en estudio</h2><div class="otags">' + ''.join(f'<span>{e(OBJ.get(o, o))}</span>' for o in g['objetivos']) + '</div></section>'
    if g.get('estudiado'): secs += '<section class="psec"><h2>Qué se ha estudiado</h2><ul>' + ''.join(f'<li>{e(x)}</li>' for x in g['estudiado']) + '</ul></section>'
    if g.get('estado'): secs += f'<section class="psec"><h2>Estado regulatorio</h2><p>{e(g["estado"])}</p></section>'
    if g.get('guias'): secs += '<section class="psec"><h2>Guías para descargar</h2><ul>' + ''.join(f'<li><a href="/{e(x["url"])}" target="_blank" rel="noopener">{e(x["titulo"])}</a></li>' for x in g['guias']) + '</ul></section>'
    if g.get('fuentes'): secs += '<section class="psec"><h2>Fuentes</h2><ul>' + ''.join(f'<li><a href="{e(x["url"])}" target="_blank" rel="noopener">{e(x["titulo"])}</a></li>' for x in g['fuentes']) + '</ul></section>'
    url = f"{SITE}/{gid}/"
    ld = {"@context": "https://schema.org", "@type": "Product", "name": name, "description": que or name, "image": img_abs(imgrel), "brand": {"@type": "Brand", "name": "Zynthera Labs"}, "url": url}
    if precios: ld["offers"] = {"@type": "AggregateOffer", "priceCurrency": "COP", "lowPrice": min(precios), "highPrice": max(precios), "offerCount": len(precios), "availability": "https://schema.org/InStock" if g.get('disponible', True) else "https://schema.org/OutOfStock"}
    wamsg = e(f"Hola, quiero información sobre {name} ({url})")
    out = TPL.format(title=e(title), desc=e(desc), url=url, img=img_abs(imgrel), ver=VER, ld=json.dumps(ld, ensure_ascii=False).replace('</', '<\\/'), cat=e(cat), name=e(name),
                     imgrel=e(imgrel), pres=e(g.get('presentacion', '')), agua='<div class="freewater"><span><b>Incluye agua bacteriostática gratis</b></span></div>' if con_agua(g) else '',
                     variants=variants, first=e(first), wamsg=wamsg, wacod=WA_COD, secs=secs)
    os.makedirs(os.path.join(ROOT, gid), exist_ok=True)
    open(os.path.join(ROOT, gid, 'index.html'), 'w').write(out)
    urls.append((url, '0.8')); made.append(gid)
today = datetime.date.today().isoformat()
open(os.path.join(ROOT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc><lastmod>{today}</lastmod><priority>{p}</priority></url>\n' for u, p in urls) + '</urlset>\n')
open(os.path.join(ROOT, 'robots.txt'), 'w').write(f"User-agent: *\nDisallow: /admin.html\nDisallow: /supabase/\nDisallow: /tools/\nSitemap: {SITE}/sitemap.xml\n")
open(os.path.join(ROOT, 'tools', 'paginas-generadas.txt'), 'w').write('\n'.join(made) + '\n')
print(len(made), 'páginas')
