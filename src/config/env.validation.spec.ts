import { validarEntorno } from './env.validation';

describe('Validación de variables de entorno', () => {
  // Configuración ficticia válida para las pruebas.
  const configuracionValida = {
    DATABASE_URL: 'postgresql://test:test@localhost:5432/inventario_test',
    JWT_SECRET: 'clave-ficticia-segura-para-pruebas-unitarias',
  };

  it('01 - acepta una configuración válida', () => {
    const resultado = validarEntorno(configuracionValida);

    expect(resultado.DATABASE_URL).toBe(configuracionValida.DATABASE_URL);
  });

  it('02 - establece el puerto predeterminado', () => {
    expect(validarEntorno(configuracionValida).PORT).toBe(3000);
  });

  it('03 - establece la expiración JWT predeterminada', () => {
    expect(validarEntorno(configuracionValida).JWT_EXPIRES_IN_SECONDS).toBe(
      28800,
    );
  });

  it('04 - rechaza DATABASE_URL ausente', () => {
    expect(() =>
      validarEntorno({
        JWT_SECRET: configuracionValida.JWT_SECRET,
      }),
    ).toThrow('DATABASE_URL');
  });

  it('05 - rechaza DATABASE_URL vacía', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        DATABASE_URL: '',
      }),
    ).toThrow('DATABASE_URL');
  });

  it('06 - rechaza una conexión que no sea PostgreSQL', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        DATABASE_URL: 'mysql://test:test@localhost/inventario',
      }),
    ).toThrow('DATABASE_URL');
  });

  it('07 - rechaza una URL sin servidor', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        DATABASE_URL: 'postgresql://',
      }),
    ).toThrow('DATABASE_URL');
  });

  it('08 - rechaza JWT_SECRET ausente', () => {
    expect(() =>
      validarEntorno({
        DATABASE_URL: configuracionValida.DATABASE_URL,
      }),
    ).toThrow('JWT_SECRET');
  });

  it('09 - rechaza una clave JWT demasiado corta', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        JWT_SECRET: 'corta',
      }),
    ).toThrow('JWT_SECRET');
  });

  it('10 - rechaza una clave JWT compuesta por espacios', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        JWT_SECRET: ' '.repeat(32),
      }),
    ).toThrow('JWT_SECRET');
  });

  it('11 - transforma el puerto a número', () => {
    expect(
      validarEntorno({
        ...configuracionValida,
        PORT: '8080',
      }).PORT,
    ).toBe(8080);
  });

  it.each(['0', '-1', '65536', 'abc', '3000.5'])(
    '12 - rechaza el puerto inválido %s',
    (puerto) => {
      expect(() =>
        validarEntorno({
          ...configuracionValida,
          PORT: puerto,
        }),
      ).toThrow('PORT');
    },
  );

  it('13 - transforma la expiración JWT a número', () => {
    expect(
      validarEntorno({
        ...configuracionValida,
        JWT_EXPIRES_IN_SECONDS: '3600',
      }).JWT_EXPIRES_IN_SECONDS,
    ).toBe(3600);
  });

  it.each(['0', '59', '-1', 'abc', '60.5'])(
    '14 - rechaza la expiración JWT inválida %s',
    (expiracion) => {
      expect(() =>
        validarEntorno({
          ...configuracionValida,
          JWT_EXPIRES_IN_SECONDS: expiracion,
        }),
      ).toThrow('JWT_EXPIRES_IN_SECONDS');
    },
  );

  it('15 - acepta credenciales administrativas válidas', () => {
    const resultado = validarEntorno({
      ...configuracionValida,
      ADMIN_EMAIL: 'admin@example.com',
      ADMIN_PASSWORD: 'Prueba12345',
    });

    expect(resultado.ADMIN_EMAIL).toBe('admin@example.com');
  });

  it('16 - rechaza un correo administrativo inválido', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        ADMIN_EMAIL: 'correo-invalido',
        ADMIN_PASSWORD: 'Prueba12345',
      }),
    ).toThrow('ADMIN_EMAIL');
  });

  it('17 - rechaza una contraseña administrativa corta', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: '123',
      }),
    ).toThrow('ADMIN_PASSWORD');
  });

  it('18 - permite deshabilitar el administrador inicial', () => {
    const resultado = validarEntorno({
      ...configuracionValida,
      ADMIN_EMAIL: '',
      ADMIN_PASSWORD: '',
    });

    expect(resultado.ADMIN_EMAIL).toBeUndefined();
    expect(resultado.ADMIN_PASSWORD).toBeUndefined();
  });

  it('19 - rechaza correo administrativo sin contraseña', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        ADMIN_EMAIL: 'admin@example.com',
      }),
    ).toThrow('ADMIN_PASSWORD');
  });

  it('20 - rechaza contraseña administrativa sin correo', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        ADMIN_PASSWORD: 'Prueba12345',
      }),
    ).toThrow('ADMIN_EMAIL');
  });

  it('21 - deshabilita el proxy de forma predeterminada', () => {
    expect(validarEntorno(configuracionValida).TRUST_PROXY).toBe('0');
  });

  it('22 - permite habilitar un proxy autorizado', () => {
    expect(
      validarEntorno({
        ...configuracionValida,
        TRUST_PROXY: '1',
      }).TRUST_PROXY,
    ).toBe('1');
  });

  it('23 - rechaza una configuración de proxy inválida', () => {
    expect(() =>
      validarEntorno({
        ...configuracionValida,
        TRUST_PROXY: '2',
      }),
    ).toThrow('TRUST_PROXY');
  });

  it('24 - conserva los orígenes CORS configurados', () => {
    const resultado = validarEntorno({
      ...configuracionValida,
      CORS_ORIGIN: 'https://inventario.example.com',
    });

    expect(resultado.CORS_ORIGIN).toBe('https://inventario.example.com');
  });

  it('25 - no expone secretos en los mensajes de error', () => {
    const secreto = 'privado';

    expect(() =>
      validarEntorno({
        ...configuracionValida,
        JWT_SECRET: secreto,
      }),
    ).toThrow(/^Configuración de entorno inválida: JWT_SECRET$/);
  });
});
