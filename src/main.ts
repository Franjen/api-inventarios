import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { configurarApp } from './app.config';

/**
 * Función principal encargada de iniciar
 * la API RESTful de Inventario Tecnológico.
 */
async function bootstrap() {
  // Crea la aplicación NestJS.
  const app = await NestFactory.create(AppModule);

  // Permite cerrar correctamente las conexiones.
  app.enableShutdownHooks();

  // Aplica las validaciones y filtros globales.
  configurarApp(app);

  // Configura la documentación OpenAPI.
  const config = new DocumentBuilder()
    .setTitle('API RESTful de Inventario Tecnológico')
    .setDescription(
      'API para gestionar categorías, productos, movimientos y usuarios del inventario tecnológico',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  // Publica la documentación interactiva en /docs.
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );

  // Obtiene el puerto configurado en el entorno.
  const port = process.env.PORT ?? 3000;

  // Inicia el servidor HTTP.
  await app.listen(port, '0.0.0.0');
}

// Ejecuta el arranque de la aplicación.
void bootstrap();
