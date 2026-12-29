
import { defineConfig } from 'vitest/config';

/**
 * Configuración de pruebas unitarias
 * de la API de Inventario Tecnológico.
 */
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    globals: true,
    root: './',

    // Ejecuta únicamente las pruebas unitarias.
    include: ['**/*.spec.ts'],

    maxWorkers: 2,

    // Utiliza variables ficticias para evitar depender
    // de las credenciales reales de Supabase.
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        'postgresql://test:test@localhost:5432/inventario_test',
      JWT_SECRET:
        'clave-ficticia-exclusiva-para-testing-unitario',
      JWT_EXPIRES_IN_SECONDS: '3600',
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',
      PORT: '3000',
      CORS_ORIGIN: '',
      TRUST_PROXY: '0',
    },

    // Configuración de cobertura del código.
    coverage: {
      provider: 'v8',

      reporter: ['text', 'html', 'lcov'],

      include: ['src/**/*.ts'],

      // Excluye pruebas y código generado automáticamente.
      exclude: [
        'src/**/*.spec.ts',
        'src/generated/**',
        'src/**/*.module.ts',
      ],
    },
  },
});
