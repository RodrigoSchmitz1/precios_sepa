# Producto de consumo y crecimiento: notas para el consejo

Rol: líder de producto de consumo y crecimiento. Escrito el 29-11-2026, después de leer el dossier y los informes "Convi competidor de Changuito" y "Paneles de tickets e incentivos", las specs de `mis-gastos`, `portada`, `navegacion` y `promos-bancarias`, `api/tickets.py`, y de recorrer la app en producción en un celular de 375 px.

**Cómo leer esto.** **[Dato]** lleva fuente con enlace o dice qué vi en la app. **[Estimo]** es cálculo o criterio mío y puede errar por un factor de 2. No uso ni cito datos de Convi: de Convi solo describo qué funciones tiene, según el informe interno.

---

## 1. El trabajo que contrata la gente

Changuito hoy resuelve tres trabajos, que tienen frecuencias muy distintas. El orden importa, porque el que se repite más es el que arma el hábito.

| Trabajo | Frecuencia | Qué lo resuelve hoy | ¿Changuito lo hace mejor? |
|---|---|---|---|
| **A. "¿Dónde y con qué pago esta compra?"** | Semanal o quincenal, la compra grande. Más las reposiciones. | La app del banco o la billetera, las notas diarias de los medios ("los descuentos de hoy"), grupos de WhatsApp, la costumbre (el súper de la cuadra) | Puede hacerlo mejor: cruza la lista con la tarjeta, en la sucursal del usuario y gratis. Hoy no llega, porque solo hay 8 promos bancarias de Carrefour. |
| **B. "¿Esto está caro?"** | Esporádico, en la góndola o al ver una oferta | Precios Claros, la intuición, Ratoneando en el AMBA | Sí: el mismo EAN en todas las cadenas, con su historia |
| **C. "¿En qué se me va la plata?"** | Mensual (cuando cobra o cierra el mes) | Los movimientos de Mercado Pago o del banco, una planilla, nada | Sí, pero solo con tickets leídos. A mano no aporta casi nada. |

**El dato que decide el gancho.** En el súper, el ahorro grande está en **con qué pagás** y no en **dónde comprás**:

- **[Dato]** Los descuentos de bancos y billeteras van del 15 al 40%, con topes de $6.000 a $15.000 por semana ([Cuenta DNI, iProfesional](https://www.iprofesional.com/economia/468012-cuenta-dni-en-noviembre-todos-los-descuentos-reintegros-y-dias-para-ahorrar-hasta-40-por-ciento); [Mercado Pago, Los Andes](https://www.losandes.com.ar/economia/vuelve-el-reintegro-supermercados-mercado-pago-como-ahorrar-un-15-tus-compras-n5960724)).
- **[Dato]** Cuenta DNI pasó los 10 millones de usuarios a principios de 2026, según notas de prensa ([Infobae](https://www.infobae.com/economia/2026/01/02/cuenta-dni-todos-los-beneficios-y-descuentos-para-enero-de-2026/)).
- **[Dato, del propio proyecto]** Entre cadenas, la diferencia se mide en un dígito: Maxi sale un 5% menos que Carrefour, SuperChangomas un 4% menos y la mediana de "no tener opciones" es +9,3%. Una cadena cobra casi lo mismo en todo el país (±2-4%).

**[Estimo]** El trabajo A es el gancho, y es semanal. El B viraliza: es la curiosidad que se comparte. El C retiene a largo plazo, pero ocurre una vez por mes y no crea hábito. Un dato juega en contra de la frecuencia: **[Dato]** Worldpanel midió que la frecuencia de compra de los hogares cayó 8,2% interanual a fines de 2025, con canastas más chicas y visitas más espaciadas ([Infobae](https://www.infobae.com/economia/2026/03/30/consumo-en-baja-los-hogares-argentinos-compran-menos-y-eligen-cada-vez-mas-marcas-economicas/)). Hay que diseñar para **una visita por semana**, no por día.

---

## 2. El gancho y la retención

### Lo que vi en producción (29-11, en el celular)

1. **La primera impresión, sin zona, es ruido.** La portada no pide la zona y muestra "En todo el país · 101.191 promos vigentes". Las primeras son un repelente, un leberwurst, un panel de mica de 2000 W y, en "Lo mejor de Cooperativa Obrera hoy", cuatro aires acondicionados, con nombres abreviados de SEPA ("Jab liq conc cuid dp · Skip") y un aviso técnico arriba ("SEPA no publicó los precios de Farmacity y Simplicity del 28/11"). Nada de eso contesta "¿cuánto ahorro yo?".
2. **"Ver un ejemplo" sin zona elige un mayorista.** Recomienda "Maxi (Carrefour)" como la más barata del país, un mayorista que la mayoría no tiene cerca.
3. **El botón central promete algo que no hace.** "Ticket" tiene un ícono de cámara, pero abre la carga del monto a mano. En Mis gastos se lee: "Muy pronto vas a poder sacarle una foto al ticket".
4. **Con un monto a mano casi no hay premio.** Un monto sin renglones no alimenta "Podías ahorrar X", ni los rubros, ni "lo que más compraste", ni la inflación personal. De las cuatro recompensas del 27-11, tres necesitan la lectura de fotos. Lo que queda (el gasto por súper) ya lo muestra la app del banco.
5. **No hay ningún disparador externo.** El frontend no tiene service worker, ni push, ni mail, ni WhatsApp. "Tu lista esta semana" y los avisos de oferta solo aparecen si la persona se acuerda sola de abrir la app.

### ¿Alcanza con "información como premio por cargar tickets"?

**[Estimo] No, tal como está.** Hay tres razones:

- **Sin la lectura de fotos no hay información** que dar como premio.
- **El premio llega tarde.** Es un resumen mensual, y el esfuerzo (cargar) llega cada semana. Un hábito necesita recompensa en la misma sesión.
- **Nada trae a la persona de vuelta** para cargar el siguiente ticket.

**[Dato]** No hay evidencia pública de que la información sola sostenga el escaneo de tickets a escala. Las apps de compras retienen alrededor del 6% al día 7 y entre 2 y 3% al día 30, según datos de Adjust de 2025 tomados de un resumen secundario ([Promodo](https://www.promodo.com/blog/mobile-marketing-benchmarks); [Adjust](https://www.adjust.com/blog/what-makes-a-good-retention-rate/)). Hay que tomarlos como orden de magnitud.

La información sí alcanza **si cumple tres condiciones**: que llegue en el momento de decidir, que se pueda contar en pesos y que el ticket mejore la recomendación de la semana siguiente.

### El loop principal propuesto

| Paso | Qué pasa, concreto |
|---|---|
| **Disparador** | El día que el usuario dijo que hace la compra, a las 9 de la mañana, le llega: "Hoy martes: tu lista sale $48.900 en Día con Naranja X. Te devuelven $6.100 y te quedan $5.900 de tope". El canal es push o el canal de WhatsApp (ver punto 4). |
| **Acción** | Abre Mi compra, ajusta la lista y va. Se resuelve en un toque y en menos de 30 segundos. |
| **Recompensa** | En la misma sesión, una cifra en pesos: dónde, con qué tarjeta, cuánto paga en caja y cuánto le devuelven. Es lo que la competencia piensa cobrar. |
| **Inversión** | Después de comprar, saca la foto del ticket. Eso (1) actualiza "lo que ahorraste este mes", (2) descuenta el tope ya usado de cada promo y (3) suma a la lista de la semana siguiente lo que compra seguido. Así, la próxima recomendación es más precisa: **el ticket compra mejor información para la semana que viene**. |

En la semana 2 vuelve por el recordatorio y por la promo del día. En la semana 4, por el cierre del mes ("En noviembre ahorraste $X: $Y del banco y $Z de góndola"). En la semana 12, por lo que no tiene en otro lado: su inflación personal, el tope que le queda y la lista que se arma sola. El diferencial que nadie puede copiar sin tickets es **"te quedan $X de tope"**, y ya figura en el informe sobre Convi como idea.

---

## 3. Tickets sin pagar premios

Las ideas van ordenadas por impacto sobre esfuerzo.

1. **Prender la lectura de fotos antes de lanzar.** Es imprescindible: sin ella, el botón central es una promesa rota y tres de las cuatro recompensas no existen. El costo está más abajo. Impacto muy alto, esfuerzo bajo (está construida y testeada).
2. **Una recompensa inmediata por ticket**, no solo mensual. Al guardar: "En este ticket pagaste $41.200. Con tu Cuenta DNI el miércoles en Día te salía $35.800". La comparación por ticket ya está en la spec; falta sumarle la tarjeta y ponerla como pantalla de cierre. Impacto alto, esfuerzo bajo.
3. **El QR de ARCA como carga rápida y gratis**, en lugar del monto a mano. **[Dato]** El QR es obligatorio en los comprobantes electrónicos ([ARCA](https://www.arca.gob.ar/fe/qr/conceptos-generales.asp)) y, según el informe de paneles, trae fecha, CUIT del emisor, número y total, sin productos. **[Estimo]** Da monto exacto, cadena y fecha en un segundo, sin Gemini, y evita duplicados. Puede traer el documento del comprador: hay que descartarlo en el teléfono. Impacto medio, esfuerzo bajo.
4. **Pedir la foto en el momento justo.** Al día siguiente del día de compra: "¿Ya fuiste? Sacale foto al ticket antes de tirarlo". Impacto alto, esfuerzo bajo una vez que exista el disparador del punto 4.
5. **Completar el mes y las rachas.** "Tu noviembre está completo en 3 de 4 semanas" y "4 semanas seguidas". La tarjeta del mes para compartir se destraba con el mes completo. **[Dato]** En Fetch, los usuarios que juegan sostienen el escaneo semanal 10 puntos más que los que no ([Fetch](https://business.fetch.com/trends-and-insights/fetch-user-engagement-better-than-ever)). Impacto medio, esfuerzo bajo.
6. **El hogar como unidad.** Que las dos personas que hacen las compras sumen tickets al mismo mes, con un código de hogar que viaja en el link. Impacto medio, esfuerzo medio.
7. **Un sorteo con vía gratuita**, solo como último recurso si a los 3-6 meses los hogares estables quedan bajos.

**Nunca** pedir el ticket "para los estudios" en el flujo principal. El consentimiento para estudios va aparte y después, como ya está diseñado.

### Costo de la lectura de fotos

**[Dato]** `api/tickets.py` usa el alias `gemini-flash-lite-latest` y hace hasta 2 llamadas por ticket: leer y elegir candidatos. Precios oficiales por millón de tokens ([Google AI Studio](https://aistudio.google.com/docs/pricing)):

| Modelo | Entrada | Salida |
|---|---|---|
| 2.5 Flash-Lite | USD 0,10 | USD 0,40 |
| 3.1 Flash-Lite | USD 0,25 | USD 1,50 |
| 3.5 Flash-Lite | USD 0,30 | USD 2,50 |

En la capa gratuita, Google **usa el contenido para mejorar sus productos**, y eso choca con el aviso de la app ("la foto no se guarda"). **Hay que usar la capa paga.**

**[Estimo]** Supuestos: 1,5 fotos por ticket, unos 5.700 tokens de entrada entre las dos llamadas y unos 2.400 de salida.

| Modelo | Por ticket | 10.000 usuarios × 4 tickets/mes (40.000 tickets) |
|---|---|---|
| 2.5 Flash-Lite | ~USD 0,0015 | ~USD 60 por mes |
| 3.5 Flash-Lite | ~USD 0,008 (hasta 0,015 si razona) | ~USD 320-600 por mes |

Por usuario que carga, es de **0,6 a 6 centavos de dólar por mes**. Como referencia, Fetch le **paga** al usuario 2,5 centavos por ticket ([CNBC](https://www.cnbc.com/select/fetch-rewards-how-i-got-a-free-gift-card-for-scanning-receipts/)): leer un ticket cuesta entre 2 y 15 veces menos que premiarlo.

Recomendación: **fijar el modelo** (`-latest` puede cambiar solo de modelo y de precio), comparar 2.5 y 3.1 con 50 tickets reales de 5 cadenas, apagar el razonamiento, y poner una alerta de gasto en GCP (USD 50 por mes alcanza para la beta) y un límite de fotos por teléfono por día.

---

## 4. Viralidad y lanzamiento

### Lo que tiene que estar listo antes del primer video (condiciones de salida)

1. **Promos bancarias de las 6 cadenas grandes**: Carrefour, Coto, Día, Jumbo/Disco/Vea, ChangoMás y La Anónima. También las billeteras masivas (MODO, Mercado Pago, Cuenta DNI, Naranja X), **para el mes entero**. Con 8 promos de Carrefour, al que compra en Coto el gancho le queda vacío.
2. **La lectura de tickets prendida**, con el modelo fijado y el tope de gasto.
3. **Un primer minuto sin ruido**: onboarding de 3 pasos (zona, tus tarjetas, tu lista de ejemplo o desde un ticket) y portada limpia (ver punto 5).
4. **Un dominio propio.** La URL `precios-sepa-api-803135877045.us-central1.run.app` no se puede decir en un video, no se recuerda y no da confianza. Un .com.ar cuesta poco en NIC Argentina. Es una excepción chica a "nada pago", y la decide Rodrigo.
5. **Capacidad.** Hoy hay como máximo 3 instancias de 1 GiB. Un video que pega manda miles de visitas en una hora. Hay que hacer una prueba de carga antes y tener el plan de qué subir.
6. **Medición mínima prendida** (abajo). Lanzar a ciegas desperdicia la única primera impresión.

### Videos: formatos y mensaje

**[Dato]** WhatsApp llega al 93% de los internautas argentinos, Instagram al 86,7% y TikTok al 58,4% ([iProUP / Digital 2025](https://www.iproup.com/coffee-break/58251-redes-sociales-9-de-cada-10-argentinos-las-usa-y-estas-son-las-mas-utilizadas)).

**[Estimo]** Hay que priorizar Reels y TikTok para llegar, y WhatsApp para retener. Cuatro formatos:

1. **"Misma compra, dos súper, dos tarjetas"** (30 s). La misma bolsa y dos tickets reales. La cifra final, en pesos, incluye el reintegro. Cierre: "lo saqué de los precios oficiales que los súper están obligados a informar". Es el formato bandera.
2. **"¿Con qué pagás hoy?"** (15 s, serie semanal o diaria). El día, la mejor combinación de súper y billetera para una compra típica de la ciudad. Es contenido que se repite solo y alimenta el canal de WhatsApp.
3. **"El mismo producto, X% más caro a 5 cuadras"**, con barrio y ciudad. Rosario, Córdoba y Bahía Blanca (Cooperativa Obrera) son donde los comparadores del AMBA no llegan.
4. **"Le saqué foto al ticket de mi vieja"**: lo que gastó por rubro y "esto te salía $X menos el miércoles". Muestra el ticket sin explicarlo.

Nada de tutoriales de funciones ni gráficos de inflación.

**Mensaje único:** "Tu compra, en el súper y con la tarjeta que te sale menos. Gratis, sin cuenta, con precios oficiales."

### Loops para compartir

- **Canal de WhatsApp "Changuito: con qué pagar hoy".** Un posteo por día a las 8, sin datos personales y gratis. Es a la vez adquisición (se reenvía) y disparador de retención. **[Estimo]** Es la palanca más barata de todo este documento.
- **Tarjeta "En noviembre ahorré $X"** para estados de WhatsApp e historias, con el link. Solo con el mes completo de tickets, así empuja a cargar.
- **La lista del hogar y compartir una promo con vista previa** ya existen: falta ponerlos a un toque en cada tarjeta.

### Métricas objetivo, para medir sin cuentas

| Métrica | Definición | Meta en la beta y a 90 días [Estimo] |
|---|---|---|
| Activación | Primera sesión con zona elegida y total de su lista (o del ejemplo) visto | ≥ 35% de las visitas nuevas |
| Retención D7 / D30 | Volvió en la semana 2 / en la semana 5, sobre los activados | ≥ 15% / ≥ 7% (el doble de una app de compras típica, porque hay un disparador semanal) |
| Carga | % de activos semanales que cargaron 1 ticket o más esa semana | ≥ 20% |
| Hogares estables | 2 tickets por mes o más (la regla de Numerator) | ≥ 3-5% de los activos mensuales al mes 3 |
| Compartir | Links compartidos por cada 100 activos semanales | ≥ 5 |

**Cómo medirlo sin violar la privacidad:**

- **Cohortes anónimas.** Una vez por semana, el teléfono manda un solo evento sin identificador: `(semana de primer uso, semana actual, tickets este mes: 0 / 1 / 2+)`. La marca "ya reporté esta semana" queda en el teléfono. Con solo contar pares se arma el triángulo de retención por cohorte. No hay id persistente ni diario, y no se puede cruzar con nada. Va en el mismo aviso y con el mismo interruptor que las señales anónimas.
- **Contadores del servidor.** La API ya ve cuántos tickets lee y cuántos totales de lista calcula por día.
- **Atribución de canal.** Un parámetro `?o=video3` en cada link de video, guardado solo como contador.
- Todo esto exige revisar el texto con criterio de la AAIP y prender las señales **antes de la beta**.

---

## 5. Qué sacar, qué falta y cómo queda frente a Convi

### Sacar o esconder

- **Sin zona, la portada no muestra promos del país.** Muestra un solo pedido: "¿Dónde comprás? Elegí tu barrio".
- **Sacar los conteos** ("101.191 promos", "67.321 promos"). Son números de ingeniero.
- **Las promos de góndola, filtradas** a rubros de compra semanal y con el nombre limpio, o no aparecen.
- **El mapa, Inflación, Más barato, Bajar a Excel y "Cómo se calcula" quedan en "Más" o al fondo.** Sirven para la confianza, no para el uso.
- **La pestaña "Promos" pasa a llamarse "Hoy".** Con qué pagar, tu lista y las promos cerca. La pregunta del día es "¿con qué pago?", no "¿qué oferta hay?".
- **Mientras no haya lectura de fotos, sacar el ícono de cámara** del botón central.

### Lo indispensable que falta

Las condiciones de salida del punto 4, más dos cosas: "te quedan $X de tope", calculado con Mis gastos, y un disparador externo. Para el push hay un límite: **[Dato]** en iOS el push web solo funciona si la app se agregó a la pantalla de inicio, desde iOS 16.4 ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). Por eso el canal de WhatsApp va primero y el push después.

### Frente a Convi (experiencia de hoy, según el informe interno)

**Dónde gana Changuito:** precio de la sucursal y la zona del usuario, incluido el interior (Cooperativa Obrera, Patagonia); el cruce de la lista con las tarjetas, gratis; Mis gastos y el ticket como registro; fuente y vigencia en cada promo; links con vista previa; sin cuenta y con los datos en el teléfono.

**Dónde pierde hoy:** en la **cobertura de promos bancarias** (Convi lee a diario las páginas de varias cadenas; Changuito tiene una curada a mano), en el **recordatorio semanal** (Convi manda un mail; Changuito, nada), en los nombres de producto (el e-commerce los trae completos; SEPA los abrevia), en la carga de la lista desde la foto de un ticket y en el pase de la lista al carrito online. Las dos primeras deciden la retención y se cierran en semanas.

---

## 6. Recomendación: 5 puntos para las próximas 8-12 semanas

1. **Semanas 1-3. Cerrar el gancho "con qué pagar".** Promos bancarias de diciembre de las 6 cadenas grandes y las 4 billeteras masivas, curadas a mano el 1/12 y ajustadas cada semana. "Pagás / te devuelven / te queda de tope" en Mi compra, y onboarding de zona y tarjetas. Está hecho cuando un usuario de Coto, Día o Jumbo ve su mejor tarjeta de hoy.
2. **Semanas 1-4. Prender la lectura de tickets con premio inmediato.** Modelo fijado, tope de gasto, prueba con 50 tickets reales, QR de ARCA en lugar del monto a mano y pantalla de cierre con "con tu tarjeta te salía $X". El ticket alimenta la lista y el tope. Es la excepción paga más importante: **[Estimo]** menos de USD 50 por mes hasta unos 30.000 tickets mensuales con 2.5 Flash-Lite.
3. **Semanas 3-6. Construir el disparador.** Canal de WhatsApp diario, push en el día de compra que elige el usuario y, al día siguiente, "sacale foto al ticket". Sin esto, cualquier lanzamiento se diluye en una semana.
4. **Semanas 5-8. Medir con una beta cerrada.** Señales y cohortes anónimas prendidas con el texto revisado. Beta de 100-300 personas de 2 ciudades durante 4 semanas. Para lanzar: activación ≥35%, D7 ≥15% de los activados y ≥20% de los activos semanales cargando ticket. Si no se cumple, se corrige el producto; no se compra alcance.
5. **Semanas 8-12. Lanzar por ciudades con una serie, no con una ráfaga.** Dominio propio, prueba de carga y los 4 formatos, con "¿Con qué pagás hoy?" como serie que alimenta el canal. Primero una ciudad del interior sin rival, después el AMBA. Para seguir, a los 60 días: hogares estables ≥3% de los activos mensuales y crecimiento orgánico semanal sin pauta. Si queda debajo, el problema es el gancho y no la difusión: volver al punto 1 antes de gastar más videos.
