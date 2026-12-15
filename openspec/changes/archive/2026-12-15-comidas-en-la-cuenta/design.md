## Context

- `espacio.py` sincroniza registros por espacio, con una versión por escritura y lápidas para los borrados. `TIPOS_DEL_TELEFONO` ya incluye gasto, pago entre miembros, rubros, fijos, ítem de lista y fundador. El espacio personal se llama `p_{uid}`.
- `utils/sincronizar.ts` sube los pendientes en tandas de 50, trae los cambios desde la última versión y gana el servidor.
- Topes globales por día: 15.000 escrituras y 40.000 lecturas, debajo de la cuota gratis de Firestore. Cada registro pesa como mucho 16 KB.
- `CUENTAS_ACTIVAS` está en modo prueba.

## Goals / Non-Goals

**Goals:**
- No perder nunca el registro de comidas de alguien con sesión.
- Gastar pocas escrituras: un día de comidas es un registro, no una escritura por anotación.

**Non-Goals:**
- Compartir comidas con el hogar o con otras personas.
- Respaldo sin cuenta (exportar un archivo).

## Decisions

### Un registro por día
Los tipos nuevos:
- `comidas_dia`, con id `cd-AAAA-MM-DD` y datos `{ fecha, anotaciones }`;
- `comidas_metas`, con id `cm`;
- `producto_propio`, con id `pp-{id}`;
- `comida_guardada`, con id `cg-{id}`.

Editar un día reescribe su registro. Un día con 15 anotaciones son unos 4 KB, dentro de los 16 KB. Un día vacío se sube como borrado y deja lápida. Un año de uso diario son unos 370 registros.
- **Alternativa descartada:** un registro por anotación. Multiplica por 15 las escrituras y las lecturas de un teléfono nuevo.

### Solo en el espacio personal
- En `validar_registro`, los tipos de comidas se aceptan solo si `conocidos is None`, que es el espacio personal, y se rechazan con `dato_invalido` en un hogar.
- En el teléfono, la sincronización de comidas va siempre contra `p_{uid}`, aunque el espacio actual sea un hogar. Es un segundo ciclo con su propia versión guardada (`changuito.comidas.version.v1`).

Las dos protecciones son independientes. Si una falla, la otra ataja.

### Validación en la API
`_comidas_dia_valido` exige:
- una fecha válida y no más de un día en el futuro;
- como mucho 60 anotaciones;
- en cada una: nombre de hasta 120 caracteres, gramos entre 1 y 5.000, un momento conocido o ninguno, y `por100` que pase `nutricion.tabla_valida`.

Los productos propios y las comidas guardadas usan la misma validación por anotación o por tabla. El tope `registros_comidas_por_espacio` es de 1.500, con un mensaje que dice que lo nuevo queda en el teléfono.

### Conflictos
Gana el servidor, como en gastos. Si dos teléfonos editan el mismo día sin conexión, el último que sube pisa al otro. Para no perder anotaciones, al bajar un día que el teléfono tiene pendiente se juntan las anotaciones por `id`, y después se vuelve a subir el día unido.

### Borrar
"Borrar todo lo de Mis comidas" con sesión sube un borrado por cada registro de comidas del espacio personal. Borrar la cuenta ya borra su espacio personal.

## Risks / Trade-offs

- Cuota de Firestore → un usuario activo hace unas 20 escrituras por día. Con los topes actuales alcanza para cientos de usuarios. Si se llega al tope, lo nuevo queda en el teléfono y se sube al día siguiente.
- Datos de salud en la nube → son personales. Firestore los guarda con el mismo acceso que los gastos: solo el dueño. Se dice en Privacidad.
- Modo prueba → hasta abrir las cuentas, solo los uids permitidos tienen respaldo.
