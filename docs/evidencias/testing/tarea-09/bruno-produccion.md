# Evidencias de Bruno en produccion

Servidor: https://api-inventarios-m86m.onrender.com

Entorno: render

## Resultados

| Solicitud | HTTP esperado | HTTP obtenido | Tiempo | Estado |
|---|---|---|---|---|
| Health Check | 200 | 200 | 261 ms | Aprobado |
| Login ADMIN | 200 | 200 | 2450 ms | Aprobado |
| Perfil autenticado | 200 | 200 | 213 ms | Aprobado |
| Categorias | 200 | 200 | 236 ms | Aprobado |
| Productos | 200 | 200 | 230 ms | Aprobado |
| Movimientos | 200 | 200 | 226 ms | Aprobado |
| Acceso sin token | 401 | 401 | 233 ms | Aprobado |

## Resultado final

7 de 7 pruebas manuales aprobadas.

Se verifico la conexion con Supabase, autenticacion JWT,
consulta de recursos y rechazo de solicitudes sin token.

La coleccion utiliza baseUrl para alternar entre local y render.
La contrasena se configura como variable secreta.
No se incluyen tokens ni contrasenas en estas evidencias.
