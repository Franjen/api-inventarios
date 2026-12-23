
// Importa la configuración de Vitest.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resuelve las rutas configuradas en TypeScript.
  resolve: {
    tsconfigPaths: true,
  },

  test: {
    // Habilita las funciones globales de pruebas.
    globals: true,

    // Define la raíz del proyecto.
    root: './',

    // Ejecuta únicamente las pruebas de extremo a extremo.
    include: ['**/*.e2e-spec.ts'],
  },
});
