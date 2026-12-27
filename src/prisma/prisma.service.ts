import {
  Inject,
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Servicio encargado de administrar la conexión
 * segura con PostgreSQL alojado en Supabase.
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    @Inject(ConfigService)
    config: ConfigService,
  ) {
    // Obtiene la cadena de conexión desde las variables de entorno.
    const databaseUrl = new URL(
      config.getOrThrow<string>('DATABASE_URL'),
    );

    // Evita que los parámetros SSL de la URL
    // sobrescriban la configuración explícita del certificado.
    for (const parametro of [
      'sslmode',
      'sslcert',
      'sslkey',
      'sslrootcert',
    ]) {
      databaseUrl.searchParams.delete(parametro);
    }

    // Construye la ruta del certificado oficial de Supabase.
    const certificatePath = resolve(
      process.cwd(),
      'certificates',
      'prod-ca-2021.crt',
    );

    // Lee el certificado público de la autoridad certificadora.
    const certificate = readFileSync(
      certificatePath,
      'utf8',
    );

    // Configura una conexión cifrada y validada.
    const adapter = new PrismaPg({
      connectionString: databaseUrl.toString(),
      ssl: {
        ca: certificate,
        rejectUnauthorized: true,
      },
      connectionTimeoutMillis: 10000,
    });

    // Inicializa Prisma Client con el adaptador PostgreSQL.
    // Inicializa Prisma con tiempos de espera adecuados
// para las transacciones concurrentes en Supabase.
super({
  adapter,
  transactionOptions: {
    // Tiempo máximo para obtener una transacción.
    maxWait: 10000,

    // Tiempo máximo de ejecución de la transacción.
    timeout: 20000,
  },
});
  }

  /**
   * Inicializa la conexión con la base de datos.
   */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /**
   * Libera los recursos al finalizar la aplicación.
   */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}