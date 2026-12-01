# Design

## Context

Los arreglos salen del consejo del 29-11; el porqué está en `proposal.md`. Estado actual:

- **Vidriera de promos.** `GET /api/promos/vidriera` sin coordenadas devuelve la vidriera nacional, cacheada por índice y día en `_vidriera_nacional` (`api/main.py`), que arma `mapa_promos.vidriera()`. El frontend (`VidrieraPromos.tsx`) muestra "En todo el país · N promos vigentes" y un cartel que invita a elegir la zona.
- **Cifra sin zona.** `vistaDeLista()` devuelve `alcance: "pais"` sin zona, y `cifraDeLista()` toma la cadena más barata del país. Así nombra a Maxi, que sigue compitiendo igual que el resto por decisión del 20-10. La portada (`TarjetaTuLista`) y Mi compra (`TuLista`) usan esa misma cifra.
- **Barra del celular.** `BarraCelular.tsx` dibuja "📷 Ticket" fijo. Si la lectura de fotos está prendida lo dice `GET /api/gastos/configuracion` (`fotos`), que Mis gastos ya lee.
- **Promos de los productos.** `obtenerPromosDeProductos` (`api/client.ts`) hace `GET /promos/productos?ids=…&latitud=…&longitud=…`. Lo usan Mi compra, el detalle del producto y los avisos.
- **Modelos de Gemini.** `tickets.py` e `interpretar_canasta.py` usan `MODELO = "gemini-flash-lite-latest"`.
- **Ingesta.** `descargar_sepa.py` baja `sepa_dia.zip` a `_temp_descarga`, extrae los comercios objetivo y borra la carpeta temporal.

## Goals / Non-Goals

**Goals:**
- Que nada de lo que se ve sin zona recomiende una cadena que quizás no tenés cerca ni muestre un conteo que no sirve.
- Que los textos de privacidad sean exactos.
- Que la lista de compras no quede en los registros del servidor.
- Tener una copia propia de cada día de SEPA, sin costo.

**Non-Goals:**
- Términos y condiciones: los tiene que revisar un abogado.
- Prender las señales anónimas o la lectura de tickets.
- Limpiar los nombres abreviados de SEPA en toda la app. Acá solo se prefieren los nombres completos en la vidriera sin zona.
- Respaldar fuera de la PC de ingesta (nube o disco externo). Queda como paso manual, documentado.

## Decisions

**Sin zona no hay cadena ganadora, en lugar de excluir a Maxi.** Sacar a Maxi del ranking del país contradice la decisión del 20-10, y el problema es más general: sin zona, cualquier cadena del país puede no estar cerca. Por eso la portada y Mi compra piden la zona. Los totales del país quedan plegados, para quien los quiera mirar. Alternativa descartada: filtrar los "mayoristas", que pide una lista de formatos que SEPA no trae.

**La pregunta "¿Dónde comprás?" reutiliza la zona existente.** Un componente `PreguntaZona` llama a `usarUbicacion()` y abre el mismo selector de la cabecera (`elegir`). No hay estado nuevo. Va arriba de "Las promos del día" solo cuando `lista` (la zona guardada ya se leyó) es verdadero y no hay zona, así no parpadea al cargar.

**El filtro de la vidriera sin zona se hace en la API.** En `mapa_promos.vidriera()`, cuando no hay coordenadas:

1. **Rubros:** saca "No alimentario" y "Otros" de las fuertes y de las filas por rubro.
2. **Nombres:** al elegir las fuertes, ordena primero las promos con nombre completo (marca o tamaño en la descripción, por ejemplo " X 500 GRS" o la marca presente) y deja al final las de nombre cortado. No las saca: si no alcanzan, completa con las demás.
3. **Conteo:** se sigue devolviendo `total`, pero el frontend no lo muestra sin zona.

Hacerlo en la API mantiene chica la respuesta y la caché nacional sigue siendo una sola.

**Botón central según `fotos`.** `BarraCelular` lee la configuración con el mismo hook que Mis gastos, o la pide una vez y la guarda en el módulo:
- mientras no llega la respuesta, o con `fotos: false`, muestra "🧾 Anotar";
- con `fotos: true`, muestra "📷 Ticket".

**`POST /api/promos/productos`**, con cuerpo `{ids: [...], latitud, longitud}` y las mismas validaciones (hasta 100 productos, rangos de coordenadas) y la misma respuesta. El `GET` queda para las versiones de la app ya abiertas en algún teléfono y se retira en un change posterior. El frontend pasa a usar solo el `POST`.

**Modelo fijo.** En la implementación se listan los modelos disponibles con la clave (llamada gratuita) para ver a qué modelo estable apunta hoy `gemini-flash-lite-latest`, y se fija ese nombre en una constante compartida. Así, cambiar de modelo pasa a ser una decisión, con su precio a la vista.

**Respaldo del ZIP.**
- **Dónde:** después de extraer, `descargar_sepa.py` copia `sepa_dia.zip` a `SEPA_RESPALDO` (variable de entorno; por defecto `~/respaldo_sepa`) como `sepa_AAAA-MM-DD.zip`, con la fecha de los datos.
- **Retención:** borra los `sepa_*.zip` de más de 60 días según la fecha del nombre (medido: ~305 MB por ZIP).
- **Espacio:** antes de copiar mira `shutil.disk_usage`; con menos de 10 GB libres no copia y lo avisa en el registro.
- **Fallas:** cualquier error de la copia se registra y no corta la ingesta.
- **Retención medida:** el ZIP del 01-12 pesó 304,8 MB, por arriba de los 300 MB previstos, así que la retención quedó en 60 días (antes se había planteado 120).

## Risks / Trade-offs

- **[Sin zona la app pierde su "wow" inmediato]** → "Ver un ejemplo" sigue funcionando y muestra los productos. Elegir la zona es un toque, y la ubicación del teléfono lo resuelve sola.
- **[El filtro de rubros saca alguna promo de comida mal categorizada]** → Solo afecta la vista sin zona. Las páginas por rubro y el mapa no cambian.
- **[El disco de la PC de ingesta se llena]** → El umbral de 10 GB y la retención lo evitan. La copia vive en la misma PC, así que no protege si esa PC se rompe: el paso manual de copiar la carpeta a otro lado queda documentado.
- **[Un teléfono con la app vieja llama al `GET`]** → El `GET` sigue respondiendo mientras tanto.

## Migration Plan

Se despliega junto con la API y el frontend. El respaldo arranca en la próxima ingesta, después de `git pull` en la PC de ingesta. Para volver atrás alcanza con revertir el commit; la carpeta de respaldo se puede borrar a mano.
