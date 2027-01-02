# Design

## Context

`api/fotos.py` busca cada foto en los catálogos de Carrefour, Jumbo, Vea y Día, y por último en Open Food Facts. Exige que el código del catálogo sea igual al pedido, letra por letra. `nutricion.py` y `tablas_usuarios.py` ya sacan los ceros; las fotos y el carrito, no.

Medido el 01-01-2027 con 330 productos:

| | Productos |
|---|---|
| Se pesan, nunca se buscan | 43 |
| Envasados con foto de catálogo | 264 |
| Envasados sin foto de catálogo | 23 |
| De esos 23, con ceros de relleno | 18 |
| De esos 18, con foto de catálogo sin los ceros | 17 |

Las fotos se compararon reducidas a 48 px. Jumbo y Vea: 212 de 212 iguales. Carrefour y Día: 27 de 134 casi iguales; otras son la misma imagen con otro encuadre. Probablemente muchas son de la marca.

## Goals / Non-Goals

**Goals:** ninguna foto casera; una imagen para los frescos más comunes; que una cadena se pueda apagar en minutos.

**Non-Goals:** resolver los derechos de las fotos de catálogo; disimular su origen; cubrir todo lo que se pesa.

## Decisions

**1. Los ceros se sacan en `item_en_catalogo`.** Ahí llegan fotos y carrito. Una función sola da las formas a probar, en orden:

- Sin los ceros y completado a 8 dígitos si queda más corto.
- Tal como vino.

No se repiten formas iguales, y un código sin ceros adelante sigue haciendo un solo pedido. La comparación con el catálogo sigue siendo exacta, pero sin contar los ceros de adelante de ninguno de los dos. Se había pensado una tercera forma, completada a 12 dígitos (código de Estados Unidos). Medida el 01-01-2027 (tarea 1.2) con 54 códigos reales de 9 a 12 dígitos contra Carrefour, Jumbo y Día: sin los ceros se encontraron 52; con 12 dígitos, 9, y ninguno que las otras no encontraran, ni siquiera en una sola cadena; tal como vino, 0 (4 pedidos fallaron por la red). Se sacó.

La memoria se sigue guardando por el código pedido.

**2. Open Food Facts se saca, no se filtra.** Reconocer una mano o una mesa necesita un modelo, y el beneficio es cerca del 2 % de los envasados. También se van su tiempo de espera especial y su mención en la atribución de fotos. Las pantallas de nutrición la siguen nombrando.

**3. La genérica la elige la API.** `GET /api/fotos/{id}` ya lo usan Inicio, Mi compra, Ofertas y Gastos, así que todas la reciben sin cambiar. Alternativa descartada: mandar el nombre desde el teléfono, que obliga a tocar cada pantalla y deja el producto en la dirección.

- El nombre y la categoría salen de los índices en memoria: primero Mismo producto y, si no está, el de promos.
- Si los índices todavía no están cargados, la foto no los carga: responde 503 y no anota nada. Una foto no puede provocar el arranque más caro.
- Orden: lo que se pesa va directo a la genérica. Un envasado la usa solo si ningún catálogo tiene foto, como "LECHUGA CRIOLLA" en bolsa.

**4. Reglas en un archivo de datos, `api/datos/fotos_genericas.json`.** Por imagen: clave, categorías que acepta, palabras que tienen que estar, palabras que la anulan, origen y licencia.

- Se compara con la misma normalización del buscador.
- Las categorías frenan "CEBOLLA EN ESCAMAS" (Otros condimentos). Las palabras que anulan frenan "papa" con "batata" o "puré".
- Las promos usan otros rubros ("Verduleria y frutas"); el archivo acepta los dos.
- Si dos imágenes coinciden, gana la que pide más palabras: "cebolla de verdeo" antes que "cebolla". Si empatan, no va ninguna.
- Ante la duda, ícono. Una foto equivocada es peor que ninguna.

**5. Las imágenes.** Las 48 frutas y verduras de `frutas_y_verduras.json` y unas 12 más de quesos, carnes, fiambres y frutos secos, elegidas por cuántas cadenas las venden. Dos tamaños WebP, 160 y 480 px, sobre blanco puro. No llevan marca, etiqueta, manos ni texto.

- Origen preferido: generadas por Rodrigo con Gemini, con el mismo pedido para todas. Alternativa: fotos CC0 o de dominio público.
- No se bajan de buscadores: tienen dueño igual que las de los súper.
- El repo es público, así que el origen y la licencia quedan anotados por imagen.

**6. Ícono por góndola.** `FotoProducto` recibe la categoría y usa `gondolaDe`. Sin categoría, un paquete genérico. Quien ya pasa su ícono lo conserva.

**7. Interruptor `FOTOS_APAGADAS`.** Variable de entorno con `carrefour`, `cencosud` y `dia`, separadas por comas. Afecta solo las fotos, no el carrito. Un nombre desconocido se informa en el registro y no frena el arranque. La copia que ya tiene un teléfono dura hasta 7 días; para el pedido de una cadena, lo que importa es que dejemos de servirlas.

## Risks / Trade-offs

- [Una genérica no es el producto exacto] → La atribución dice que las fotos de lo que se vende suelto son ilustrativas, y el nombre de la cadena queda al lado.
- [Una regla elige mal] → Muestra revisada a mano con todos los frescos del índice, y casos difíciles como tests.
- [Más pedidos a los catálogos por los códigos con ceros] → Sacar Vea quita un pedido a lo que no está en Carrefour ni Jumbo.
- [Cencosud apagada deja menos fotos] → Quedan Carrefour y Día, y después el ícono.
- [Las fotos de catálogo siguen sin permiso] → Queda dicho en la propuesta; este cambio no lo empeora ni lo arregla.

## Migration Plan

Dos entregas, cada una con OK de Rodrigo para commit y deploy:

1. Grupos 1 y 2 de las tareas: terminan con las fotos con manos y no necesitan imágenes nuevas.
2. Grupo 3: las genéricas, cuando estén aprobadas.

Vuelta atrás: la revisión anterior de Cloud Run. No hay datos que migrar.

## Open Questions

Ninguna que cambie lo que se construye. Cuáles son las 12 imágenes que no son frutas ni verduras lo decide la tarea 3.1 con el índice, y Rodrigo aprueba la lista.
