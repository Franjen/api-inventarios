-- Protege la tabla interna de migraciones de Prisma.
-- Comprueba previamente que la tabla exista.

DO $$
BEGIN
    IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
        ALTER TABLE "public"."_prisma_migrations"
        ENABLE ROW LEVEL SECURITY;
    END IF;
END $$;