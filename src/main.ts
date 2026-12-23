import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/**
 * Función principal encargada de iniciar
 * la API de Inventario Tecnológico.
 */
async function bootstrap() {
  // Crea una instancia de la aplicación NestJS.
  const app = await NestFactory.create(AppModule);

  // Obtiene el puerto del entorno o utiliza 3000 por defecto.
  const port = process.env.PORT ?? 3000;

  // Inicia el servidor HTTP.
  await app.listen(port, '0.0.0.0');
}

// Ejecuta la función de arranque de la aplicación.
void bootstrap();