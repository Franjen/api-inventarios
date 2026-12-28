# Evidencias de testing — Bruno

## Tarea 06: Autenticación y roles

Proyecto: API RESTful de Inventario Tecnológico.

## Objetivo

Comprobar la autenticación JWT, la protección de las rutas y la compatibilidad de los módulos implementados anteriormente.

## Resultados obtenidos

| Solicitud | HTTP esperado | HTTP obtenido | Tiempo | Resultado |
|---|---:|---:|---:|---|
| GET /health | 200 | 200 | 1,42 s | Aprobado |
| POST /auth/login | 200 | 200 | 1,74 s | Aprobado |
| GET /auth/me | 200 | 200 | 1,27 s | Aprobado |
| GET /productos sin token | 401 | 401 | 4 ms | Aprobado |
| GET /categorias | 200 | 200 | 1,28 s | Aprobado |
| GET /productos | 200 | 200 | 3,94 s | Aprobado |
| GET /movimientos | 200 | 200 | 2,27 s | Aprobado |

## Resultado del Runner de autenticación

- Solicitudes ejecutadas: 3.
- Solicitudes aprobadas: 3.
- Solicitudes fallidas: 0.
- Solicitudes omitidas: 0.
- Aserciones aprobadas: 10.

## Seguridad

La contraseña del administrador se configura mediante una variable secreta del entorno local de Bruno.

El JWT se obtiene mediante el inicio de sesión y se almacena temporalmente en la variable accessToken.

Las solicitudes protegidas utilizan autenticación Bearer heredada de la colección.

Las respuestas de autenticación no exponen la contraseña ni el hash almacenado en PostgreSQL.

No se incluyen contraseñas, claves de firma ni tokens reales en las evidencias publicadas.

## Conclusión

Las siete solicitudes verificadas obtuvieron los códigos HTTP esperados. La incorporación de autenticación JWT no impidió el funcionamiento de los módulos de categorías, productos y movimientos.