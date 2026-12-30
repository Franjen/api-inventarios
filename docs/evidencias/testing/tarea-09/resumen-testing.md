# Evidencias de testing — Tarea 09

## Proyecto: API RESTful de Inventario Tecnológico

**Rama:** tarea-09-deploy

## 1. Objetivo

Comprobar el funcionamiento del interceptor HTTP, la configuración de integración continua y la estabilidad de las funcionalidades implementadas en las tareas anteriores.

## 2. Entorno de ejecución

- Sistema operativo: Windows.
- Node.js local: 26.13.1.
- Node.js previsto para producción: 24.
- npm: 11.20.0.
- Prisma: 7.10.1.
- Vitest: 4.1.12.
- Base de datos: PostgreSQL en Supabase.

## 3. Resultados de regresión

| Tipo de prueba | Ejecutadas | Aprobadas | Fallidas |
|---|---:|---:|---:|
| Unitarias | 240 | 240 | 0 |
| E2E | 150 | 150 | 0 |
| Integración real | 8 | 8 | 0 |
| Total | 398 | 398 | 0 |

Se ejecutaron satisfactoriamente 26 archivos de pruebas.

## 4. Cobertura general

| Métrica | Unitarias | E2E |
|---|---:|---:|
| Sentencias | 72,67 % | 84,68 % |
| Ramas | 69,37 % | 70,00 % |
| Funciones | 76,59 % | 93,61 % |
| Líneas | 72,86 % | 84,75 % |

## 5. Interceptor HTTP

Se implementaron 21 pruebas unitarias y 12 pruebas E2E específicas para el interceptor.

Ambas suites alcanzaron el 100 % de cobertura de sentencias, ramas, funciones y líneas del interceptor.

Se verificó:

- Registro del método HTTP, ruta, estado y duración.
- Clasificación de registros según el código HTTP.
- Exclusión de parámetros de consulta, contraseñas y cabeceras de autorización.
- Prevención de registros duplicados.
- Conservación de las respuestas HTTP.
- Conservación de las cabeceras de seguridad.
- Recuperación después de errores simulados.

Limitación: las solicitudes rechazadas por los guards antes de llegar al interceptor no generan registros mediante este componente.

## 6. Integración real con PostgreSQL

Las ocho pruebas de integración fueron aprobadas.

El experimento de concurrencia ejecutó seis solicitudes simultáneas, obteniendo cinco respuestas HTTP 201 y una respuesta HTTP 409. El stock final fue cero.

El experimento de rollback conservó el stock inicial de diez unidades después de una falla provocada durante la transacción.

También se comprobaron las restricciones de stock negativo, cantidades inválidas y permisos del rol BODEGUERO.

## 7. Verificaciones adicionales

- TypeScript: código de salida 0.
- Lint estricto: cero errores y cero advertencias.
- Archivos revisados por lint: 69.
- Reglas de lint: 111.
- Compilación NestJS: exitosa.
- Archivo dist/main.js: disponible.
- Migraciones PostgreSQL: ocho aplicadas y actualizadas.

## 8. Integración continua

Se configuró GitHub Actions para ejecutar automáticamente la instalación de dependencias, validación de Prisma, TypeScript, lint, compilación, pruebas unitarias y pruebas E2E.

Las pruebas de integración real se ejecutan de manera controlada para evitar modificaciones involuntarias en Supabase.

La ejecución remota del workflow y la compatibilidad efectiva con Node.js 24 en Linux se encuentran pendientes de comprobación.

## 9. Gestión de vulnerabilidades

Se mantienen documentadas cuatro vulnerabilidades altas detectadas en la auditoría de dependencias.

No se realizó una actualización mayor forzada de Prisma para evitar incompatibilidades. Esta decisión no implica que las vulnerabilidades hayan sido corregidas.

## 10. Conclusión

La regresión completa aprobó las 398 pruebas automatizadas sin detectar fallos en las funcionalidades verificadas.

Los resultados respaldan la estabilidad de la versión local y permiten avanzar hacia la integración continua y el despliegue en Render.