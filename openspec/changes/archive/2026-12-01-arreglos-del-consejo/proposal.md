# Proposal

## Why

El consejo del 29-11 (`docs/consejo-de-negocio/`) encontró en producción cosas que hoy restan confianza o que van a ser un problema cuando la app tenga gente:

- **Portada sin zona elegida.** Arranca con un conteo nacional de promos y productos con el nombre cortado de SEPA ("REPELENT NARANJ AERO", "LECHE CHOCO"), algunos que no son de la compra semanal (un panel de mica, aires acondicionados).
- **"Ver un ejemplo" sin zona.** Recomienda la cadena más barata del país, que suele ser Maxi: un súper que la mayoría no tiene cerca.
- **Botón "Ticket" de la barra.** Muestra una cámara, pero mientras la lectura de fotos está apagada abre la carga de un monto a mano.
- **`GET /api/promos/productos`.** Manda en la dirección los productos de la compra de la persona y su zona. Eso queda en los registros de Cloud Run junto con la IP.
- **Texto sobre la foto del ticket.** Dice que "no se guarda en ningún lado", y no es exacto: Changuito no la guarda, pero Google la conserva un tiempo para controlar abusos.
- **Modelo de Gemini.** Se pide con el alias `gemini-flash-lite-latest`, que puede cambiar solo de modelo y de precio.
- **Respaldo de SEPA.** La fuente guarda solo los últimos 7 días y el crudo en BigQuery dura 3. Si la ingesta se cae una semana, ese hueco queda para siempre, porque no hay copia propia.

Todo se arregla sin gastar.

## What Changes

- **Sin zona, la portada pide dónde comprás:**
  - Arriba de las promos del día va "¿Dónde comprás?", con "Usar mi ubicación" y "Elegir barrio o localidad".
  - Las promos del país se muestran sin el conteo, solo de la compra semanal (sin "No alimentario" ni "Otros") y prefiriendo las que tienen el nombre completo.
- **Sin zona, nadie nombra una cadena ganadora:**
  - La tarjeta de tu compra en la portada y la cifra de Mi compra (lista propia o de ejemplo) invitan a elegir la zona en lugar de decir "te conviene X".
  - El total por cadena del país queda disponible plegado en "Todas las cadenas".
- **Botón central de la barra:**
  - Con la lectura de fotos apagada, muestra un ícono de anotar (🧾) y se llama "Anotar".
  - La cámara y "Ticket" vuelven solos cuando se prende la lectura.
- **Las promos de los productos de tu lista se piden por `POST /api/promos/productos`**, con los productos y la zona en el cuerpo. Se mantiene el `GET` un tiempo para versiones abiertas de la app.
- **El aviso de la foto y la página de privacidad dicen lo exacto:**
  - Changuito no guarda la foto.
  - Google la procesa en Estados Unidos y la puede conservar un tiempo limitado solo para detectar abusos.
  - Los datos personales se descartan.
- **Modelo de Gemini fijo:** un nombre de modelo concreto en lugar del alias `-latest`, en la lectura de tickets y en la interpretación de la canasta.
- **Copia del ZIP de SEPA de cada día:**
  - La ingesta guarda el ZIP del día en una carpeta de respaldo de la PC de ingesta, fuera del repo, con la fecha en el nombre.
  - Conserva los últimos 60 días: el ZIP pesa unos 305 MB, medido el 01-12.
  - Avisa si quedan menos de 10 GB libres, y en ese caso no sigue llenando el disco.

## Capabilities

### New Capabilities

(ninguna)

### Modified Capabilities

- `portada`: sin zona, la portada pide dónde comprás y no nombra una cadena ganadora; las promos del país van sin conteo y solo de la compra semanal.
- `tu-lista`: sin zona, la cifra de Mi compra invita a elegir la zona en lugar de nombrar la cadena más barata del país.
- `navegacion`: el botón central dice "Anotar" con un ícono de anotar mientras la lectura de fotos esté apagada.
- `mis-gastos`: el aviso antes de la primera foto dice que Google puede conservarla un tiempo para controlar abusos.
- `privacidad`: la página dice lo mismo sobre la foto, y los productos de tu compra no viajan en la dirección de ningún pedido.
- `datos-del-dia`: la ingesta guarda una copia del ZIP de SEPA de cada día.

## Impact

- **Frontend:**
  - `components/VidrieraPromos.tsx` y un componente nuevo "¿Dónde comprás?";
  - `components/TarjetaTuLista.tsx`;
  - `components/TuLista.tsx`;
  - `components/BarraCelular.tsx`;
  - `components/gastos/CargarTicket.tsx`;
  - `pages/PrivacidadPage.tsx`;
  - `api/client.ts`, `utils/avisos.ts`;
  - sus tests.
- **API:**
  - `main.py`: `POST /api/promos/productos`;
  - `mapa_promos.py`: filtro de la vidriera sin zona;
  - `tickets.py` e `interpretar_canasta.py`: modelo fijo;
  - sus tests.
- **Ingesta:** `orquestacion/scripts/descargar_sepa.py`, con test. El primer día se mide el tamaño del ZIP.
- **Sin cambios** en BigQuery, en el costo ni en dbt.
- **Fuera de este change:** los términos y condiciones (los tiene que revisar un abogado); prender las señales y la lectura de tickets.
