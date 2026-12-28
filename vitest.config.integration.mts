import { defineConfig } from 'vitest/config';

/**
 * Configuración independiente para pruebas
 * de integración con PostgreSQL real.
 */
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    globals: true,
    root: './',

    // Ejecuta únicamente pruebas de integración real.
    include: ['test/**/*.integration-spec.ts'],

    // Evita interferencias entre archivos de pruebas.
    maxWorkers: 1,

    // Considera la latencia de conexión con Supabase.
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});