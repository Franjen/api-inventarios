# Experimentos de detección de fallos intencionales

## Proyecto: API RESTful de Inventario Tecnológico

### Objetivo

Demostrar que las pruebas automatizadas permiten detectar modificaciones incorrectas que comprometen la seguridad y la integridad del sistema.

## Experimento 1: autorización por roles

**Archivo modificado:** `src/categorias/categorias.controller.ts`

**Modificación temporal:** eliminación del decorador `@Roles(Rol.ADMIN)` del método `create`.

**Resultado esperado:** HTTP 403 Forbidden para un usuario BODEGUERO.

**Resultado obtenido:** HTTP 201 Created.

La prueba E2E detectó correctamente que un usuario sin permisos administrativos podía acceder a una operación restringida.

- Pruebas fallidas: 1.
- Pruebas omitidas por el filtro de ejecución: 26.
- Duración: 2,95 segundos.

Después de restaurar el decorador, la prueba volvió a aprobarse.

### Evidencias

- `experimento-01-fallo.txt`
- `experimento-01-restaurado.txt`

## Experimento 2: integridad del stock

**Archivo modificado:** `src/movimientos/movimientos.service.ts`

**Condición original:** `gte: cantidad`.

**Condición incorrecta:** `gte: 0`.

La modificación eliminó la comprobación de que el stock disponible fuera suficiente para realizar una salida.

### Resultados con el código defectuoso

| Tipo de prueba | Aprobadas | Fallidas |
|---|---:|---:|
| Unitarias de movimientos | 18 | 2 |
| E2E de movimientos | 29 | 1 |

Las pruebas detectaron que el argumento enviado a Prisma contenía una condición incorrecta.

### Resultados después de restaurar el código

| Tipo de prueba | Aprobadas | Fallidas |
|---|---:|---:|
| Unitarias de movimientos | 20 | 0 |
| E2E de movimientos | 30 | 0 |

### Evidencias

- `experimento-02-fallo-unitarias.txt`
- `experimento-02-fallo-e2e.txt`
- `experimento-02-restaurado-unitarias.txt`
- `experimento-02-restaurado-e2e.txt`

## Verificación de restauración

Se compararon los hashes SHA-256 de los archivos restaurados con sus respaldos originales.

- Controlador de categorías: True.
- Servicio de movimientos: True.

Ambos archivos recuperaron exactamente su contenido original.

## Limitaciones

Los experimentos utilizaron dependencias simuladas mediante mocks. No se ejecutaron pruebas contra PostgreSQL con el código intencionalmente defectuoso.

Las pruebas de integración real realizadas previamente complementan estos experimentos mediante la comprobación de transacciones, rollback, concurrencia y restricciones de la base de datos.

## Conclusión

Los cuatro fallos intencionales detectados demuestran que las pruebas automatizadas verifican reglas críticas del negocio y no solamente respuestas HTTP exitosas.

La restauración del código permitió recuperar el funcionamiento esperado, demostrando la utilidad del testing como mecanismo de prevención de regresiones.
