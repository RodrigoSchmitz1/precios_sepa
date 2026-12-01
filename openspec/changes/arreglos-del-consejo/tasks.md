# Tasks

## 1. Sin zona

- [x] 1.1 `mapa_promos.vidriera()` sin coordenadas: sacar los rubros "No alimentario" y "Otros" de fuertes y filas, y ordenar las fuertes con nombre completo primero. Tests en `api/test_vidriera.py`: el panel de mica no aparece sin zona, aparece con zona, y un nombre completo gana a uno cortado con el mismo descuento.
- [x] 1.2 Componente `PreguntaZona` ("¿Dónde comprás?", "Usar mi ubicación", "Elegir barrio o localidad"). Va arriba de las promos del día solo con la zona ya leída y sin zona. `VidrieraPromos` sin zona: sin el conteo y sin el cartel viejo. Tests.
- [x] 1.3 `TarjetaTuLista` sin zona: no nombra cadena, dice cuántos productos tiene la lista e invita a elegir la zona. `TuLista` sin zona: la cifra de arriba pasa a ser la invitación, y los totales del país quedan en "Todas las cadenas". Vale para la lista propia y la de ejemplo. Tests: el ejemplo sin zona no nombra a Maxi.

## 2. Barra y privacidad

- [x] 2.1 `BarraCelular`: "🧾 Anotar" mientras `fotos` sea falso o no se sepa, y "📷 Ticket" con `fotos` verdadero. Actualizar `BarraCelular.test.tsx`.
- [x] 2.2 Textos de la foto en `CargarTicket.tsx` y `PrivacidadPage.tsx`: Changuito no la guarda y Google puede conservarla un tiempo para detectar abusos; sin "no se guarda en ningún lado". Actualizar `GastosPage.test.tsx` y el test de la página de privacidad.
- [x] 2.3 `POST /api/promos/productos` con las mismas validaciones y respuesta; el `GET` sigue. `obtenerPromosDeProductos` pasa al `POST`. Tests de la API (`POST` válido, más de 100 productos da 422, coordenadas fuera de rango dan 422) y del cliente.
- [x] 2.4 Modelo de Gemini fijo: listar los modelos con la clave, fijar en una constante el estable al que apunta hoy el alias y usarla en `tickets.py` e `interpretar_canasta.py`. Test de que ninguno usa `-latest`.

## 3. Respaldo de SEPA

- [x] 3.1 `descargar_sepa.py`:
  - copiar el ZIP del día a `SEPA_RESPALDO` como `sepa_AAAA-MM-DD.zip`;
  - retención de 60 días (el ZIP pesa ~305 MB);
  - no copiar con menos de 10 GB libres;
  - una falla de la copia no corta la ingesta.

  Tests sin red (carpetas temporales): copia con nombre por fecha, borra solo lo de más de 60 días, no copia con poco espacio (simulado) y un error de copia no corta.
- [x] 3.2 Medir el tamaño del ZIP en una corrida real o con el último descargado. Si pasa de ~300 MB, bajar la retención a 60 días. Anotar en `docs/DECISIONES.md` y en `orquestacion/` cómo copiar la carpeta a otro disco.

## 4. Verificación

- [x] 4.1 API: `unittest` completo. Frontend: `tsc -b`, `eslint`, `vitest`, `build`.
- [x] 4.2 Recorrido en WebKit a 414 px:
  - sin zona: portada con la pregunta, sin conteo y sin productos no alimentarios; "Ver un ejemplo" sin nombrar cadena; botón "Anotar";
  - con Palermo: todo como antes.

  Revisar en las solicitudes de red que las promos de la lista salen por `POST`.
