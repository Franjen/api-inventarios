# Experimento de prevención de inyección SQL

## Objetivo

Demostrar la importancia de utilizar consultas parametrizadas para evitar que las entradas del usuario alteren las instrucciones SQL.

## Entorno

- PostgreSQL alojado en Supabase.
- Tabla temporal con tres productos tecnológicos ficticios.
- Experimento controlado mediante una transacción.

## Resultados reales

| Escenario | Registros devueltos |
|---|---:|
| Consulta insegura mediante concatenación | 3 |
| Consulta parametrizada | 0 |

## Interpretación

La concatenación directa permitió modificar la lógica de la consulta SQL y recuperar registros que no correspondían a la búsqueda original.

La consulta parametrizada interpretó la entrada como un valor de datos, evitando la modificación de la instrucción SQL.

## Protección implementada en la API

- Uso de Prisma ORM.
- Consultas mediante métodos estructurados.
- Validación de entradas mediante DTO.
- ValidationPipe global.
- Restricción de propiedades desconocidas.
- Autenticación JWT y autorización por roles.

## Limpieza

Se utilizaron tablas temporales y ROLLBACK para revertir los cambios experimentales.

No se incorporó código vulnerable a la implementación definitiva.

## Conclusión

La parametrización de consultas constituye una medida fundamental para prevenir la inyección SQL y proteger la información del inventario tecnológico.
