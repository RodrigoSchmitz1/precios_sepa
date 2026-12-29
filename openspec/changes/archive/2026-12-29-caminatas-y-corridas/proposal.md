# Proposal

## Why

Muchas personas caminan o corren y quieren anotarlo ("corrí 30 minutos a 6 min por km"). Fitness hoy solo registra comidas y peso: el ejercicio entra únicamente en la pregunta de actividad del perfil.

## What Changes

- En Hoy se puede anotar una caminata o una corrida con su tiempo y su ritmo (minutos por km). Solo esas dos: no hay lista de deportes.
- La app muestra la distancia y una estimación de las calorías según el último peso anotado.
- Es un dato aparte: no cambia la meta, ni el total comido, ni la estimación de gasto. El nivel de actividad del perfil ya cuenta ese ejercicio.
- Se respalda en la cuenta igual que el peso.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `fitness`: se agrega el registro de caminatas y corridas.

## Impact

- Frontend: una sección en Hoy, el cálculo, el guardado en el teléfono y la sincronización.
- API: un tipo de registro nuevo (`actividad`) con su validación en `api/espacio.py`.
- Página de privacidad: nombrar el dato nuevo.
- BigQuery: sin cambios ni consultas.
