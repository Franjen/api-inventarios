# Auditoría y gestión de vulnerabilidades

## Resultado de la auditoría

La ejecución de `npm audit --omit=dev` identificó cuatro vulnerabilidades de severidad alta asociadas a dependencias transitivas de Prisma 7.10.1.

## Dependencias afectadas

- effect.
- mysql2.
- @prisma/config.
- prisma.

## Decisión técnica

Se mantiene Prisma 7.10.1 para conservar la compatibilidad y estabilidad de la arquitectura implementada, siguiendo la versión utilizada en el material académico del docente.

La herramienta npm propone una actualización a Prisma 8.0.1 mediante `npm audit fix --force`, indicando que implica cambios incompatibles.

No se aplica esta actualización forzada debido al riesgo de introducir regresiones en el cliente ORM, las migraciones, las transacciones y la conexión con PostgreSQL.

## Evaluación del riesgo

El proyecto utiliza PostgreSQL mediante Supabase y el adaptador @prisma/adapter-pg, por lo que la vulnerabilidad específica de mysql2 presenta una exposición directa reducida.

Las vulnerabilidades detectadas no se consideran corregidas y permanecen registradas para su seguimiento.

## Medidas de control existentes

- Consultas parametrizadas mediante Prisma ORM.
- Validación de datos mediante DTOs.
- Autenticación JWT y autorización por roles.
- Limitación de solicitudes.
- Protección CSRF y CORS restringido.
- Row Level Security.
- Conexión SSL con validación del certificado.
- 219 pruebas unitarias aprobadas.
- 138 pruebas E2E aprobadas.
- 8 pruebas de integración real aprobadas.

Estas medidas no sustituyen la actualización de las dependencias vulnerables.

## Seguimiento

Se evaluarán futuras versiones corregidas y compatibles de Prisma y sus dependencias. Cualquier actualización deberá superar las pruebas de regresión antes de incorporarse a producción.