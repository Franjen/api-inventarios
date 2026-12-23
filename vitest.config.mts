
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
  },
});
