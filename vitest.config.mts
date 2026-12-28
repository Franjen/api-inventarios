
// Importa la función de configuración de Vitest.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Permite resolver las rutas definidas en TypeScript.
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    // Habilita describe, it, expect y otros métodos globales.
    globals: true,

    // Establece la raíz del proyecto.
    root: './',

    // Ejecuta únicamente las pruebas unitarias.
    include: ['**/*.spec.ts'],

    // Limita los procesos simultáneos para evitar
    // la saturación de recursos del equipo.
    maxWorkers: 2,

    // Configuración de cobertura del código.
    coverage: {
      provider: 'v8',

      // Genera resultados en terminal, HTML y LCOV.
      reporter: ['text', 'html', 'lcov'],

      // Incluye el código fuente desarrollado.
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
