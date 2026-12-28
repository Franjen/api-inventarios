import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductoDto } from './create-producto.dto';
import { UpdateProductoDto } from './update-producto.dto';

/**
 * Pruebas de compatibilidad de productos con Flutter.
 * Verifican el umbral de stock mínimo y protegen
 * las existencias contra modificaciones directas.
 */
describe('Producto DTO - Compatibilidad Flutter', () => {
  // Datos válidos utilizados como base para las pruebas.
  const productoValido = {
    sku: 'LAP-TEST-001',
    nombre: 'Laptop Lenovo de prueba',
    precio: 450,
    categoriaId: 1,
  };

  /**
   * Convierte los datos recibidos en una instancia del DTO
   * y ejecuta las mismas validaciones utilizadas por la API.
   */
  async function validarCreacion(
    datos: Record<string, unknown>,
  ) {
    const dto = plainToInstance(CreateProductoDto, datos);

    return validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
  }

  // El campo stockMinimo es opcional.
  it('permite omitir el stock minimo', async () => {
    const errores = await validarCreacion(productoValido);

    expect(errores).toHaveLength(0);
  });

  // Comprueba los valores enteros permitidos.
  it.each([0, 5, 10, 100, 2147483647])(
    'acepta stock minimo de %s unidades',
    async (stockMinimo) => {
      const errores = await validarCreacion({
        ...productoValido,
        stockMinimo,
      });

      expect(errores).toHaveLength(0);
    },
  );

  // Rechaza valores incompatibles con el modelo PostgreSQL.
  it.each([
    -1,
    -10,
    2.5,
    '5',
    null,
    true,
    2147483648,
  ])(
    'rechaza stock minimo invalido: %s',
    async (stockMinimo) => {
      const errores = await validarCreacion({
        ...productoValido,
        stockMinimo,
      });

      expect(
        errores.some(
          (error) => error.property === 'stockMinimo',
        ),
      ).toBe(true);
    },
  );

  // El stock real no puede modificarse desde el CRUD.
  it('rechaza el envio directo del stock', async () => {
    const errores = await validarCreacion({
      ...productoValido,
      stock: 100,
    });

    expect(
      errores.some(
        (error) => error.property === 'stock',
      ),
    ).toBe(true);
  });

  // Permite actualizar solamente el umbral de alerta.
  it('permite actualizar el stock minimo', async () => {
    const dto = plainToInstance(UpdateProductoDto, {
      stockMinimo: 15,
    });

    const errores = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errores).toHaveLength(0);
  });

  // Protege el umbral contra valores nulos.
  it('rechaza actualizar stock minimo a null', async () => {
    const dto = plainToInstance(UpdateProductoDto, {
      stockMinimo: null,
    });

    const errores = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(
      errores.some(
        (error) => error.property === 'stockMinimo',
      ),
    ).toBe(true);
  });

  // Impide modificar existencias mediante PATCH.
  it('rechaza actualizar directamente el stock', async () => {
    const dto = plainToInstance(UpdateProductoDto, {
      stock: 50,
    });

    const errores = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(
      errores.some(
        (error) => error.property === 'stock',
      ),
    ).toBe(true);
  });
});