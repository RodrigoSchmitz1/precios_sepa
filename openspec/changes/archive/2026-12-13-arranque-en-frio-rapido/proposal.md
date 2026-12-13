# Proposal

## Why

Cuando Cloud Run levanta una instancia nueva (después de un deploy o de un rato
sin tráfico), el primer visitante espera muchísimo: en la medición del 13-12 la
página sola tardó 14,6 s, `/api/zonas` 11 s y los primeros pedidos a la API
(mismo producto, canasta, cadenas de otro día, estado de gastos) unos 26 s. El
precalentado de `portada-rapida-en-el-celular` ahorra apenas ~1 s ahí
(`docs/DECISIONES.md`, "Portada rápida en el celular", Pendiente). Con poco
tráfico casi toda visita nueva cae en frío, así que es la primera impresión del
sitio para la mayoría.

## What Changes

- **Medir antes de tocar**: registrar en los logs del servicio cuánto tarda cada
  etapa del arranque (importar módulos, abrir clientes, cada carga de mart, cada
  índice) y sumar a la medición repetible un modo "en frío" que liste cada pedido
  de la API con su tiempo. Sin esto no se sabe qué parte de los 26 s es CPU,
  descarga de BigQuery o espera en cola.
- **Arranque más liviano**: importar recién cuando se usan las bibliotecas que la
  portada no necesita (Gemini, Firestore, tickets, etc.) y no hacer en el
  arranque nada que demore que la instancia acepte pedidos.
- **Cargas que no se pisan**: los marts que la portada pide en frío se cargan en
  un orden fijo y una sola vez, para que cuatro pedidos simultáneos no peleen por
  la única vCPU cargando cuatro tablas a la vez.
- **Cascada de la portada**: la vidriera sin zona no espera a `/api/zonas`.
- **Opciones de configuración de Cloud Run con costo a confirmar** (impulso de CPU
  al arrancar): se evalúan con números y se aplican solo con el OK de Rodrigo.
- Sin `min-instances` ni nada que deje una instancia prendida pagando.

## Capabilities

### New Capabilities
<!-- ninguna -->

### Modified Capabilities
- `rendimiento-de-la-portada`: suma un umbral para la primera visita a una
  instancia recién levantada y exige que la medición repetible informe el frío
  pedido por pedido y por etapa del arranque.

## Impact

- `api/main.py` (ciclo de vida, imports, `leer_tabla`, precalentado, candados de
  carga) y módulos importados al inicio (`interpretar_canasta`, `tickets`,
  `cuenta`, `fotos`, `senales`...).
- `frontend/src` (orden de pedidos de la portada) y
  `frontend/scripts/medir_portada.mjs`.
- `DEPLOY.md` y `docs/DECISIONES.md` (mediciones antes/después).
- Costo: cero en BigQuery (solo Storage Read API, ya en uso). Cualquier flag de
  Cloud Run que cambie la facturación queda fuera hasta que Rodrigo lo apruebe.
