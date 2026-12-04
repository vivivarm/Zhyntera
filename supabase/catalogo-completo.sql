-- Catálogo completo (dic 2026): agrega los productos nuevos para precios de distribuidor.
-- Pega en Supabase > SQL Editor > Run. No cambia los precios públicos (salen de la página).
insert into productos_publicos (id) values
 ('tirzepatide-10'),('tirzepatide-20'),('tirzepatide-30'),('tirzepatide-40'),('tirzepatide-60'),('tirzepatide-80'),('tirzepatide-100'),('retatrutide-10'),('retatrutide-20'),('retatrutide-30'),('retatrutide-40'),('retatrutide-60'),('lipo-c'),('cjc-ipa'),('tesamorelin'),('aod-9604'),('ss-31'),('mots-c'),('nad'),('5-amino-5'),('5-amino-50'),('glutation'),('ghk-cu'),('bpc-157'),('bpc-tb'),('kpv'),('glow'),('klow'),('kit-ghk-cu'),('semax'),('selank'),('dsip'),('kisspeptin'),('pt-141'),('epitalon-10'),('epitalon-50'),('pen')
on conflict (id) do nothing;
insert into precios_distribuidor (producto_id) select id from productos_publicos on conflict (producto_id) do nothing;
