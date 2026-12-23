# API RESTful — Inventario Tecnológico

## Descripción

API RESTful desarrollada con NestJS para la gestión de inventario tecnológico. El sistema permitirá administrar categorías, productos, movimientos de inventario y usuarios, garantizando el control de existencias y la seguridad de la información.

El backend será integrado con una aplicación móvil desarrollada en Flutter.

## Autor

Francisco Ismael Zamora Toaza

## Tecnologías

**Implementadas:**

- Node.js
- NestJS
- TypeScript
- Jest
- Supertest
- Bruno
- Git y GitHub

**Previstas para las siguientes etapas:**

- Prisma ORM
- PostgreSQL y Supabase
- Swagger / OpenAPI
- JWT
- Render

## Instalación

```bash
npm ci
```

## Ejecución en desarrollo

```bash
npm run start:dev
```

Servidor local: http://localhost:3000

## Endpoints disponibles

| Método | Ruta | Descripción |
|---|---|---|
| GET | / | Ruta inicial de la aplicación |
| GET | /health | Verificación del estado de la API |

### Health Check

Solicitud:

```http
GET /health
```

Respuesta HTTP 200:

```json
{
  "status": "ok",
  "service": "api-inventarios"
}
```

Actualmente verifica la disponibilidad de la API. La comprobación de la base de datos se incorporará durante la integración con Prisma.

## Pruebas automatizadas

Pruebas unitarias:

```bash
npm run test
```

Pruebas de extremo a extremo:

```bash
npm run test:e2e
```

Compilación:

```bash
npm run build
```

## Colección Bruno

La carpeta `bruno/` contiene las solicitudes HTTP y pruebas manuales de la API.

## Metodología de desarrollo

El proyecto se desarrolla mediante ramas independientes, commits descriptivos y Pull Requests hacia la rama principal.

| Rama | Funcionalidad |
|---|---|
| tarea-01-health | Fundamentos de NestJS y Health Check |
| tarea-02-prisma | Persistencia y modelo de datos |
| tarea-03-categorias | Gestión de categorías |
| tarea-04-productos | Gestión de productos |
| tarea-05-movimientos | Movimientos y control de existencias |
| tarea-06-autenticacion | Autenticación y autorización |
| tarea-07-seguridad | Seguridad de la API |
| tarea-08-pruebas | Pruebas y validación |
| tarea-09-deploy | Despliegue |

## Resultados de la tarea 01

- Compilación exitosa.
- 8 pruebas unitarias aprobadas.
- 4 pruebas e2e aprobadas.
- Endpoint Health Check implementado.
- Auditoría de dependencias de producción sin vulnerabilidades detectadas.
- Código documentado mediante comentarios en español.

## Repositorios

Backend: https://github.com/Franjen/api-inventarios

Aplicación móvil: https://github.com/Franjen/inventarios_app