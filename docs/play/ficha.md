# Ficha de Play Store (borrador, sin cuenta abierta)

## Textos

- **Nombre (30):** Changuito
- **Descripción corta (80):** Dónde te conviene comprar, con los precios oficiales de tu zona.
- **Descripción larga:**

  Changuito compara los precios de supermercado de tu zona con los datos
  oficiales de SEPA (Secretaría de Comercio).

  - Armá tu lista y mirá en qué súper sale menos.
  - Mirá las promos cerca tuyo y las de tu banco.
  - Anotá tus gastos y repartilos con tu hogar.
  - Anotá lo que comés: escaneá el código o sacale foto a la tabla del envase.

  El precio de un producto es por cadena para todo el país, no por sucursal, y
  puede diferir de la góndola. Changuito no es un sitio del Estado ni de ningún
  supermercado.

Antes de publicar, sacar de la lista lo que la primera versión no tenga (por
ejemplo, el hogar compartido, que necesita cuenta).

## Datos de la ficha

- Categoría: Compras.
- Política de privacidad: https://precios-sepa-api-803135877045.us-central1.run.app/privacidad
- Contacto: el mismo mail que figura en la página de privacidad.
- Ícono de 512 px: `frontend/public/icon-512.png`.

## Seguridad de los datos (formulario, borrador)

Revisar contra lo que esté encendido el día de publicar.

| Dato | Se junta | Para qué |
|---|---|---|
| Ubicación | No sale del teléfono como posición exacta: se usa para elegir la zona. Confirmar qué manda la API de promos. | Zona |
| Fotos de tickets | Solo si la lectura está encendida: se mandan a Google Gemini y no se guardan | Cargar el gasto |
| Foto de la tabla | Solo si la lectura está encendida: se manda a Google Gemini y no se guarda | Cargar el producto |
| Cuenta, mail, nombre | No en la primera versión (sin inicio de sesión) | - |
| Publicidad y analítica de terceros | No hay | - |

## Falta

- Capturas del teléfono (mínimo 2) e imagen destacada de 1024 x 500.
- Cuestionario de clasificación de contenido (se completa en la consola).
- Las 12 personas para la prueba cerrada de 14 días.
