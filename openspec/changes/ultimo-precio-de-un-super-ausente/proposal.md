## Why
Coto falta en SEPA desde el 20/12. A los siete días salió de la app, y quien está parado en un Coto ve solo un cartel. Sus últimos precios, los del 19/12, igual sirven para orientarse si se dice de qué día son.

Ese archivo está entero en la PC de ingesta: 14.804 productos, 121 sucursales y 11.114 ofertas por sucursal. SEPA trae la fecha de cada oferta de Coto ("DEL 03/12/2026 AL 28/02/2027"), y unas 4.900 siguen vigentes en enero.

## What Changes
- Un súper que falta se ve completo en Inicio, Ofertas, el buscador, la ficha y Mi compra, con sus últimos precios.
- Arriba de todo lo suyo va un cartel: "Precios del 19/12. Coto no los actualiza desde ese día y pueden haber cambiado."
- De sus ofertas se muestran solo las que dicen que siguen vigentes hoy. El resto se ve a precio de lista.
- Esos precios no deciden nada: no ganan "Te conviene", "el más bajo", Más barato ni Inflación.
- Dura hasta 60 días desde su último precio. Cuando el súper vuelve a publicar, el cartel se va solo.
- Sirve para cualquier súper que falte, no solo para Coto.

Fuera de esto: averiguar por qué Coto dejó de publicar y leer precios de su tienda online.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities
- `datos-del-dia`: un súper que pasó el tope se sigue mostrando, con su fecha y fuera de la comparación.

## Impact
- Ingesta: un script que toma del ZIP guardado el archivo del súper que falta y lo sube a una tabla chica.
- dbt: dos modelos chicos y `dias_maximos_aviso_ausente` de 30 a 60.
- API: `mismo_producto.py`, `mapa_promos.py` y las rutas de Ofertas suman esos precios aparte.
- Frontend: `textoDeAusente`, `PortadaCelular`, `OfertasCelular`, `Ficha`, `DondeComprar` y el buscador.
- BigQuery: subir el archivo no gasta cuota. Los modelos leen solo esa tabla, una vez por ausencia, con tope de 1 GiB. Ninguna consulta por visita.
- Necesita antes cerrar `avisar-cadena-ausente`, que toca los mismos requisitos.
