# Informe del consejo: Changuito y Changuito Empresas

29-11-2026. Síntesis del presidente sobre el dossier y las seis notas del consejo.

**Cómo leer las cifras.** "(dato)" tiene fuente: un enlace, el repo o un informe interno. "(estimación de X)" es la cuenta de ese miembro y puede errarle por 2 o 3 veces. Lo que no lleva marca es recomendación del presidente.

---

## 1. Veredicto del consejo

**Hay un negocio posible, pero es chico y todavía no está probado.** El más plausible no es la app: es **un SaaS liviano de góndola para pymes que venden en súper**, sin P&L, vendido a mano y que vive de SEPA sin necesitar usuarios. Después vendría el control de precio y promo para marcas grandes. La app gratis vale como canal, vidriera y fuente futura de tickets, pero como negocio propio es débil: comparar precios de súper ya es un commodity, con al menos diez rivales y dos que usan SEPA (competencia). Lo que falta no es producto: hay cero usuarios, cero conversaciones de venta y cero pesos cobrados. El riesgo principal ya no es técnico; es seguir puliendo sin evidencia. **Qué hacer ahora:** beta cerrada de la app en diciembre, con medición y lectura de tickets prendidas; congelar el código de Empresas y salir a mandar radiografías de góndola a pymes; gastar con tope, atado a cada hipótesis; y decidir el 28-02-2027 con números.

**Notas de los miembros.** Solo el inversor escéptico puso puntaje; los demás dieron su postura.

| Miembro | Nota o postura |
|---|---|
| Inversor escéptico | App gratis como negocio: **3/10** (5 si aparece el CPA de tarjetas con números). Empresas: **4/10** (6 con 5 pymes pagando y el producto recortado). Fundador: **6/10** (técnica 8, comercial 2). |
| Producto y crecimiento | El gancho existe ("con qué pago esta compra") pero hoy no llega: faltan promos, lectura de tickets y un disparador externo. |
| Cliente y ventas B2B | Pagaría por la góndola de su marca y el margen que le pone cada cadena, no por el P&L. |
| Datos, legal y riesgo | Lo legal no frena la app; hay cinco cosas que ordenar antes de hacer ruido. |
| Estrategia del fundador | El activo es real; el problema es construir sin validar. |
| Competencia y foso | El foso está en el flujo de trabajo B2B y en los tickets, no en el comparador. |

---

## 2. En qué coincide el consejo

1. **El motor es de primera y el problema es comercial** (los seis). La app suma 277 commits desde septiembre y va por la revisión 00057 sin un usuario externo medido (dato del repo, estrategia).
2. **El ahorro grande está en con qué pagás, no en dónde comprás** (inversor, producto, competencia). Entre cadenas la diferencia es de un dígito: Maxi -5% contra Carrefour, Changomas -4% (dato interno). Los reintegros van del 15 al 40%, con topes ([iProfesional](https://www.iprofesional.com/economia/468012-cuenta-dni-en-noviembre-todos-los-descuentos-reintegros-y-dias-para-ahorrar-hasta-40-por-ciento)). El diferencial propio es **"te quedan $X de tope"**, calculado desde Mis gastos.
3. **Hay que prender la lectura de tickets en el nivel pago de Gemini** (inversor, producto, estrategia, legal). Sin ella no existen tres de las cuatro recompensas por cargar tickets. El nivel gratuito queda descartado: Google usa el contenido con revisores humanos ([términos](https://aistudio.google.com/docs/terms)).
4. **No esperar al producto pulido para tener usuarios** (inversor, producto, estrategia). La "única primera impresión" vale para la prensa y los videos, no para las primeras 50 personas.
5. **Empresas está sobredimensionado** (inversor, cliente, estrategia). El demo tiene P&L, presupuesto, cobranza, facturación con CAE simulado, cuentas corrientes y pedidos, en 26 specs (dato del repo, estrategia), aunque el informe del 22-11 había descartado contabilidad y ERP. Hay que sacar eso de la demo comercial, y también los **consumidores simulados**: datos inventados en una demo para vender datos generan desconfianza.
6. **El dato de tickets vale cero hasta tener escala** (inversor, cliente, estrategia, competencia). El primer panel vendible pide 300-500 hogares estables (informe de paneles); el cliente habla de 1.000-2.000 para un estudio. No es ingreso de 2027.
7. **La neutralidad es el activo:** lo patrocinado va marcado, aparte y nunca toca el ranking. Se pierde una sola vez (competencia, caso [Honey](https://fortune.com/2024/12/23/honey-extension-scam-drama/)).
8. **La adquisición tiene que ser orgánica.** Pagar 300-600 mil visitantes costaría USD 60-300 mil (estimación del inversor). Lo más barato: un canal de WhatsApp diario (producto) y videos con tu cara (estrategia).

---

## 3. Dónde discrepa el consejo

### 3.1. Cuándo lanzar

- **Inversor:** grupo cerrado de 200-500 personas antes del 15-12, con lo que hay.
- **Estrategia:** beta silenciosa de 30-50 personas en la primera quincena de diciembre, gate en la segunda de enero y ruido solo si pasa.
- **Producto:** primero cerrar el gancho (promos de 6 cadenas y 4 billeteras), la lectura de tickets y el disparador; beta de 100-300 personas en las semanas 5-8 y lanzamiento por ciudades en las 8-12.

**Recomendación:** 30-50 personas reales desde la primera quincena de diciembre, apenas estén la portada con zona, la medición y la lectura de tickets; 200-300 en enero, en dos ciudades; gate el 31-01; ruido en febrero, ciudad por ciudad, primero una del interior. El inversor tiene razón en que cada semana sin usuarios es una semana sin aprendizaje, y producto en que con 8 promos de Carrefour el gancho queda vacío para quien compra en Coto. Una beta chica no gasta la primera impresión.

### 3.2. ¿Prender Gemini antes de lanzar?

Entre los miembros no hay discrepancia; la hay con tu regla de no gastar. Las estimaciones van de USD 0,0008 a 0,003 por ticket con Flash-Lite 2.5 o 3.1 (estrategia, inversor) y hasta 0,015 con 3.5 razonando (producto, que calcula menos de USD 50 por mes hasta unos 30.000 tickets), sobre los [precios oficiales](https://aistudio.google.com/docs/pricing).

**Recomendación:** prenderlo en diciembre, en el nivel pago, con el modelo fijado (el código usa `gemini-flash-lite-latest`, que puede cambiar solo de modelo y de precio), sin razonamiento, con alerta de gasto en GCP y tope de fotos por teléfono. Antes hay que corregir "la foto no se guarda en ningún lado" (en el nivel pago Google la retiene 55 días, según su [política de logs](https://ai.google.dev/gemini-api/docs/logs-policy)) y pedir "soy mayor de 18". Si no está listo para la beta, sacá el ícono de cámara del botón Ticket.

### 3.3. Precio de Empresas

- **Rodrigo (23-11, tentativo):** sin plan gratis; USD 50 todo y USD 100 con la inteligencia de tickets.
- **Inversor y estrategia:** piloto de USD 30-50 por mes, pagado por adelantado; el inversor calcula un promedio real de USD 60.
- **Cliente:** el freno es la confianza, no el precio. Cobrar en pesos (estimación suya): Góndola a ARS 120.000 + IVA (~USD 76), Plus a ARS 290.000 (~USD 185), Cumplimiento para marcas grandes desde ARS 1.400.000 (~USD 900), y una "ficha gratis" de 5 EAN. **Nunca un plan "con tickets" que hoy no trae nada.**

**Recomendación:** la escalera del cliente, con Góndola a ARS 120.000 + IVA de lista y 50% de descuento de fundador por 6 meses para los 10 primeros (~USD 38, dentro del rango de piloto de los otros dos). En pesos, con ajuste trimestral, y sin plan con tickets. La "ficha gratis" no es un plan sino la radiografía de prospección, así que se respeta tu "sin plan gratis". Antes del primer cobro, decidí la factura: con monotributo es C, y a la pyme le sale 21% más cara porque no computa el IVA (cliente).

### 3.4. A quién venderle

- **Cliente:** fabricante pyme de almacén seco, con la yerba como cabeza de playa. La marca grande pagaría antes por el cumplimiento SEPA que por los tickets (USD 800-2.500 por mes, estimación suya), pero pide alta de proveedor, factura A y sociedad, con un ciclo de 3 a 9 meses.
- **Inversor:** pymes con un producto solo de góndola; suma las **cadenas regionales** como comprador posible.
- **Competencia:** el control de PVP para marcas medianas y grandes ya lo vende [Turbodato](https://mercado.com.ar/negocios/turbodato-incorporo-dos-socios-ex-silicon-valley-y-monitorea-10-millones-de-precios-diarios); el hueco es el piso pyme.

**Recomendación:** pymes de almacén seco primero (ciclo corto, decide el dueño, nadie las atiende). Marcas grandes después de 10-20 pymes y de tener una SAS; en febrero, una sola conversación con trade marketing de una, para aprender precio.

### 3.5. ¿El foso es el P&L al lado de la góndola?

Competencia ubica el foso en el flujo de trabajo, con costos y P&L al lado de la góndola. Cliente, inversor y estrategia dicen que el P&L no se paga ni se le sube a una empresa unipersonal el primer mes.

**Recomendación:** el foso es el flujo semanal, pero con estas piezas: góndola, **margen implícito de cada cadena** (5 precios netos, no costos), traslado de la lista, y casos y reglas que alimentan un mail semanal. Genera historial y costo de cambio sin pedir el P&L; los costos quedan como índices opcionales.

### 3.6. La vía de bancos y fintechs (CPA por altas)

El inversor la ve como la monetización con mejor encaje ("con la Cuenta X ahorrarías $8.000; abrila acá"), aunque no encontró tarifas públicas. Competencia pone la neutralidad entre billeteras como el único foso frente a los grandes, y el CPA la tensiona.

**Recomendación:** hablar con 2 o 3 fintechs en febrero para tener un número, sin construir nada antes de tener miles de activos. Si se hace, va aparte, marcado como patrocinado, y nunca cambia "tu mejor opción hoy". Hoy su valor es desconocido: no lo cuentes en ningún plan.

### 3.7. Señales anónimas prendidas por defecto

Vos elegiste prendidas con aviso; el inversor pide opt-in. Legal dice que el opt-out solo se defiende si lo guardado está de verdad disociado, porque la AAIP ya dijo que el consentimiento no se presume ([Allende & Brea](https://allende.com/privacidad-y-ciberseguridad/sancionan-a-un-laboratorio-por-falta-de-consentimiento-expreso-en-el-tratamiento-de-datos-personales-03-13-2025/)); propone agregar al recibir, sin id ni localidad en BigQuery y sin categorías sensibles. Estrategia y producto advierten que con un id diario no se mide retención, y proponen un evento semanal sin identificador.

**Recomendación:** son compatibles. Se mantiene tu modelo **si** se implementa lo de legal más el evento de cohorte. Si el abogado no lo valida, opt-in.

### 3.8. Fotos de catálogo

Competencia pide resolverlas antes del lanzamiento masivo: es el riesgo que casi mata a [Trolley](https://www.moneysavingexpert.com/news/2022/06/supermarket-comparison-site-could-be-forced-to-close-down-due-to/). Legal ve probabilidad e impacto bajos, porque se sacan de `CATALOGOS` en minutos.

**Recomendación:** no bloquear el lanzamiento. Antes del ruido: leer a mano los términos de Carrefour, Jumbo y Día, dejar escrito "si lo piden, se saca en 24 h" y tener fotos propias o de Open Food Facts para los 40 básicos.

### 3.9. Cuántas conversaciones B2B

El inversor pide 40 en 90 días; estrategia, 20. El cliente pone un techo de 2-3 llamadas por semana con trabajo full time, y enero está muerto en lo corporativo. **Recomendación:** 20 como meta, 40 como techo deseable.

---

## 4. El negocio más plausible y su secuencia

| Orden | Fuente | Cuándo | Números |
|---|---|---|---|
| **1** | **SaaS de góndola para pymes** | Validar desde diciembre; cobrar desde febrero o marzo | 10 clientes al mes 6: ~USD 980 por mes de lista, USD 500-600 con descuento de fundador (estimación del cliente). A 18 meses, 10-40 clientes a USD 60: USD 600-2.400 por mes (estimación del inversor). Escenario central a 2-3 años: USD 12-14 mil por mes, con un vendedor o socio comercial. |
| **2** | **Cumplimiento de precio y promo para marcas grandes**; explorar cadenas regionales | Después de 10-20 pymes y con una SAS | USD 800-2.500 por mes cada una, contrato anual (estimación del cliente) |
| **3** | **Promos patrocinadas** a las mismas pymes | Con 30-100 mil activos por mes | Con 10 mil activos, unos USD 400 por mes (informe interno) |
| Opción | CPA de tarjetas y billeteras | Una conversación en febrero | Desconocido |
| Más tarde | Estudios con tickets | No antes de 2028 (inversor) | USD 5-15 mil por estudio, con 1.000-2.000 hogares estables (estimación del cliente) |

**Descartar por ahora:** la suscripción del consumidor (ya regalás lo que Convi cobra); el ERP liviano (facturación, pedidos, cuentas corrientes, P&L); el plan "con tickets"; el retail media para cadenas (no podés mandar gente a la más barata y venderle medios a la cara); las pymes sin góndola.

**Puntos de equilibrio (estimaciones del inversor):** de caja (USD 400-600 por mes), 8-10 pymes; del costo de oportunidad de tu tiempo (~USD 2.000 por mes), 30-35 pymes; para dejar el trabajo, 55-70 pymes, no antes de 24-30 meses (estrategia dice 2028). La infraestructura no es el problema: con 100 mil activos serían USD 300-600 por mes en total. El problema es que una pyme pague, y hoy no hay ninguna evidencia de eso.

---

## 5. Changuito (app gratis)

### El gancho y el loop

El trabajo semanal que la gente contrata es "¿dónde y con qué pago esta compra?" (producto). La frecuencia de compra cayó 8,2% interanual ([Infobae](https://www.infobae.com/economia/2026/03/30/consumo-en-baja-los-hogares-argentinos-compran-menos-y-eligen-cada-vez-mas-marcas-economicas/)): hay que diseñar para **una visita por semana**. Posicionamiento (competencia): **árbitro neutral entre súper y billeteras, también después de la compra**; Mercado Pago no puede recomendar MODO y ninguna cadena te manda a la de enfrente.

El loop (producto):

1. **Disparador:** el día de compra elegido, a las 9, "tu lista sale $X en Día con Naranja X; te devuelven $Y y te quedan $Z de tope".
2. **Acción:** abre Mi compra y en un toque sabe qué hacer.
3. **Recompensa:** en la misma sesión, cuánto paga en caja y cuánto le devuelven.
4. **Inversión:** la foto del ticket actualiza lo ahorrado, descuenta el tope usado y mejora la lista de la semana siguiente.

### Lo que hay que arreglar antes de la beta (visto en producción)

1. **La portada sin zona es ruido.** El coordinador lo verificó hoy: "En todo el país · 101.191 promos vigentes", con un repelente o un panel de mica y nombres abreviados de SEPA. Producto vio además aires acondicionados en "Lo mejor de Cooperativa Obrera" y un aviso técnico sobre Farmacity y Simplicity. Sin zona, la portada tiene que pedir una sola cosa ("¿Dónde comprás?"), sin conteos y con promos filtradas a la compra semanal y con nombres limpios.
2. **"Ver un ejemplo" sin zona recomienda Maxi**, un mayorista que la mayoría no tiene cerca.
3. **El botón Ticket muestra una cámara y abre la carga de un monto a mano.** Es una promesa rota.
4. **Un monto a mano no alimenta casi ningún premio.** Como carga rápida, el **QR de ARCA** da monto, cadena y fecha sin costo y evita duplicados; el documento del comprador se descarta en el teléfono (producto).
5. **No hay disparador externo:** ni push, ni mail, ni WhatsApp. En iOS, el push web exige que la app esté en la pantalla de inicio ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)); por eso va primero el canal de WhatsApp.
6. **Privacidad (legal).** `GET /api/promos/productos` lleva productos y coordenadas en la URL, que quedan 30 días en Cloud Logging con la IP: pasarlo a POST. Además: el texto de la foto es inexacto, falta pedir mayoría de edad, a la privacidad le faltan domicilio y un mail del proyecto, y **la app no tiene términos y condiciones**.
7. **Promos bancarias.** Para la beta, las 4 cadenas previstas para diciembre. Antes del ruido, Carrefour, Coto, Día, Jumbo/Disco/Vea, ChangoMás y La Anónima, más MODO, Mercado Pago, Cuenta DNI y Naranja X, para el mes entero (producto). Si la acumulación es dudosa, "no se sabe" (legal).
8. **Antes del ruido:** dominio propio (la URL de Cloud Run no se puede decir en un video), prueba de carga (hoy, como máximo 3 instancias de 1 GiB) y la pestaña "Promos" renombrada "Hoy".

### Cómo conseguir tickets sin pagar

En orden de impacto sobre esfuerzo (producto): lectura de fotos prendida; **premio inmediato por ticket** ("con tu Cuenta DNI el miércoles en Día te salía $X"); QR de ARCA; "sacale foto al ticket antes de tirarlo" al día siguiente de la compra; mes completo y rachas, con la tarjeta "En noviembre ahorré $X" para compartir; el hogar como unidad; y un sorteo con vía gratuita solo como último recurso. **Nunca** pedir el ticket "para estudios" en el flujo principal. Ojo con la advertencia del inversor: con el embudo del propio informe, 5.000 activos dan unos 75 hogares estables (estimación suya), lejos del primer panel vendible.

### Cómo medir sin cuentas

- **Evento semanal de cohorte**, sin identificador: semana de primer uso, semana actual y tickets del mes (0, 1 o 2+). Con eso se arma el triángulo de retención (producto, estrategia).
- **Contadores del servidor** (tickets leídos, totales de lista) y **`?o=video3`** en cada link, guardado solo como contador.
- **Métrica norte:** hogares activos por semana que usan Mi compra o cargan un ticket; las visitas no cuentan. Referencia: las apps de compras retienen 2-3% al día 30 (dato secundario de Adjust, citado por producto).

---

## 6. Changuito Empresas

**Cliente ideal (cliente):** fabricante pyme de almacén seco (yerba, fideos, harinas, arroz, legumbres, conservas, galletitas), con 8 a 40 EAN propios en 2 o más grupos de cadenas, al menos uno entre Carrefour, Cencosud y Coto. Decide el dueño o la segunda generación; usa Tango y Excel; no compra NIQ. Son **~125-165 empresas, o ~200-260 con regionales e histórico** (estimación del cliente sobre el conteo GS1). El mismo `list_rows` del conteo da la lista exacta, que es tu lista de prospección.

**Qué cortar de la demo comercial** (puede quedar en el código): P&L, presupuesto, esperado contra real, gastos, cobranza, clientes con canibalización, ventas por precio, volumen y mezcla, pedidos, facturación, cuentas corrientes, consumidores simulados, "Pronto" y los hallazgos en párrafos.

**Qué vender primero** (lo que el cliente pagaría el mes 1):

1. La marca enganchada sola por prefijo GS1, con rivales propuestos que se pueden corregir.
2. Góndola por cadena, provincia y sucursal: precio por kilo, contra el líder y la mediana, con historia.
3. **Mail semanal con 3-5 cambios ordenados por plata**, en lugar de la cola de casos.
4. **Margen implícito de cada cadena** a partir de 5 precios netos: lo que lo haría "sacar la tarjeta".
5. Traslado de la lista y una ficha para la reunión con el comprador.
6. Página de fuente y cobertura: qué es y qué no es SEPA.

Para un piloto real hacen falta login y datos guardados; hoy el demo guarda todo en el navegador.

**Cómo conseguir los primeros clientes** (cliente, estrategia): una **radiografía de una página por marca**, generada desde los marts, con el dato que duele (ejemplo ilustrativo: "en Coto estás 14% arriba de tu rival en 38 de 52 sucursales"), mandada por mail, LinkedIn o WhatsApp pidiendo 20 minutos. En la llamada se pregunta por el pasado, no por el futuro (*The Mom Test*). Después, piloto de 30 días y precio de fundador por adelantado. El cliente estima que de 200 radiografías salen 15-20 llamadas, 9-12 pilotos y **5-7 que pagan**, con 4 a 6 meses hasta el cliente 10. **Señal temprana:** si de 20 radiografías no salen 3 llamadas, el problema es el dolor, no el precio. Canales secundarios: Caminos y Sabores (julio) y las cámaras provinciales.

Hasta tener 3 pilotos pagos, el piloto se entrega a mano. Es un instrumento de validación: el destino sigue siendo "herramienta y no informe narrado" (rumbo del 22-11).

---

## 7. Riesgos y acciones antes de lanzar

| # | Riesgo | Acción | Costo estimado |
|---|---|---|---|
| 1 | **Morir de pulido:** lanzar tarde, una sola vez, sin iterar la retención. Es la causa más probable para el inversor; [Mirá Precios](https://www.iprofesional.com/tecnologia/412128-argentinos-crearon-app-ahorrar-supermercado-como-funciona) quedó en unos 15 mil usuarios y 500 activos por día (competencia). | Beta en diciembre y gate el 31-01. Tiempo: 50% código, 30% distribución, 20% clientes, 12-15 h por semana y un día sin Changuito (estrategia) | 0 |
| 2 | **Gancho roto:** promos bancarias incompletas o vencidas; una vencida descubierta en la caja destruye la confianza (inversor). | 6 cadenas y 4 billeteras; fecha de revisión visible; el feed de [MODO](https://www.modo.com.ar/promos) como control, sin depender de él; carga semiautomática con IA y revisión; nunca Convi | Tiempo tuyo, todos los meses |
| 3 | **Privacidad y consumo:** lo de la sección 5, más el panel de tickets sin inscripción en la AAIP. | Paquete legal (términos, privacidad, señales, segundo consentimiento, contrato tipo); inscripción por [TAD](https://www.argentina.gob.ar/node/53779) antes de "sumar mis tickets a los estudios" | Abogado: USD 500-1.500 (legal, inversor) o 300-600 (estrategia), más horas |
| 4 | **Continuidad de SEPA e ingesta:** la fuente guarda solo 7 días y el crudo en BigQuery, 3; una semana sin la notebook es un hueco permanente; el pipeline ya falló del 19 al 23-11 (dato interno). | Copia de cada ZIP crudo, alerta si falta una fecha, runbook de una página, marts copiados fuera de GCP | Disco ~USD 50 o GCS Archive por centavos (legal) |
| 5 | **Marca:** "Changuito" es palabra común; una oposición después de los videos obliga a renombrar. | Búsqueda y solicitud en el INPI (clases 9, 35 y 42) antes de los videos; dominio propio | Aranceles INPI (verificar); dominio USD 10-20 por año |
| 6 | **Fotos de catálogo sin licencia** | Lo de la sección 3.8; a futuro, que las marcas carguen sus fotos en Empresas con licencia expresa | 0 |
| 7 | **Relación laboral:** dos miembros la marcaron como riesgo de alto impacto y barato de resolver (sin reabrir lo que ya decidiste). | Aviso o permiso por escrito al empleador antes del lanzamiento público; que la ingesta no corra en un equipo de la empresa; mirar si el contrato tiene exclusividad o cláusula de propiedad intelectual | 0; consulta de USD 100-200 solo si aparece una cláusula (legal) |

**Resuelto por el consejo:** la alarma del aviso 319787 del Boletín Oficial estaba mal citada; es la Res. 4/2025 de exhibición de precios y no menciona SEPA. El dataset tiene licencia [CC BY 4.0](https://datos.produccion.gob.ar/dataset/sepa-precios), que permite uso comercial con atribución (legal, verificado). El riesgo de SEPA es bajo, no "resuelto": mantener la atribución y no revender el ZIP crudo.

---

## 8. Plan de 90 días (1-12-2026 a 28-02-2027)

| Quincena | App | Empresas | Entregable |
|---|---|---|---|
| **1-14 dic** | Promos de diciembre (Carrefour, Cencosud, Coto, Día). Portada con zona y "Ver un ejemplo" sin mayorista. Privacidad: POST, textos, 18+. Señales agregadas y cohorte semanal. Gemini pago con tope, probado con 50 tickets de 5 cadenas. Copia de los ZIP crudos. Dominio. Invitar a 30-50 personas reales, no colegas de datos. | Congelar el código. Lista de ~200 marcas. Script de la radiografía. **20 envíos.** | Beta con medición; 20 envíos |
| **15-31 dic** | Las 5 fricciones principales. QR de ARCA. Cierre del ticket con "con tu tarjeta te salía $X". Contratar el paquete legal. Búsqueda en el INPI. | 3-5 llamadas antes de las fiestas | Informe de 1 página de activación; ¿3 llamadas de 20 envíos? |
| **1-15 ene** | Promos de enero de 6 cadenas y 4 billeteras. Canal de WhatsApp "con qué pagar hoy". Aviso el día de compra. Términos publicados. Ampliar a 200-300 personas en 2 ciudades. Grabar los 4 formatos de video y probar 1-2 con `?o=`. | Pausa: solo responder | Canal activo; videos medidos |
| **16-31 ene** | Prueba de carga. Solicitud en el INPI. **Gate del 31-01.** | Segunda tanda: limpieza y regionales | Decisión de lanzar, con los números |
| **1-14 feb** | Si pasa el gate, lanzamiento por ciudades con la serie "¿Con qué pagás hoy?"; si no, dos semanas más de arreglos. | 10-15 llamadas; ofrecer el piloto pago. Una conversación con una marca grande y otra con una fintech | Pilotos propuestos |
| **15-28 feb** | Medir la cohorte del lanzamiento | Cerrar pilotos. **Decisión sobre Empresas** | **Revisión de los 90 días** por escrito |

**Presupuesto máximo en los 90 días:**

| Rubro | Monto |
|---|---|
| Gemini, nivel pago con alerta de gasto | Hasta USD 50 por mes; en la beta, mucho menos |
| Dominio | USD 10-20 |
| Abogados: paquete de datos y consumo, más la consulta del riesgo 7 si hace falta | USD 500-1.700 |
| Disco para los crudos, o GCS Archive | Hasta USD 50 |
| INPI, 3 clases | Aranceles a verificar |
| Prueba de pauta, solo si lo orgánico no arranca | USD 0-100 |
| **Tope total** | **USD 2.000 más los aranceles del INPI; lo esperable, ~USD 1.000** |

BigQuery sigue en la capa gratuita; nada de esto toca la cuota.

---

## 9. Criterios para seguir, pivotear o abandonar

Combinan los umbrales de estrategia, producto e inversor. Los 5.000 activos por mes que el inversor pedía al día 90 no son comparables si el ruido empieza en febrero; por eso, para esas fechas, se usan los de estrategia.

| Fecha | Seguir | Ajustar o pivotear | Abandonar o replantear |
|---|---|---|---|
| **31-12** (señal B2B) | 3 o más llamadas cada 20 radiografías | 1-2: cambiar mensaje o rubro | 0: revisar el dolor antes de seguir |
| **31-01** (gate de la app) | Activación ≥30-35%; ≥15-20% vuelve la semana 2; ≥20% de los activos semanales carga un ticket | Activación de 15-30%: otra quincena de arreglos | <15% arma una lista: el problema es el valor, no el pulido |
| **28-02** (Empresas) | ≥3 pilotos pagos de ≥20 conversaciones | 1-2 pilotos o interés sin pago: otro segmento (marcas medianas, distribuidores, regionales) | 0 pilotos con ≥20 conversaciones: congelar Empresas 6 meses |
| **31-03** (app) | ≥300 hogares activos por semana; retención de la semana 4 ≥20%; ≥15% de activos con ticket al mes | 100-300 activos, o tickets entre 5 y 15% | <100 activos o <5% con tickets: abandonar la tesis del panel |
| **31-05** (global) | ≥1.000 activos por semana y ≥300 hogares con tickets cada mes; o ≥10 clientes y ≥USD 500 de MRR con una renovación | Solo una de las dos patas | **Ninguna: Changuito vuelve a ser portfolio**, que igual es excelente |

**Cruces (inversor):** si la app anda y las pymes no, consumidor con patrocinio y CPA, y Empresas se congela. Si las pymes pagan y la app no, la app queda como vidriera y el foco va al SaaS de góndola, con SEPA Mayoristas. Si fallan las dos, se cierra como negocio con la frente alta.

**Lo que justificaría poner plata propia o sumar un socio comercial** (inversor, estrategia): 10 pymes pagando sin descuento de amigo, o 300 hogares estables cargando tickets.

---

## 10. Las decisiones que tenés que tomar ahora

1. **Cambiar "no gasto hasta pulir" por "gasto con tope, atado a una hipótesis y con fecha".** *Recomendación:* sí, tope de USD 2.000 en 90 días y Gemini pago desde diciembre. USD 30 de Gemini son el precio de saber si la gente carga tickets (estrategia).
2. **Lanzar en dos tiempos.** *Recomendación:* beta cerrada desde la primera quincena de diciembre (30-50 personas, después 200-300) y ruido en febrero, ciudad por ciudad, solo si se pasa el gate del 31-01.
3. **Congelar el código de Empresas y salir a vender la góndola.** *Recomendación:* sí, desde hoy; ni una spec más hasta tener 3 pilotos pagos o hasta el 28-02. Sacar de la demo comercial el P&L, el ERP y los consumidores simulados, y mandar 20 radiografías antes del 14-12.
4. **Precio y cobro de Empresas.** *Recomendación:* en pesos, Góndola a ARS 120.000 + IVA con 50% de fundador por 6 meses, sin plan "con tickets"; decidir monotributo (factura C) o responsable inscripto antes del primer cobro.
5. **Cómo medir sin romper la promesa de privacidad.** *Recomendación:* señales prendidas con aviso, pero agregadas al recibir, sin categorías sensibles y con el evento de cohorte semanal; validarlo con el abogado en diciembre y, si no lo valida, opt-in. Sin medición no hay gate ni revisión de febrero.
