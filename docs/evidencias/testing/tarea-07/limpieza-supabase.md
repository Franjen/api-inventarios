# Verificación de integridad y limpieza de Supabase

## Objetivo

Comprobar el estado de la base de datos después de los experimentos de seguridad y optimización.

## Resultados reales

| Tabla | Registros |
|---|---:|
| Categoria | 5 |
| Producto | 5 |
| Movimiento | 0 |
| Usuario | 2 |
| _prisma_migrations | 8 |
| Tablas experimentales públicas | 0 |

## Verificación

- Se conservaron las cantidades esperadas de categorías, productos y usuarios.
- No quedaron movimientos experimentales.
- Se mantienen las ocho migraciones registradas.
- No quedaron tablas experimentales en el esquema público.
- Los experimentos SQL utilizaron transacciones y ROLLBACK.

## Conclusión

Los resultados de las consultas de verificación coinciden con el estado esperado de la base de datos después de los experimentos.
