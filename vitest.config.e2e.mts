import { defineConfig } from 'vitest/config';

/**
 * Configuración de las pruebas de extremo a extremo.
 * Utiliza credenciales ficticias independientes del entorno real.
 */
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    globals: true,
    root: './',

    // Ejecuta únicamente pruebas E2E.
    include: ['**/*.e2e-spec.ts'],

    // Evita saturar los recursos del equipo.
    maxWorkers: 2,

    // Variables exclusivas para testing.
    env: {
      NODE_ENV: 'test',

      DATABASE_URL: 'postgresql://test:test@localhost:5432/inventario_test',

      JWT_SECRET: 'clave-ficticia-exclusiva-para-testing-e2e-inventario',

      JWT_EXPIRES_IN_SECONDS: '3600',

      // Evita crear administradores durante las pruebas.
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',
    },
  },
});
