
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

    include: ['**/*.e2e-spec.ts'],

    maxWorkers: 2,

    // Variables exclusivas para testing.
    env: {
      NODE_ENV: 'test',

      DATABASE_URL:
        'postgresql://test:test@localhost:5432/inventario_test',

      JWT_SECRET:
        'clave-ficticia-exclusiva-para-testing-e2e-inventario',

      JWT_EXPIRES_IN_SECONDS: '3600',

      // Evita crear administradores durante las pruebas.
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',

      PORT: '3000',
      CORS_ORIGIN: '',
      TRUST_PROXY: '0',
    },

    // Cobertura independiente de las pruebas unitarias.
    coverage: {
      provider: 'v8',

      reporter: ['text', 'html', 'lcov'],

      reportsDirectory: './coverage/e2e',

      include: ['src/**/*.ts'],

      exclude: [
        'src/**/*.spec.ts',
        'src/generated/**',
        'src/**/*.module.ts',
      ],
    },
  },
});
