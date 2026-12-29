## Why

SEPA no trae Coto desde el 20-12-2026 (último precio, el del 19). Con `dias_maximos_arrastre: 2`, Coto salió de los precios al tercer día y el sitio no lo dice: "el más bajo cerca tuyo" compara sin Coto como si fuera el mercado completo.

Dos días es un tope muy corto para lo que cambian los precios. Medido sobre los ZIP de Coto del 1 al 19-12 (medianas entre pares de días con la misma separación):

| Separación | Productos con otro precio de lista | Cambian más de 5 % |
|---|---|---|
| 2 días | 2,8 % | 2,3 % |
| 7 días | 7,0 % | 5,1 % |
| 10 días | 9,2 % | 7,1 % |
| 14 días | 12,8 % | 9,6 % |

## What Changes

- El tope pasa de 2 a **7 días**: una cadena que falta sigue en la comparación con su último precio.
- Dentro del tope **no hay aviso general**. La fecha sigue junto al precio en el detalle del producto ("precio del 19/12").
- Pasado el tope, el sitio avisa: "Sin Coto en la comparación: su último precio en SEPA es del 19/12."
- `dbt test` falla una vez por cada ausencia, el día en que la cadena pasa el tope. El control del día anterior queda igual y sigue avisando el primer día.
- Una cadena ausente hace más de 30 días deja de anunciarse.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `datos-del-dia`: tope de 7 días, aviso solo de las cadenas que lo pasaron, y una sola falla del pipeline por ausencia.

`mismo-producto` no cambia: los precios arrastrados siguen contando en la brecha y llevan su fecha.

## Impact

- dbt: variables `dias_maximos_arrastre` y `dias_maximos_arrastre_mayorista` en 7, retención de `int_precio_producto_cadena` de 7 a 14 días, modelo nuevo `historico_cadenas_ausentes`, test nuevo.
- Ingesta: `RETENCION_MINIMA_POR_TABLA` en `ingesta_backfill.py` a 14. La PC de ingesta tiene que bajar el cambio.
- API: `/api/datos/cadenas-de-otro-dia` suma `ausentes`.
- Frontend: `utils/cadenasDeOtroDia.ts` y el componente del aviso. No se edita `MismoProductoPage`.
- BigQuery: unas consultas chicas más por corrida y unos 200 MB más de almacenamiento. Ninguna consulta por visita.
- **Coto:** este cambio no asegura que vuelva ahora. Sus filas del 19 ya pasaron la retención de 7 días, y con datos del 27 en adelante supera el tope: lo esperable es ver el aviso.
- Fuera de alcance: el aviso según la zona, Tu lista y las tiendas online.
