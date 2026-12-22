# Gastos y Tarjetas con el estilo nuevo

## Why

Mis gastos y Tarjeta son las pantallas que más se usan después de Inicio y todavía parecen una plantilla: tarjetas blancas iguales, una debajo de la otra. Rodrigo aprobó una maqueta con una idea propia para cada una, a partir de piezas de 21st.dev.

**Referencia visual:** `docs/maquetas/gastos-estilo/index.html` (también en https://claude.ai/artifact/84bupG5cLR3X3QxFP4DDzb).

## What Changes

**Mis gastos**

- **La pila de láminas:** una lámina de color por rubro, más alta cuanto más se gastó. Se abre al tocarla y muestra sus gastos. Es el efecto fuerte de la pantalla.
- **Quien anota solo súper** ve la pila por rubro de producto (Almacén, Lácteos…), para que nunca sea una sola lámina.
- **El total del mes en cifra de cartel**, sin el panel oscuro, con lo ahorrado y lo que falta que devuelvan.
- **"Por rubro" o "Por día"** para mirar los mismos gastos de dos formas.
- **"Anotar" sube como hoja.** Al guardar, la lámina de ese rubro crece.
- **El saldo del hogar** se ve como una barra con lo que puso cada uno.
- El resto (inflación, semana a semana, gastos fijos, presupuesto, Excel) queda en filas al final.

**Tarjetas**

- **La rueda en 3D:** las tarjetas se giran deslizando y muestran el dorso al tocarlas. Es el efecto fuerte de la pantalla.
- **Las cuotas como bloques:** un bloque de color por compra y por mes. Se recorren los meses con el dedo.
- **"Lo que compres hoy lo pagás en enero"**, según el cierre de cada tarjeta. *Nuevo.*
- **La promo del súper de cada tarjeta**, si la persona dice de qué banco es. *Nuevo.*

**Entre las dos**

- **Pestañas "Gastos" y "Tarjetas"** arriba, en lugar de los títulos. *Nuevo.* Tarjetas sigue también en "Más".
- Los emojis de las dos pantallas pasan a iconos.

Fuera de alcance:

- Los cálculos, lo que se guarda y la sincronización, salvo el banco de la tarjeta, que es opcional.
- Leer y revisar un ticket, y su resultado (`ticket-con-estilo-nuevo`).
- Tu mes y los gastos especiales por dentro.
- La API, BigQuery y el pipeline.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `mis-gastos`: el resumen y el panel del mes, los movimientos por día, y se suman la pila y la hoja de anotar.
- `tarjeta-de-credito`: la tarjeta dibujada y lo que viene; se suman cuándo se paga lo de hoy, el banco y su promo.
- `navegacion`: las pestañas y qué queda marcado al estar en Tarjetas.
- `paneles-personales`: la cifra principal ya no exige un panel oscuro.

## Impact

- **Frontend:** `pages/{GastosPage,TarjetaPage}.tsx`; `components/gastos/*` menos el ticket; `components/tarjeta/*`; `components/hogar/TarjetaSaldo.tsx`; `utils/{tarjetaCredito,bloquesDeGastos,secciones}.ts`; `index.html`, para sumar "US" a la letra de las cifras.
- **Tests:** `GastosPage.test.tsx` (1.437 líneas), `TarjetaPage.test.tsx`, `hogar.test.tsx` y los e2e `ciclo` y `hogar`.
- **Dependencias nuevas:** ninguna. Usa `motion` y `lucide-react`, que suma `estilo-nuevo-e-inicio`.
- **Código de terceros:** ideas de cuatro piezas de 21st.dev, reescritas. Se deja el crédito en el código.
- **Depende de** `estilo-nuevo-e-inicio`, que tiene que estar en un commit.
