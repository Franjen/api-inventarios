# Evidencia de Swagger — Tarea 06

## API RESTful de Inventario Tecnológico

Se verificó la documentación OpenAPI 3.0 mediante Swagger en la ruta `/docs`.

## Resultados

| Prueba | HTTP esperado | HTTP obtenido | Resultado |
|---|---:|---:|---|
| GET /categorias con JWT válido | 200 | 200 | Aprobado |
| GET /categorias sin JWT | 401 | 401 | Aprobado |

## Verificaciones adicionales

- Disponibilidad del botón Authorize.
- Autenticación mediante Bearer Token.
- Documentación de categorías, productos y movimientos.
- Documentación de registro, inicio de sesión y perfil.
- Visualización de los esquemas DTO.
- Identificación de rutas protegidas mediante candados.

## Conclusión

Swagger permite consumir las rutas protegidas utilizando un JWT válido. Al retirar la autorización, la API rechaza correctamente las solicitudes con HTTP 401.

Las evidencias no incluyen contraseñas ni tokens reales.