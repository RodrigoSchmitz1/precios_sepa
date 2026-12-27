# Design

## Context

- `titularDelProducto` ya decide el caso (zona o país; igual, casi igual, diferencia, una cadena, ninguna, sin precio creíble, sin respaldo) y `promosQueConvienen` qué ofertas ganan. Se reutilizan.
- Las fotos recortadas ya existen: `utils/figurita.ts`, con la mediana de 480.
- La maqueta usa cinco productos con nombre corto escrito a mano y precios reales del 23-12-2026. No cubre todos los casos. Donde no coincide, mandan las especificaciones.

## Goals / Non-Goals

**Goals:** saber dónde sale menos sin bajar; sumarlo con un toque; una sola comparación en lugar de cuatro.

**Non-Goals:** cambiar cálculos o umbrales; pedidos nuevos a la API; cambiar la ficha de Mi compra.

## Decisions

1. **Una función pura, `utils/detalleDeProducto.ts`, arma toda la pantalla**: el precio de arriba, las filas con su diferencia, el título, lo plegado y la frase para compartir. Así ninguna parte puede contradecir a otra. El precio de arriba es la base de todas las barras.
2. **La oferta pasa a ser el precio grande.** Hoy el titular no cambia y la oferta va en una línea aparte. Vale solo la que ya ganaba ahí: vigente, cerca, de un súper y sin llevar más de una. Al lado va el precio de lista tachado. Las otras hasta 3 quedan plegadas, también las de compra múltiple y las de mayoristas, que nunca son el precio grande.
3. **La cadena con la oferta aparece una vez, con la sucursal.** La oferta es de una sucursal y el resto de la lista es de cadenas enteras: la fila lo dice, y su precio de lista ya está tachado arriba. Los otros formatos de esa empresa siguen en su fila.
4. **La barra es la diferencia, no el precio**, y arranca en cero. La escala es el mayor entre la diferencia más grande y un 35% del precio de arriba, así un 2% se ve como un 2%. El texto "+ $ 560" va siempre: la barra es decorativa para un lector de pantalla.
5. **Se agrupa por precio igual, sin importar la empresa.** Decir "Disco y Jumbo $ 4.500" no oculta nada, porque cobran lo mismo. La regla anterior evitaba juntar empresas con precios distintos, y eso se mantiene. No se juntan un precio creíble con uno que no lo es, ni precios de fechas distintas, ni un súper con una farmacia o una tienda online. `agruparFormatos` sigue para quien lo use.
6. **La cantidad de sucursales sale de la lista** y se dice solo si son menos de 3, que es cuando cambia cómo leer el precio.
7. **Lima solo donde hay ahorro:** la fila más barata y el precio en oferta. Con "casi lo mismo" no hay fila destacada.
8. **"La última vez" sale de `leerGastos`**: la compra más reciente de los últimos 90 días, con el producto vinculado, de un ticket con foto o de una compra online que no sea estimada. El precio es `importe / cantidad`. Dice "La última vez salió" y no "Lo pagaste", porque en un hogar pudo comprarlo otra persona. No usa el mes de ejemplo. Si hoy sale más, no se comenta. No se sabe si los descuentos del pie del ticket alcanzaban al producto: con descuentos, dice "antes de descuentos".
9. **Volver usa el historial** si se llegó desde la app, y si no va a `/lista`. El texto es "Volver" en el primer caso y "Mi compra" en el segundo.
10. **En el celular, el detalle lleva su propio encabezado**, como "En el súper". La zona, que estaba en el encabezado general, se ve y se cambia en el título de la lista.
11. **El nombre es el de `nombreLegible`**, en hasta 3 líneas, y baja de tamaño si es largo. La maqueta muestra nombres más cortos que los reales. "En SEPA figura como" y el código van en "Sobre este precio", plegado al pie, con las explicaciones que hoy están sueltas.
12. **Sumar hace volar la foto hasta el changuito de la barra.** Es el único efecto de la pantalla: `transform` y `opacity`, una sola vez, y no demora el botón. Con "Reducir movimiento" no hay vuelo.
13. **Nutrición y mayoristas conservan lo que hoy dicen**: el precio de la proteína y "todavía no tenemos su tabla", y cuánto sale contra el súper más barato. La maqueta los omite.
14. **En la computadora**, dos columnas: el producto, el precio y el botón a la izquierda; la lista a la derecha.

## Risks / Trade-offs

- [El precio grande es de una sola sucursal] → se dice la dirección y la distancia al lado, y el de lista tachado.
- [Una foto recortada sale mal] → `figurita` ya muestra la foto entera en ese caso; va en un marco blanco.
- [Se pierde la tira de puntos] → las barras muestran lo mismo con el nombre de cada cadena.
- [Un ticket mal leído da un "última vez" falso] → solo cuentan líneas vinculadas, y no se muestra si el precio es menos de la mitad o más del doble del de hoy.

## Migration Plan

Solo cambia el frontend. Las direcciones siguen iguales y no se tocan los datos guardados. Volver atrás es volver a la revisión anterior.
