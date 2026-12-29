# Evidencias de optimización de consultas

## Proyecto: API RESTful de Inventario Tecnológico

### 1. Experimento de índices PostgreSQL

Se utilizaron 200.000 registros ficticios en una tabla temporal de PostgreSQL alojado en Supabase.

| Indicador | Sin índice | Con índice B-tree |
|---|---:|---:|
| Método de búsqueda | Seq Scan | Index Scan |
| Planificación | 0.097 ms | 0.122 ms |
| Ejecución | 23.116 ms | 0.048 ms |
| Filas encontradas | 1 | 1 |

- Reducción del tiempo de ejecución: 99.79%.
- Factor de aceleración observado: 481.58 veces.
- Índice utilizado: idx_demo_sku.
- Herramienta: EXPLAIN ANALYZE BUFFERS.
- Limpieza: ROLLBACK y tablas temporales.

### 2. Experimento N+1 con Prisma ORM

Se consultaron cinco productos existentes y sus respectivas categorías mediante dos estrategias.

| Indicador | N+1 | Include |
|---|---:|---:|
| Productos | 5 | 5 |
| Consultas SELECT | 6 | 2 |
| Tiempo total | 2802.85 ms | 409.95 ms |

- Reducción de consultas SQL: 66.67%.
- Reducción del tiempo observado: 85.37%.
- Factor de aceleración observado: 6.84 veces.
- Conexión SSL con certificado validado.
- No se modificaron registros reales.
- Se eliminó el archivo experimental.

### 3. Conclusión técnica

El uso de índices y consultas de relaciones mediante include y select permite reducir el trabajo de PostgreSQL, las consultas repetitivas y la latencia de comunicación con Supabase.

La implementación de los servicios de productos y movimientos incorpora estas estrategias junto con paginación y selección de campos necesarios.

Los tiempos corresponden a mediciones experimentales individuales y pueden variar según la carga, la caché y la latencia de red.
