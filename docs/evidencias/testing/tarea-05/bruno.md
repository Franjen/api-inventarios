
# Evidencia de testing con Bruno — Tarea 05

## Inventario Tecnológico

### Resultados

- Solicitudes ejecutadas: 12.
- Solicitudes aprobadas: 12.
- Solicitudes fallidas: 0.
- Solicitudes omitidas: 0.
- Comprobaciones aprobadas: 35 de 35.

### Pruebas realizadas

| Solicitud | HTTP | Resultado |
|---|---:|---|
| Crear producto temporal | 201 | Aprobado |
| Registrar entrada | 201 | Aprobado |
| Registrar salida | 201 | Aprobado |
| Listar movimientos | 200 | Aprobado |
| Consultar movimiento por ID | 200 | Aprobado |
| Filtrar por producto | 200 | Aprobado |
| Filtrar por tipo | 200 | Aprobado |
| Stock insuficiente | 409 | Aprobado |
| Producto inexistente | 404 | Aprobado |
| Cantidad invalida | 400 | Aprobado |
| Movimiento inexistente | 404 | Aprobado |
| Verificar stock final | 200 | Aprobado |

### Verificacion transaccional

- Stock inicial: 0 unidades.
- Entrada: 10 unidades.
- Salida: 4 unidades.
- Stock restante: 6 unidades.
- Salida invalida solicitada: 7 unidades.
- Respuesta esperada y obtenida: HTTP 409.
- Stock final confirmado: 6 unidades.

### Reproduccion de las pruebas

1. Configurar una base de datos de pruebas.
2. Verificar que exista la categoria con ID 1.
3. Verificar que los IDs utilizados para los casos 404 no existan.
4. Ejecutar npm run start:dev.
5. Abrir la coleccion bruno del repositorio.
6. Seleccionar el entorno local.
7. Ejecutar la carpeta Movimientos en orden.
8. Verificar las 12 solicitudes y 35 comprobaciones.
9. Identificar y limpiar exclusivamente los datos temporales.

### Conclusion

Las pruebas fueron ejecutadas contra la API NestJS
conectada a PostgreSQL mediante Prisma y Supabase.

Se confirma el funcionamiento de las entradas, salidas,
validaciones, paginacion, filtros y proteccion del stock.

Las operaciones invalidas fueron rechazadas correctamente
sin modificar las existencias del producto temporal.
