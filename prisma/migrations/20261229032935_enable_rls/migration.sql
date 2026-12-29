-- Habilita la seguridad a nivel de filas.
-- Protege las tablas del inventario tecnológico.

ALTER TABLE "public"."Categoria"
ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."Producto"
ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."Movimiento"
ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."Usuario"
ENABLE ROW LEVEL SECURITY;