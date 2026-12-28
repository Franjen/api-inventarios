import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { AppService } from './app.service';


// Documenta que la ruta requiere autenticación JWT.
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Token de autenticación requerido o inválido',
})
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
