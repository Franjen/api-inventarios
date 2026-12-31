
# API RESTful — Inventario Tecnológico

## Acceso rápido al proyecto

API RESTful de Inventario Tecnológico desarrollada con NestJS, Prisma ORM y PostgreSQL, desplegada en Render e integrada como backend previsto para una aplicación móvil Flutter.

### Enlaces de evaluación

| Recurso | Acceso |
|---|---|
| Estado de la API y base de datos | [Health Check](https://api-inventarios-m86m.onrender.com/health) |
| Documentación interactiva | [Swagger UI](https://api-inventarios-m86m.onrender.com/docs) |
| Especificación OpenAPI | [OpenAPI JSON](https://api-inventarios-m86m.onrender.com/docs-json) |
| Código fuente | [GitHub](https://github.com/Franjen/api-inventarios) |
| Integración continua | [GitHub Actions](https://github.com/Franjen/api-inventarios/actions) |
| Evidencias de producción | [Testing y evidencias](docs/evidencias/testing/tarea-09/) |

### URL base para aplicaciones cliente

`https://api-inventarios-m86m.onrender.com`

Esta dirección será utilizada por la aplicación móvil Flutter para consumir los endpoints REST.

La ruta raíz devuelve HTTP 401 cuando no se proporciona un token JWT válido. Este comportamiento es intencional y forma parte de la seguridad implementada.

### Instrucciones para la evaluación

1. Abrir Health Check y comprobar que status y db tengan el valor ok.
2. Abrir la documentación interactiva Swagger.
3. Ejecutar POST /auth/login con las credenciales de evaluación proporcionadas de manera privada.
4. Copiar el accessToken generado.
5. Presionar Authorize e introducir el token.
6. Probar las operaciones de categorías, productos, movimientos y usuarios según los permisos del rol.
7. Consultar las evidencias de testing y los resultados de GitHub Actions.

**Nota:** El servicio utiliza el plan gratuito de Render. La primera solicitud después de un período de inactividad puede tardar 50 segundos o más.

### Resultados finales del Backend

- 9 tareas académicas implementadas.
- 398 pruebas automatizadas aprobadas.
- 18 operaciones HTTP documentadas.
- 8 migraciones de base de datos aplicadas.
- Autenticación JWT y autorización por roles.
- Despliegue automático mediante GitHub Actions y Render.
- Pruebas reales de atomicidad, rollback y concurrencia.

## Descripción

API RESTful desarrollada con NestJS para la gestión de inventario tecnológico.

El sistema permitirá administrar categorías, productos, movimientos de inventario y usuarios, garantizando el control de existencias y la seguridad de la información.

El backend será integrado con una aplicación móvil desarrollada en Flutter.

## Autor

Francisco Ismael Zamora Toaza

## Tecnologías implementadas

- Node.js
- NestJS
- TypeScript
- Prisma ORM 7.10.1
- PostgreSQL
- Supabase
- Vitest 4.1.12
- Supertest
- Swagger / OpenAPI
- Bruno
- Git y GitHub

## Tecnologías previstas


- JWT
- GitHub Actions
- Render

## Arquitectura

La aplicación utiliza una arquitectura modular basada en NestJS.

| Componente | Responsabilidad |
|---|---|
| AppModule | Módulo principal de la aplicación |
| ConfigModule | Administración de variables de entorno |
| PrismaModule | Proporciona acceso global a PrismaService |
| PrismaService | Administración de la conexión con PostgreSQL |
| HealthModule | Agrupa los componentes de Health Check |
| HealthController | Expone el endpoint de verificación |
| HealthService | Comprueba el estado de la API y PostgreSQL |

## Instalación

Instalar las dependencias:

```bash
npm ci
```

Crear el archivo `.env` utilizando `.env.example` como referencia.

Configurar DATABASE_URL con las credenciales de PostgreSQL proporcionadas por Supabase.

El archivo `.env` no debe publicarse en GitHub.

## Configuración de Prisma

Validar el esquema:

```bash
npx prisma validate --config prisma7.config.ts
```

Generar el cliente Prisma:

```bash
npx prisma generate --config prisma7.config.ts
```

Aplicar las migraciones existentes:

```bash
npx prisma migrate deploy --config prisma7.config.ts
```

Consultar el estado de las migraciones:

```bash
npx prisma migrate status --config prisma7.config.ts
```

## Modelo de datos inicial

La primera migración crea la tabla Categoria.

| Campo | Tipo | Descripción |
|---|---|---|
| id | Int | Identificador autoincremental |
| nombre | String | Nombre único de la categoría |
| descripcion | String? | Descripción opcional |
| createdAt | DateTime | Fecha de creación |
| updatedAt | DateTime | Fecha de actualización |

Las tablas Producto y Movimiento fueron incorporadas mediante la segunda y tercera migración. La tabla Usuario será incorporada en la tarea 06.

## Conexión segura mediante SSL

La conexión con PostgreSQL utiliza el certificado público de Supabase ubicado en:

certificates/prod-ca-2021.crt

Durante la integración se identificó el siguiente error:

SELF_SIGNED_CERT_IN_CHAIN

El problema fue diagnosticado mediante una prueba directa con el controlador pg.

La solución consiste en cargar el certificado desde PrismaService y configurar el adaptador PrismaPg con:

- Certificado de la autoridad certificadora.
- Validación de certificados habilitada.
- rejectUnauthorized establecido en true.
- Tiempo máximo de conexión de 10000 milisegundos.

La solución mantiene la seguridad de la conexión sin desactivar la validación SSL.

La aplicación debe iniciarse desde el directorio raíz del proyecto para localizar el certificado.

La compatibilidad definitiva con Render será verificada durante el despliegue.

## Ejecución en desarrollo

```bash
npm run start:dev
```

Servidor local:

http://localhost:3000

## Endpoints disponibles

| Método | Ruta | Descripción |
|---|---|---|
| GET | / | Ruta inicial de la aplicación |
| GET | /health | Verificación de la API y PostgreSQL |

## Health Check

Solicitud:

```http
GET /health
```

Ejemplo de respuesta HTTP 200:

```json
{
  "status": "ok",
  "service": "api-inventarios",
  "db": "ok",
  "timestamp": "2026-12-23T03:36:53.283Z"
}
```

El servicio ejecuta una consulta SELECT 1 para comprobar la disponibilidad de PostgreSQL.

Si la consulta falla, devuelve HTTP 503.

Ejemplo:

```json
{
  "status": "error",
  "service": "api-inventarios",
  "db": "error",
  "timestamp": "2026-12-23T03:36:53.283Z"
}
```

Los detalles internos de conexión no se exponen al cliente.

## Pruebas automatizadas

El proyecto utiliza Vitest como framework de pruebas y Supertest para verificar los endpoints HTTP.

Pruebas unitarias:

```bash
npm run test
```

Pruebas de extremo a extremo:

```bash
npm run test:e2e
```

Cobertura:

```bash
npm run test:cov
```

Compilación:

```bash
npm run build
```

Las pruebas unitarias y E2E utilizan simulaciones de PrismaService cuando corresponde. Las pruebas de integración real utilizan PostgreSQL en Supabase.

La conexión real con Supabase se verifica mediante Health Check y Bruno.

## Resultados históricos de las pruebas - Tarea 02

| Tipo | Pruebas aprobadas |
|---|---|
| Unitarias | 11 de 11 |
| E2E | 8 de 8 |
| Total | 19 de 19 |

La compilación del proyecto finaliza correctamente.

## Colección Bruno

La carpeta bruno/ contiene las solicitudes HTTP y pruebas manuales de la API.

La solicitud Health Check verifica:

- Código HTTP 200.
- Estado general de la API.
- Nombre del servicio.
- Disponibilidad de PostgreSQL.
- Timestamp válido.

## Metodología de desarrollo

El proyecto se desarrolla mediante ramas independientes, commits descriptivos y Pull Requests hacia la rama principal.

| Rama | Funcionalidad |
|---|---|
| tarea-01-health | Fundamentos de NestJS y Health Check |
| tarea-02-prisma | Persistencia y modelo de datos inicial |
| tarea-03-categorias | Gestión de categorías |
| tarea-04-productos | Gestión de productos |
| tarea-05-movimientos | Movimientos y control de existencias |
| tarea-06-autenticacion | Autenticación y autorización |
| tarea-07-seguridad | Seguridad de la API |
| tarea-08-pruebas | Pruebas y validación |
| tarea-09-deploy | Despliegue |

## Resultados de la tarea 01

- Proyecto base NestJS.
- Endpoint Health Check implementado.
- 8 pruebas unitarias aprobadas.
- 4 pruebas E2E aprobadas.
- Compilación exitosa.

## Resultados de la tarea 02

- Integración de Prisma ORM.
- Conexión con PostgreSQL mediante Supabase.
- Migración inicial de Categoria.
- Implementación de PrismaModule y PrismaService.
- Conexión segura mediante SSL.
- Migración de Jest a Vitest.
- Health Check con verificación de PostgreSQL.
- Manejo del error HTTP 503.
- 11 pruebas unitarias aprobadas.
- 8 pruebas E2E aprobadas.
- Compilación exitosa.
- Código documentado mediante comentarios en español.

## Seguridad y mejoras pendientes

Las dependencias serán auditadas nuevamente antes del despliegue.

Se identificaron vulnerabilidades en dependencias de Prisma que requieren seguimiento.

No se aplicarán actualizaciones forzadas que comprometan la estabilidad del proyecto sin realizar las pruebas correspondientes.

## Repositorios

Backend:

https://github.com/Franjen/api-inventarios

Aplicación móvil:

https://github.com/Franjen/inventarios_app

## Tarea 03 - CRUD de categorías

Implementación del módulo de categorías para el Inventario Tecnológico utilizando NestJS, Prisma ORM y PostgreSQL en Supabase.

### Funcionalidades implementadas

- Creación, consulta, actualización y eliminación de categorías.
- Listado ordenado alfabéticamente por nombre.
- Validación de datos mediante DTO y class-validator.
- Transformación de datos mediante class-transformer.
- Validación de identificadores mediante ParseIntPipe.
- Manejo centralizado de excepciones de Prisma.
- Documentación interactiva mediante Swagger y OpenAPI.
- Colección Bruno con variables dinámicas y pruebas.
- Configuración global reutilizable mediante configurarApp.

### Endpoints de categorías

| Método | Ruta | Descripción | Respuesta exitosa |
| --- | --- | --- | --- |
| POST | /categorias | Crear categoría | 201 |
| GET | /categorias | Listar categorías | 200 |
| GET | /categorias/:id | Consultar categoría | 200 |
| PATCH | /categorias/:id | Actualizar categoría | 200 |
| DELETE | /categorias/:id | Eliminar categoría | 200 |

### Validaciones

- Nombre obligatorio, único y máximo de 80 caracteres.
- Descripción opcional de máximo 255 caracteres.
- Rechazo de nombres vacíos o compuestos únicamente por espacios.
- Rechazo de propiedades no autorizadas.
- Rechazo de identificadores no numéricos.
- Rechazo de nombres nulos durante la actualización.

### Manejo de errores

| Código HTTP | Descripción |
| --- | --- |
| 400 | Datos inválidos |
| 404 | Registro no encontrado |
| 409 | Conflicto de unicidad o integridad referencial |
| 500 | Error interno no previsto |

El filtro PrismaExceptionFilter transforma las excepciones conocidas P2002, P2003 y P2025 en respuestas HTTP controladas.

La restricción de eliminación de categorías relacionadas con productos se verificará al implementar el módulo de productos.

### Documentación Swagger

Con la aplicación ejecutándose:

- Swagger UI: http://localhost:3000/docs
- Documento OpenAPI: http://localhost:3000/docs-json

### Categorías iniciales

| ID | Nombre |
| --- | --- |
| 1 | Computadoras |
| 2 | Impresoras |
| 3 | Monitores |
| 4 | Almacenamiento |
| 5 | Periféricos |

### Pruebas automatizadas

| Tipo | Pruebas aprobadas |
| --- | --- |
| Unitarias | 25 |
| E2E | 23 |
| Total | 48 |

Comandos de ejecución:

    npm test
    npm run test:e2e
    npm run build

Las pruebas automatizadas utilizan simulaciones de Prisma para evitar modificaciones en la base de datos real.

### Pruebas de integración con Bruno

Abrir la colección ubicada en la carpeta bruno y seleccionar el entorno local.

Ejecutar las solicitudes en el siguiente orden:

1. Health Check.
2. CategoriasController_create.
3. CategoriasController_findAll.
4. CategoriasController_findOne.
5. CategoriasController_update.
6. CategoriasController_remove.

La solicitud POST genera un nombre temporal y almacena dinámicamente el identificador creado. Las solicitudes posteriores utilizan dicho identificador para consultar, actualizar y eliminar únicamente el registro de prueba.

Se verificaron correctamente las seis solicitudes HTTP contra la base de datos real de Supabase, conservando las cinco categorías originales.

### Archivos principales

- src/categorias/categorias.module.ts
- src/categorias/categorias.controller.ts
- src/categorias/categorias.service.ts
- src/categorias/dto/create-categoria.dto.ts
- src/categorias/dto/update-categoria.dto.ts
- src/categorias/categorias.service.spec.ts
- src/categorias/categorias.controller.spec.ts
- src/prisma-exception/prisma-exception.filter.ts
- src/app.config.ts
- test/categorias.e2e-spec.ts
- bruno/Categorias/
- bruno/environments/local.bru

### Siguiente etapa

Tarea 04 - CRUD de productos, relación con categorías, paginación y filtros.

## Tarea 04 - CRUD de productos tecnológicos

### Funcionalidades implementadas

- Registro, consulta, actualización y eliminación de productos.
- Relación entre productos y categorías.
- SKU único y normalizado en mayúsculas.
- Validación de precios y campos obligatorios.
- Stock inicial de cero.
- Protección contra modificaciones directas del stock.
- Paginación con un máximo de 100 registros.
- Búsqueda por nombre, SKU y marca.
- Filtros por categoría y estado activo.
- Protección de categorías con productos relacionados.
- Documentación mediante Swagger y colección Bruno.

### Endpoints

| Método | Ruta | Descripción |
|---|---|---|
| POST | /productos | Registrar producto |
| GET | /productos | Listar productos |
| GET | /productos/:id | Consultar producto |
| PATCH | /productos/:id | Actualizar producto |
| DELETE | /productos/:id | Eliminar producto |

### Paginación y filtros

GET /productos?page=1&limit=10

GET /productos?search=Lenovo

GET /productos?categoriaId=1

GET /productos?activo=true

La respuesta incluye los productos en data y los
metadatos de paginación en meta.

Se utiliza una transacción RepeatableRead para mantener
la consistencia entre los registros y el total consultado.

### Base de datos

Se incorpora el modelo Producto mediante una segunda
migración de Prisma.

Los precios utilizan Decimal(12,2) para conservar
la precisión monetaria.

La API serializa los valores Decimal como cadenas JSON.
La aplicación Flutter deberá considerar esta conversión.

### Manejo de errores

- HTTP 400: datos inválidos.
- HTTP 404: registro inexistente.
- HTTP 409: conflicto de integridad o duplicidad.
- HTTP 503: manejo controlado del error Prisma P2028.

Durante las pruebas reales se detectó un error
transaccional intermitente P2028.

Se mejoró el registro interno de excepciones y se
implementó una respuesta HTTP 503 sin exponer
información interna al cliente.

Las consultas posteriores fueron exitosas.
La causa original permanece pendiente de confirmación.

### Pruebas automatizadas

- 43 pruebas unitarias aprobadas.
- 50 pruebas E2E aprobadas.
- 93 pruebas automatizadas en total.
- Compilación exitosa.

Las pruebas automatizadas utilizan simulaciones de Prisma.
La conexión real se verifica mediante consultas HTTP
contra Supabase.

### Siguiente tarea

Tarea 05 - Movimientos de inventario.

Implementación de entradas y salidas de productos
mediante transacciones que garanticen la integridad
del stock y eviten cantidades negativas.

### Verificacion con Bruno

- 8 peticiones ejecutadas correctamente.
- 25 verificaciones aprobadas.
- 0 peticiones fallidas y 0 omitidas.
- Producto temporal eliminado correctamente.


## Tarea 05 - Movimientos transaccionales de inventario

### Objetivo

Administrar las entradas y salidas de productos tecnológicos,
garantizando la integridad de las existencias mediante
transacciones de base de datos.

### Funcionalidades implementadas

- Modelo Movimiento y tercera migración de Prisma.
- Enumeración TipoMovimiento con ENTRADA y SALIDA.
- Relación entre productos y movimientos.
- Registro de entradas de inventario.
- Registro de salidas de inventario.
- Actualización automática del stock.
- Validación de cantidades y productos.
- Protección contra existencias negativas.
- Control de operaciones concurrentes.
- Historial de movimientos.
- Protección de la integridad referencial.
- Documentación mediante Swagger y Bruno.

### Lógica transaccional

El registro de movimientos utiliza transacciones de Prisma
para garantizar que la actualización del stock y la creación
del movimiento formen parte de una misma operación.

Si una operación falla, los cambios realizados dentro de
la transacción se revierten mediante rollback.

Las salidas utilizan una actualización condicional para
impedir que dos solicitudes concurrentes produzcan
existencias negativas.

### Reglas de negocio

- Todo producto comienza con stock igual a cero.
- Una entrada incrementa las existencias.
- Una salida disminuye las existencias.
- La cantidad del movimiento debe ser positiva.
- El producto debe existir.
- No se permiten salidas superiores al stock disponible.
- El stock no puede modificarse directamente mediante
  los endpoints de productos.
- Los movimientos históricos no pueden modificarse
  ni eliminarse mediante la API.
- No se permite eliminar productos con movimientos asociados.

### Manejo de errores

| Código HTTP | Descripción |
|---|---|
| 400 | Datos de entrada inválidos |
| 404 | Producto o registro inexistente |
| 409 | Stock insuficiente o conflicto de integridad |
| 503 | Error transaccional controlado, cuando corresponda |

### Pruebas de rollback

Se realizaron pruebas de integración contra PostgreSQL
para verificar que una operación fallida no deje cambios
parciales en las existencias ni en el historial.

### Pruebas de concurrencia

Se realizaron pruebas con solicitudes concurrentes para
comprobar que las salidas respeten el stock disponible
y no generen existencias negativas.

### Resultados acumulados del testing

| Tipo de prueba | Aprobadas | Fallidas |
|---|---:|---:|
| Unitarias | 124 | 0 |
| E2E | 80 | 0 |
| Integración real | 7 | 0 |
| Total automatizadas | 211 | 0 |
| Verificaciones Bruno de la tarea 05 | 35 | 0 |

- 12 solicitudes Bruno ejecutadas correctamente.
- Cobertura reportada del módulo Movimientos: 100 %.
- Compilación exitosa.
- Lint sin errores ni advertencias.

Las pruebas unitarias y E2E utilizan simulaciones de
Prisma cuando corresponde. Las pruebas de integración
real verifican el comportamiento de PostgreSQL.

### Evidencias de testing

Las evidencias se encuentran en:

docs/evidencias/testing/tarea-05/

- unitarias.txt
- e2e.txt
- integracion.txt
- cobertura.txt
- lint.txt
- build.txt
- bruno.md

Los archivos de texto utilizan codificación UTF-8
para facilitar su revisión desde GitHub.

### Verificación real mediante Bruno

Se registró un producto temporal con stock inicial cero.

| Operación | Cantidad | Stock resultante |
|---|---:|---:|
| Stock inicial | 0 | 0 |
| Entrada | 10 | 10 |
| Salida | 4 | 6 |

El stock final de seis unidades coincidió con el valor
almacenado en PostgreSQL.

### Limpieza de datos de prueba

Los registros temporales generados durante las pruebas
fueron eliminados mediante una transacción administrativa
controlada en Supabase.

Esta limpieza es exclusiva del entorno académico de pruebas
y no constituye una funcionalidad pública de la API.

Estado de la base de datos después de la limpieza:

| Tabla | Registros |
|---|---:|
| Categoria | 5 |
| Producto | 5 |
| Movimiento | 0 |
| _prisma_migrations | 3 |

Los cinco productos originales permanecen activos
y conservan su stock inicial de cero.

### Ejecución de pruebas de integración real

Las pruebas de integración utilizan una configuración independiente
de Vitest y una conexión real con PostgreSQL en Supabase.

Para ejecutarlas desde PowerShell:

```powershell
$env:RUN_DB_INTEGRATION="true"; try { npm run test:integration } finally { Remove-Item Env:RUN_DB_INTEGRATION -ErrorAction SilentlyContinue }
```

Si la variable RUN_DB_INTEGRATION no está habilitada,
las pruebas se omiten para evitar ejecuciones accidentales.

Las pruebas crean categorías y productos temporales con
identificadores únicos y eliminan exclusivamente sus propios
registros al finalizar.

Estas pruebas deben ejecutarse únicamente contra una base
de datos autorizada para testing.

### Resultados de atomicidad y concurrencia

- Rollback: stock inicial de 10 y stock final de 10.
- Concurrencia: seis solicitudes simultáneas de salida.
- Cinco solicitudes exitosas con HTTP 201.
- Una solicitud rechazada con HTTP 409.
- Stock final de cero unidades.
- PostgreSQL impide almacenar stock negativo.
- PostgreSQL impide registrar movimientos con cantidad cero.

### Complemento del modelo Movimiento

Se incorporó el campo fecha mediante una migración
independiente para cumplir con el modelo solicitado
en la guía académica.

- fecha: fecha de realización del movimiento.
- createdAt: fecha de creación del registro.
- Ambos campos se generan automáticamente.

Migración adicional:

20261228020224_movimientos_fecha

La migración fue aplicada correctamente en Supabase,
sin modificar las migraciones anteriores ni eliminar
los datos existentes.

El proyecto cuenta actualmente con cuatro migraciones
aplicadas y sincronizadas con PostgreSQL.

### Siguiente tarea

Tarea 06 - Autenticación y autorización.

Se incorporará el modelo Usuario, almacenamiento seguro
de contraseñas, autenticación JWT, protección de endpoints
y autorización mediante roles ADMIN y BODEGUERO.


## Complemento - Compatibilidad con la aplicación móvil Flutter

### Objetivo

Garantizar la compatibilidad del backend de Inventario Tecnológico
con la aplicación móvil desarrollada en Flutter.

Rama de desarrollo: fix-compatibilidad-flutter.

### Mejoras implementadas

- Incorporación del campo stockMinimo en el modelo Producto.
- Valor predeterminado de cinco unidades.
- Validación del stock mínimo mediante DTO.
- Configuración del stock mínimo al registrar un producto.
- Actualización del stock mínimo mediante PATCH.
- Conservación de la protección contra modificaciones directas del stock.
- Actualización de las pruebas unitarias y E2E.
- Actualización de la documentación Swagger.
- Actualización de las solicitudes y pruebas Bruno.

### Diferencia entre stock y stockMinimo

| Campo | Descripción |
|---|---|
| stock | Cantidad actual disponible del producto |
| stockMinimo | Umbral de existencias para alertas de inventario |

El stock se modifica exclusivamente mediante movimientos
transaccionales de entrada y salida.

El stockMinimo es un parámetro configurable del producto
que permitirá implementar alertas de existencias bajas
en la aplicación móvil Flutter.

El stock mínimo no impide realizar una salida cuando
existen suficientes unidades disponibles.

### Migración de base de datos

Se incorporó la migración:

20261228022141_productos_stock_minimo

La migración fue aplicada correctamente en PostgreSQL
mediante Prisma ORM, conservando los registros existentes.

El proyecto cuenta con cinco migraciones sincronizadas
con Supabase.

### Compatibilidad con Flutter

La aplicación móvil podrá consumir los campos stock y
stockMinimo para mostrar las existencias actuales y
generar indicadores de inventario bajo.

La lógica transaccional permanece centralizada en el
backend, evitando que el cliente modifique directamente
las existencias.

La integración efectiva con Flutter será verificada
durante el desarrollo de la aplicación móvil.

### Verificación mediante Bruno

- 8 solicitudes de productos ejecutadas correctamente.
- 8 solicitudes aprobadas.
- 0 solicitudes fallidas.
- 0 solicitudes omitidas.
- Stock inicial de cero verificado.
- Stock mínimo predeterminado de cinco verificado.
- Actualización del stock mínimo verificada.
- Protección del stock actual verificada.
- Paginación y filtros verificados.
- Eliminación del producto temporal verificada.

### Pruebas de integración real

| Prueba | Resultado |
|---|---|
| Entrada de inventario | Aprobada |
| Salida de inventario | Aprobada |
| Stock insuficiente | Aprobada |
| Rollback transaccional | Aprobada |
| Concurrencia | Aprobada |
| Restricción de stock negativo | Aprobada |
| Restricción de cantidad cero | Aprobada |

Total: 7 pruebas aprobadas, 0 fallidas y 0 omitidas.

Tiempo de ejecución: 18.85 segundos.

La prueba de concurrencia procesó seis solicitudes
simultáneas, obteniendo cinco respuestas HTTP 201
y una respuesta HTTP 409, con stock final de cero.

La prueba de rollback conservó el stock inicial
de diez unidades después del fallo provocado.

### Estado final de PostgreSQL

| Tabla | Registros |
|---|---:|
| Categoria | 5 |
| Producto | 5 |
| Movimiento | 0 |
| _prisma_migrations | 5 |

Los registros originales permanecen disponibles.

### Siguiente etapa

Tarea 06 - Autenticación y autorización mediante JWT,
almacenamiento seguro de contraseñas y control de acceso
mediante los roles ADMIN y BODEGUERO.


### Resultados finales del testing - Compatibilidad Flutter

| Tipo de prueba | Aprobadas | Fallidas | Omitidas |
|---|---:|---:|---:|
| Unitarias | 145 | 0 | 0 |
| E2E | 98 | 0 | 0 |
| Integracion real | 7 | 0 | 0 |
| Total | 250 | 0 | 0 |

### Cobertura global del codigo

| Indicador | Cobertura |
|---|---:|
| Sentencias | 65.43 % |
| Ramas condicionales | 55.71 % |
| Funciones | 78.68 % |
| Lineas | 66.25 % |

Los controladores y servicios de Categorias, Productos
y Movimientos mantienen una cobertura del 100 %.

El DTO de creacion de productos alcanza una cobertura
del 100 % de lineas.

### Verificaciones adicionales

- Compilacion exitosa.
- Lint: cero errores y cero advertencias.
- Cinco migraciones sincronizadas con PostgreSQL.
- Ocho solicitudes Bruno de productos aprobadas.
- Siete pruebas de integracion real aprobadas.
- Sin errores de espacios en blanco mediante git diff --check.

### Evidencias

docs/evidencias/testing/fix-compatibilidad-flutter/

- unitarias.txt
- e2e.txt
- integracion.txt
- cobertura.txt
- lint.txt
- build.txt
- migraciones.txt

La ejecucion de cobertura repite las pruebas unitarias,
por lo que no se contabiliza como un conjunto adicional
de pruebas.

La compatibilidad efectiva con la aplicacion Flutter
sera comprobada durante la integracion de ambos proyectos.

## Tarea 06 — Autenticación y control de acceso por roles

Se implementó un sistema de autenticación mediante JSON Web Tokens (JWT), almacenamiento seguro de contraseñas mediante bcrypt y autorización basada en roles.

### Funcionalidades implementadas

- Modelo Usuario mediante Prisma ORM.
- Roles ADMIN y BODEGUERO.
- Registro público exclusivamente con rol BODEGUERO.
- Creación del administrador inicial mediante variables de entorno.
- Inicio de sesión con credenciales verificadas.
- Generación de JWT con tiempo de expiración.
- Protección global de rutas mediante JwtAuthGuard.
- Autorización mediante RolesGuard.
- Decoradores Public, Roles y CurrentUser.
- Exclusión de contraseñas y hashes de las respuestas HTTP.
- Autenticación Bearer en Swagger y Bruno.

### Endpoints de autenticación

| Método | Ruta | Acceso |
|---|---|---|
| POST | /auth/register | Público |
| POST | /auth/login | Público |
| GET | /auth/me | Autenticado |
| GET | /health | Público |

### Matriz de permisos

| Operación | ADMIN | BODEGUERO |
|---|---|---|
| Consultar categorías | Sí | Sí |
| Crear, actualizar y eliminar categorías | Sí | No |
| Consultar productos | Sí | Sí |
| Crear, actualizar y eliminar productos | Sí | No |
| Consultar movimientos | Sí | Sí |
| Registrar entradas y salidas | Sí | Sí |
| Consultar perfil propio | Sí | Sí |

### Variables de entorno

- JWT_SECRET: clave privada utilizada para firmar los tokens.
- JWT_EXPIRES_IN_SECONDS: duración del token en segundos.
- ADMIN_EMAIL: correo del administrador inicial.
- ADMIN_PASSWORD: contraseña del administrador inicial.

Las credenciales reales deben configurarse en el archivo .env, excluido del control de versiones.

### Resultados del testing

| Tipo de prueba | Aprobadas | Fallidas |
|---|---:|---:|
| Unitarias | 186 | 0 |
| E2E | 126 | 0 |
| Integración real con PostgreSQL | 8 | 0 |
| Total | 320 | 0 |

### Cobertura de código

| Métrica | Cobertura |
|---|---:|
| Sentencias | 76,53 % |
| Ramas lógicas | 71,75 % |
| Funciones | 79,01 % |
| Líneas | 76,95 % |

AuthService, AuthController, JwtAuthGuard y RolesGuard alcanzaron el 100 % de cobertura de líneas.

Las pruebas unitarias y E2E utilizan dependencias simuladas cuando corresponde. Las pruebas de integración comprueban operaciones reales sobre PostgreSQL en Supabase.

### Validaciones adicionales

- Rechazo de solicitudes sin token mediante HTTP 401.
- Rechazo de operaciones no autorizadas mediante HTTP 403.
- Rechazo de tokens manipulados.
- Rechazo de credenciales incorrectas.
- Rechazo de registros duplicados.
- Prevención de asignación pública del rol ADMIN.
- Registro de movimientos autorizado para BODEGUERO.
- Verificación de rollback y concurrencia.
- Compilación correcta.
- Lint sin errores ni advertencias.
- Seis migraciones aplicadas correctamente.

### Evidencias

Los resultados se encuentran en `docs/evidencias/testing/tarea-06/`.

Para ejecutar las solicitudes protegidas en Bruno, seleccionar el entorno local, configurar la variable secreta adminPassword y ejecutar primero Login ADMIN. El token se almacena temporalmente y se hereda en las solicitudes protegidas.

La siguiente etapa corresponde a seguridad y optimización de la API.

## Tarea 07 — Seguridad y optimización

### Seguridad implementada

- Cabeceras HTTP de seguridad mediante `useSecurityHeaders`.
- Protección CSRF mediante `enableCsrfProtection`.
- Configuración de orígenes autorizados mediante `CORS_ORIGIN`.
- Configuración de proxy inverso mediante `TRUST_PROXY`.
- Compresión de respuestas HTTP mediante gzip.
- Rate limiting global de 100 solicitudes por minuto.
- Límite de 5 solicitudes por minuto para cada endpoint de inicio de sesión y registro.
- Respuesta HTTP 429 al superar el límite permitido.
- Protección de endpoints mediante JWT y roles.
- Row Level Security (RLS) en las cuatro tablas del inventario y en `_prisma_migrations`.
- Consultas parametrizadas mediante Prisma ORM.

### Experimentos de optimización

#### Índices en PostgreSQL

| Indicador | Sin índice | Con índice |
|---|---:|---:|
| Tipo de búsqueda | Seq Scan | Index Scan |
| Planificación | 0.097 ms | 0.122 ms |
| Ejecución | 23.116 ms | 0.048 ms |
| Registros encontrados | 1 | 1 |

La reducción observada del tiempo de ejecución fue del 99.79 %. El experimento se realizó utilizando datos temporales y se revirtieron los cambios mediante ROLLBACK.

#### Problema N+1

| Indicador | Sin optimización | Con include |
|---|---:|---:|
| Productos consultados | 5 | 5 |
| Consultas SELECT | 6 | 2 |
| Tiempo | 2802.85 ms | 409.95 ms |

La utilización de include de Prisma permitió reducir el número de consultas en un 66.67 % y el tiempo observado en un 85.37 %.

Los tiempos corresponden a las ejecuciones experimentales y pueden variar según las condiciones de la base de datos y la conexión.

#### Prevención de inyección SQL

La consulta insegura del experimento devolvió tres registros, mientras que la consulta parametrizada devolvió cero registros.

El resultado demuestra la importancia de separar los parámetros proporcionados por el usuario de las instrucciones SQL.

Los cambios temporales del experimento fueron revertidos.

### Pruebas y evidencias

| Tipo de prueba | Aprobadas | Fallidas |
|---|---:|---:|
| Unitarias | 186 | 0 |
| E2E | 138 | 0 |
| Integración real PostgreSQL | 8 | 0 |
| Total | 332 | 0 |

Las pruebas E2E incluyen 12 casos específicos de seguridad.

La integración real comprobó entradas, salidas, stock insuficiente, rollback, concurrencia, restricciones de PostgreSQL y permisos del rol BODEGUERO.

En la prueba de concurrencia se realizaron seis solicitudes simultáneas, obteniendo cinco respuestas exitosas y una rechazada por stock insuficiente. El stock final fue cero.

### Cobertura

| Indicador | Cobertura |
|---|---:|
| Instrucciones unitarias globales | 68.51 % |
| Ramas condicionales unitarias | 65.49 % |
| Funciones unitarias | 74.41 % |
| Líneas unitarias | 68.77 % |
| Cabeceras de seguridad mediante E2E | 100 % |
| Protección CSRF mediante E2E | 100 % |
| Líneas de configuración de aplicación mediante E2E | 100 % |
| Ramas condicionales de configuración mediante E2E | 50 % |

### Comprobaciones adicionales

- Lint: cero errores y cero advertencias.
- Compilación: exitosa.
- Compresión HTTP: verificada mediante Content-Encoding gzip.
- Rate limiting: cinco respuestas HTTP 401 y bloqueo HTTP 429 desde el sexto intento de inicio de sesión.
- Health check: API operativa y conexión a PostgreSQL disponible.
- Limpieza de tablas experimentales: verificada.
- Scripts experimentales temporales: eliminados.

### Auditoría de dependencias

La auditoría de npm identificó cuatro vulnerabilidades de severidad alta relacionadas con dependencias transitivas de Prisma, incluyendo effect y mysql2.

No se aplicó npm audit fix --force porque la actualización propuesta introduce una versión mayor de Prisma con cambios incompatibles.

El proyecto utiliza PostgreSQL mediante PrismaPg. Las vulnerabilidades permanecen documentadas y deberán reevaluarse antes del despliegue definitivo.

### Evidencias

Las evidencias de ejecución, seguridad, optimización, cobertura, auditoría y testing se encuentran en:

`docs/evidencias/testing/tarea-07/`

Las pruebas de integración se habilitan explícitamente mediante la variable RUN_DB_INTEGRATION=true para evitar ejecuciones accidentales contra la base de datos real.

## Tarea 08 — Configuración y testing

Se implementó la validación centralizada de variables de entorno para impedir el arranque de la aplicación con configuraciones incorrectas.

La configuración compartida permite aplicar las mismas reglas de seguridad y validación tanto en producción como en las pruebas E2E.

### Resultados de testing

| Tipo de prueba | Aprobadas |
|---|---:|
| Unitarias | 219 |
| E2E | 138 |
| Integración real con PostgreSQL | 8 |
| Total | 365 |

### Cobertura

| Métrica | Unitarias | E2E |
|---|---:|---:|
| Sentencias | 71,11 % | 83,80 % |
| Ramas de código | 68,58 % | 69,23 % |
| Funciones | 76,08 % | 93,47 % |
| Líneas | 71,29 % | 83,87 % |

Los porcentajes corresponden a ejecuciones independientes y no deben sumarse.

### Experimentos de detección de fallos

1. Eliminación temporal de la restricción ADMIN: una prueba E2E detectó el acceso no autorizado.
2. Modificación temporal de la condición atómica del stock: dos pruebas unitarias y una E2E detectaron la condición incorrecta.

Después de restaurar el código, todas las pruebas seleccionadas volvieron a aprobarse. La restauración fue verificada mediante hashes SHA-256.

Las pruebas unitarias y E2E utilizan mocks para aislar dependencias. Las pruebas de integración real complementan la verificación mediante una conexión a Supabase.

Las evidencias se encuentran en [docs/evidencias/testing/tarea-08](docs/evidencias/testing/tarea-08).

## Tarea 09 — Integración continua y despliegue

### Registro de solicitudes HTTP

Se implementó un interceptor global que registra el método HTTP, la ruta, el código de respuesta y el tiempo de procesamiento en milisegundos.

El interceptor evita registrar parámetros de consulta, cuerpos de solicitudes y cabeceras de autorización.

Las solicitudes rechazadas previamente por los guards no son registradas por este interceptor.

### Integración continua con GitHub Actions

El workflow `.github/workflows/ci.yml` automatiza las siguientes verificaciones:

- Instalación reproducible mediante npm ci.
- Configuración de Node.js mediante `.node-version`.
- Validación del esquema de Prisma.
- Verificación de TypeScript.
- Lint estricto.
- Compilación de la aplicación.
- Pruebas unitarias con cobertura.
- Pruebas E2E con cobertura.
- Almacenamiento de informes de cobertura.

El workflow utiliza credenciales ficticias para las pruebas y no requiere acceso a la base de datos real.

### Resultados del testing

| Tipo de prueba | Aprobadas |
|---|---:|
| Unitarias | 240 |
| E2E | 150 |
| Integración real | 8 |
| Total | 398 |

La regresión completa obtuvo cero pruebas fallidas, cero errores de TypeScript y cero advertencias de lint.

Las pruebas específicas del interceptor HTTP alcanzaron el 100 % de cobertura tanto unitaria como E2E.

### Evidencias

Las evidencias de ejecución, cobertura, compilación, migraciones y auditoría se encuentran en:

`docs/evidencias/testing/tarea-09/`

### Despliegue en producción

La API RESTful de Inventario Tecnológico se encuentra desplegada en Render mediante Node.js 24.

- API: https://api-inventarios-m86m.onrender.com
- Health check: https://api-inventarios-m86m.onrender.com/health
- Swagger: https://api-inventarios-m86m.onrender.com/docs
- Repositorio: https://github.com/Franjen/api-inventarios
- Base de datos: PostgreSQL en Supabase.
- Ocho migraciones aplicadas mediante Prisma.
- Despliegue automático después de superar GitHub Actions.
- Variables sensibles configuradas en Render.

### Resultados finales

| Indicador | Resultado |
|---|---:|
| Tareas académicas implementadas | 9 |
| Pruebas unitarias aprobadas | 240 |
| Pruebas E2E aprobadas | 150 |
| Pruebas de integración real aprobadas | 8 |
| Total de pruebas automatizadas | 398 |
| Pruebas fallidas | 0 |
| Operaciones HTTP documentadas | 18 |
| Migraciones aplicadas | 8 |
| Pull Requests integrados antes del cierre documental | 11 |

### Evidencias de producción

Las evidencias están disponibles en [docs/evidencias/testing/tarea-09](docs/evidencias/testing/tarea-09).

Se verificaron operaciones CRUD, autenticación, autorización por roles, movimientos transaccionales, concurrencia y protección del stock.

La base de datos quedó con cinco categorías, cinco productos, dos usuarios y cero movimientos de prueba.

### Consideraciones de seguridad y operación

- Las credenciales reales no deben incorporarse al repositorio.
- Las vulnerabilidades transitivas pendientes de Prisma se documentan en gestion-vulnerabilidades.md.
- El servicio gratuito de Render puede suspenderse por inactividad.
- Las pruebas de integración real requieren autorización y configuración explícita.
- La integración efectiva con Flutter corresponde a la siguiente etapa del proyecto.
