
// Carga las variables de entorno desde el archivo .env.
import 'dotenv/config';

// Importa la función de configuración de Prisma.
import { defineConfig } from 'prisma/config';

export default defineConfig({
  // Ubicación del modelo de datos.
  schema: 'prisma/schema.prisma',

  // Carpeta donde se almacenarán las migraciones SQL.
  migrations: {
    path: 'prisma/migrations',
  },

  // Obtiene la conexión a PostgreSQL desde el entorno.
  datasource: {
    url: process.env['DATABASE_URL'],
  },
});
