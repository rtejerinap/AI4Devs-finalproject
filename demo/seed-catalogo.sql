-- Catalogo FICTICIO para la demo local. Marcas y modelos inventados.
-- Se puede correr mas de una vez: borra y vuelve a cargar solo la aseguradora DEMO.

SET search_path TO pucara;

DELETE FROM catalogo_modelos WHERE aseguradora = 'DEMO';
DELETE FROM catalogo_marcas  WHERE aseguradora = 'DEMO';

INSERT INTO catalogo_marcas (aseguradora, nombre, activo) VALUES
  ('DEMO', 'ANDINA',  true),
  ('DEMO', 'CUMBRE',  true),
  ('DEMO', 'PAMPA',   true),
  ('DEMO', 'QUEBRADA', true);

INSERT INTO catalogo_modelos ("marcaId", aseguradora, anio, nombre, activo)
SELECT m.id, 'DEMO', a.anio, m.nombre || ' ' || v.version, true
FROM catalogo_marcas m
CROSS JOIN generate_series(2016, 2026) AS a(anio)
CROSS JOIN (VALUES
  ('CITY 1.4 5P'),
  ('CITY 1.6 FULL 5P'),
  ('SEDAN 1.6 4P'),
  ('SEDAN 2.0 AUTOMATICO 4P'),
  ('CROSS 1.8 4X2'),
  ('PICKUP 2.8 TD 4X4 CABINA DOBLE')
) AS v(version)
WHERE m.aseguradora = 'DEMO';

SELECT
  (SELECT count(*) FROM catalogo_marcas  WHERE aseguradora = 'DEMO') AS marcas,
  (SELECT count(*) FROM catalogo_modelos WHERE aseguradora = 'DEMO') AS modelos;
