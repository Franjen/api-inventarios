# Auditoría de seguridad y protección de credenciales

## Objetivo

Verificar que el repositorio del proyecto Inventario Tecnológico no contenga credenciales reales expuestas en los archivos actuales ni en el historial de Git examinado.

## Herramientas utilizadas

- Gitleaks 8.30.1.
- Git.
- Windows PowerShell.
- Visual Studio Code.

## Resultados de la auditoría

| Indicador | Resultado |
|---|---:|
| Archivos actuales enumerados | 266 |
| Objetos históricos revisados | 356 |
| Valores sensibles comprobados | 5 |
| Coincidencias de secretos locales | 0 |
| Hallazgos de Gitleaks en historial | 3 |
| Hallazgos de Gitleaks en directorio local | 3 |

## Clasificación de hallazgos

- `src/auth/auth.controller.spec.ts`: contraseña ficticia utilizada para comprobar el rechazo de credenciales incorrectas.
- `test/auth.e2e-spec.ts`: contraseña ficticia utilizada en pruebas de autenticación HTTP.
- `README.md` inicial: parámetro de ejemplo perteneciente a una insignia de la plantilla NestJS, aparentemente ficticio y no asociado al proyecto.
- `.env`: configuración privada local excluida mediante `.gitignore`, sin registros de este archivo en el historial consultado.

## Medidas preventivas

- Exclusión de archivos de configuración privada.
- Uso de `.env.example` como plantilla pública.
- Almacenamiento de secretos de producción mediante variables de entorno de Render.
- Protección de contraseñas mediante hashing.
- Almacenamiento de contraseñas de Bruno como variables secretas.
- Renovación preventiva del secreto de firma JWT en producción.
- Conservación de las reglas de detección de Gitleaks.
- Generación de informes de auditoría fuera del repositorio.

## Alcance y limitaciones

La comparación de valores sensibles no encontró coincidencias de las credenciales locales actuales. Esta revisión complementa Gitleaks, pero no garantiza la detección de todos los secretos antiguos, codificados o exclusivos de otros entornos.

## Conclusión

No se identificaron credenciales reales del proyecto expuestas en los archivos e historial examinados. Se mantiene la revisión preventiva de seguridad antes de publicar nuevos cambios en GitHub.