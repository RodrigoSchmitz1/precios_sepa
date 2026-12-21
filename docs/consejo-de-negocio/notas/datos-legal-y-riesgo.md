# Consejo: datos, legal y riesgo

29-11-2026. Esto es un mapa de riesgos para llevarle a un abogado, no asesoramiento legal. Cada afirmación lleva una marca:

- **[V]** verificado hoy en la fuente enlazada;
- **[F]** norma citada con su fuente, pero tomada de los informes previos o de memoria, sin releerla hoy: confirmar con el abogado;
- **[I]** interpretación mía;
- **[R]** sale del repo (specs, código o DECISIONES).

Escala: probabilidad (P) e impacto (I) en Baja, Media o Alta, a 12-18 meses y suponiendo un lanzamiento con difusión.

## Resumen

Lo legal no frena la app gratis. Tres cosas conviene resolver antes de hacer ruido:

1. **La relación con el empleador:** el riesgo de más impacto y el más barato de resolver.
2. **Dos inexactitudes de privacidad:** la foto del ticket "no se guarda en ningún lado" y la lista de productos que queda en los registros con la IP.
3. **El negocio de tickets choca con el diseño "anónimo":** un panel de hogares sigue a la misma persona en el tiempo, y eso es dato personal seudonimizado, no disociado.

SEPA es más sólido de lo que temía un informe previo; su riesgo real es de continuidad: la fuente guarda solo 7 días.

---

## 1. SEPA como base del negocio

**Lo que dice la norma.**

- **[V]** La Disp. 494/2024 (BO 21-08-2024) reemplazó el art. 5 de la Res. 12/16 ([BO](https://www.boletinoficial.gob.ar/detalleAviso/primera/312610/1)): el paquete "podrá utilizarse por quien lo requiera para su procesamiento y circulación en páginas web y/u otros medios digitales"; la plataforma tiene "como único fin aumentar el acceso a la información de los consumidores"; el uso es responsabilidad de los usuarios, dentro de la Ley 24.240 y el DNU 274/2019.
- **[V]** El dataset tiene licencia **Creative Commons Attribution 4.0**, que permite uso comercial con atribución ([dataset](https://datos.produccion.gob.ar/dataset/sepa-precios)). Precios Claros aclara que el Estado no responde por lo que informan los comercios ([TyC](https://www.preciosclaros.gob.ar/terminos_y_condiciones.html)).
- **[V] Corrección a un informe previo.** El "Relevamiento SaaS y mercado" citaba el aviso 319787 del BO como un cambio en el reuso de SEPA. Es la **Res. 4/2025 de exhibición de precios** y no menciona SEPA ([BO](https://www.boletinoficial.gob.ar/detalleAviso/primera/319787/1)). Esa alarma está mal citada.

**Lectura [I].** La app gratis encaja directo. Para vender análisis a fabricantes, el "único fin" describe la plataforma del Estado más que restringir a quien reusa, y la CC BY 4.0 que el propio Estado puso es el argumento más fuerte. Los límites reales: no engañar al consumidor y atribuir. Turbodato y otros venden datos de precios sin conflicto público conocido. Riesgo bajo, aunque no "resuelto": mantener la atribución visible (hoy en el pie, **[R]** `Layout.tsx`) y no revender el ZIP crudo.

| Riesgo | P | I | Mitigación | Costo |
|---|---|---|---|---|
| Que objeten el uso comercial de SEPA | Baja | Media | Atribución CC BY en la app y en Empresas. Vender análisis y herramienta, no el dataset. Una línea en los términos B2B: "fuente pública, sin aval oficial" | 0 |
| Que el Estado discontinúe o cambie SEPA (desregulación, elecciones de 2027, cambio de formato) | Media | **Alta** | Ver plan B | Bajo |
| **La fuente guarda solo 7 días** ([R] un recurso por día de semana que se pisa, `descargar_sepa.py`) y el crudo en BigQuery dura 3. Si la notebook se cae más de una semana, el hueco es permanente | **Media** | Alta | Guardar cada ZIP crudo en un disco externo o en almacenamiento frío, y avisar si falta un día | Disco: unos USD 50; GCS Archive: centavos por mes |
| Errores de las cadenas (precios absurdos, cadenas intermitentes como Libertad) que llegan a "más barato en X" | Alta | Media | Ya hay tests de extremos y de cadena ausente. Falta decir siempre "precio informado por la cadena a SEPA el día X" | 0 |

**Plan B, en orden:** (1) un **histórico propio de crudos**, que hoy no existe: si SEPA se apaga, solo quedan los marts; (2) tickets de usuarios, que dan precio pagado real pero llegan lento; (3) acuerdos directos con regionales y mayoristas, con Empresas como moneda de cambio; (4) lectura del e-commerce, como Convi, con una sucursal por región y riesgo contractual. [V] A favor de la continuidad: este gobierno, desregulador, *reescribió y mantuvo* SEPA en 2024 y la exhibición de precios en 2025 (Res. 4/2025).

## 2. Fotos de los catálogos VTEX

- **[R]** `api/fotos.py` consulta `/api/catalog_system/pub/products/search` por EAN en Carrefour, Jumbo, Vea y Día, con User-Agent "Changuito/1.0", y baja la miniatura de 160 px.
- **[V]** El robots.txt de Carrefour prohíbe `/busca/*` e `/img/*`, pero **no** `/api/` ([robots](https://www.carrefour.com.ar/robots.txt)). **No pude leer los términos de Carrefour AR, Jumbo ni Día** (se arman con JavaScript): **leerlos a mano antes de lanzar.**
- **[V]** Open Food Facts pide a sus colaboradores solo fotos propias porque casi todos los sitios comerciales prohíben reusar sus imágenes ([OFF](https://support.openfoodfacts.org/help/en-gb/9/27)); su CC BY-SA no libera marcas ni diseño del envase ([OFF docs](https://openfoodfacts.github.io/openfoodfacts-server/api/tutorials/license-be-on-the-legal-side)). La fotografía se protege 20 años desde su publicación (Ley 11.723, art. 34) ([texto](https://www.argentina.gob.ar/normativa/nacional/ley-11723-1933-42755/texto)).

**Lectura [I].** El titular de la foto muchas veces no es el súper, sino el fabricante o su agencia. El riesgo real es una carta documento, no un juicio, y crece cuando Changuito tenga tracción y publique que una cadena es más cara. Pesa más el riesgo técnico (un WAF o un cambio de endpoint). Nombrar la marca para identificar el producto es uso descriptivo.

| Riesgo | P | I | Mitigación | Costo |
|---|---|---|---|---|
| Intimación de una cadena o de una marca por las fotos | Baja hoy, Media con tracción | Baja: se saca de `CATALOGOS` en minutos | Leer los términos. Atribuir la fuente (ya se hace). Protocolo escrito: "si lo piden, se saca en 24 h". No depender de una sola cadena | 0 |
| Bloqueo técnico de los endpoints | Media | Media (vuelve el ícono) | Ya cae a OFF y al ícono. Agregar fuentes propias | 0 |

**Alternativas, de mejor a peor:** (1) **que las marcas carguen sus fotos en Changuito Empresas**, con licencia expresa en los términos B2B: es el flujo natural del catálogo; (2) fotos propias o de usuarios, aportadas también a OFF; (3) permiso de una o dos cadenas cuando haya tracción; (4) GS1 Argentina, con licencias para terceros probablemente restringidas (no verificado).

## 3. Datos personales en la app

### Señales anónimas (prendidas por defecto, con aviso)

**[R]** Cada evento guarda tipo, fecha, un id al azar que cambia cada día, provincia, localidad y rubro o producto, sin IP ni texto buscado. El agregado sale por semana y provincia, con umbral de 10. **[V]** La Res. AAIP 4/2019 dice que alguien no es identificable cuando reidentificarlo exige "medidas o plazos desproporcionados o inviables", sin fijar un número ([Res. 4/2019](https://argentina.gob.ar/normativa/318874_res4AAIP_pdf/archivo)). En la Res. 28/2025 (un laboratorio) dijo que el consentimiento no se presume de la conducta y tiene que poder probarse ([Allende & Brea](https://allende.com/privacidad-y-ciberseguridad/sancionan-a-un-laboratorio-por-falta-de-consentimiento-expreso-en-el-tratamiento-de-datos-personales-03-13-2025/)).

**Lectura [I].** "Prendido con aviso" es defendible **solo si lo guardado es de verdad disociado**: ahí la ley no aplica y el aviso es transparencia. Si la AAIP viera un flujo diario de eventos con localidad como dato seudonimizado, el opt-out no valdría como consentimiento. Mejor que discutir el consentimiento es **quitarle al dato lo que lo hace personal**:

1. **Agregar al recibir.** La API deduplica por id diario en memoria y escribe solo (fecha, provincia, rubro, personas), sin id ni localidad. Con hasta 3 instancias el sobreconteo es menor. BigQuery nunca tiene una fila por persona. Costo: unas horas.
2. **Fecha sin hora** (verificar): con hora, los eventos se podrían cruzar con los registros de Cloud Run, que tienen la IP.
3. **Excluir categorías sensibles** (preservativos, tests, pañales para adultos vía Farmacity), como la farmacia en los tickets (arts. 2 y 7).
4. Umbral de 10 también como **supresión secundaria**, para que una celda no se despeje restando.

### Hallazgo: los productos de la lista quedan en los registros con la IP

**[R]** `GET /api/promos/productos` lleva en la URL los `ids` de productos y las coordenadas de la zona. Lo usan "Tu lista" y "lo que comprás seguido está en promo cerca", que sale de los tickets. La página de privacidad reconoce que Google Cloud registra cada pedido con IP y URL durante 30 días. Resultado: **30 días de IP + zona + compra habitual** en Cloud Logging. **[I]** Es dato personal de consumo y la página no lo dice así. Mitigación: pasarlo a POST, como ya son `/promos/lista` y `/mismo-producto/lista`. Costo: 1-2 horas.

### Lectura de tickets con Gemini

- **[F]** EE.UU. no es país adecuado ([AAIP](https://www.argentina.gob.ar/aaip/datospersonales/transferencias-internacionales)). La transferencia se habilita con consentimiento expreso (Ley 25.326 art. 12 y Decreto 1558/2001 art. 12) o cláusulas modelo (Res. AAIP 198/2023). **[R]** "Acepto y saco la foto" cubre la primera vía.
- **[V]** Términos de Gemini API, vigentes desde el 23-03-2026 ([términos](https://aistudio.google.com/docs/terms)): en el **nivel gratuito** Google usa el contenido para mejorar sus productos, con revisores humanos, y pide "Do not submit... personal information". **Exige mayoría de edad** y prohíbe apps "likely to be accessed" por menores de 18.
- **[V]** En el nivel pago, Google **retiene 55 días** para controlar abusos ([política de logs](https://ai.google.dev/gemini-api/docs/logs-policy)).

**A corregir:** (1) **nunca el nivel gratuito para tickets**: el DNI y la tarjeta llegarían a revisores humanos antes de que Changuito los descarte; (2) "no se guarda en ningún lado" es inexacto. Debería decir "Changuito no guarda la foto; Google la conserva hasta 55 días solo para controlar abusos y no la usa para entrenar", o usar Vertex AI con retención cero; (3) un "soy mayor de 18" antes de la primera foto.

### Segundo consentimiento, panel y registro

**[I]** Es el punto de diseño más importante. "Sumar mis tickets a los estudios" exige mandar líneas al servidor. Los paneles que se piensan vender (hogares estables, fuga entre cadenas, recompra) necesitan un **id persistente por hogar**: eso es dato personal seudonimizado. Entonces:

- consentimiento separado, no premarcado y demostrable: guardar qué texto aceptó cada id y cuándo;
- inscribir responsable y base en la AAIP antes del primer ticket. **[V]** Es por TAD, primero el responsable ([AAIP](https://www.argentina.gob.ar/node/53779)). **[I]** Creo que no tiene arancel; confirmarlo;
- seguridad documentada (Res. AAIP 47/2018) y un canal de acceso y supresión que conteste en plazo: en 2025 no contestar fue infracción muy grave.

**[R]** La exclusión de farmacia y el descarte de DNI y tarjeta están bien diseñados. **[R]/[F]** A la página de privacidad le falta el **domicilio** del responsable que pide el art. 6 ([Ley 25.326](https://servicios.infoleg.gob.ar/infolegInternet/anexos/60000-64999/64790/texact.htm)); conviene además un mail del proyecto en lugar del personal. **[V]** No hay ley nueva: siguen en Diputados los proyectos 3397-D-2026 y 1751-D-2026 ([Marval](https://www.marval.com/publicacion/nuevo-proyecto-de-ley-de-proteccion-de-datos-17691)). **[I]** Lo que se diseñe hoy con minimización sobrevive a la reforma.

| Riesgo | P | I | Mitigación | Costo |
|---|---|---|---|---|
| Que la AAIP o la prensa cuestionen el opt-out de las señales | Baja-Media | Media (reputación en pleno lanzamiento) | Agregar al recibir. Excluir lo sensible | Horas |
| Texto de privacidad inexacto sobre la foto y los registros | Alta (hoy ya es así) | Media | Corregir el texto. Pasar el GET a POST. Usar el nivel pago o Vertex | Horas + Gemini pago (centavos por ticket) |
| Panel de tickets sin inscripción ni prueba del consentimiento | Media si se prende sin esto | Alta (multas de hasta ARS 40-50 M según informe previo, [Beccar Varela](https://beccarvarela.com/novedades/ley-de-proteccion-de-datos-y-ley-registro-no-llame-modificacion-del-regimen-sancionatorio/)) | Inscripción por TAD, registro de consentimientos, seguridad documentada | Inscripción sin costo (a confirmar) + abogado |
| Menores que usan la lectura de tickets | Media | Media (incumplir los términos de Google implica corte del servicio) | Confirmar la edad antes de la primera foto | 0 |

## 4. Vender datos de tickets a marcas

**[F]** La cesión de datos disociados no requiere consentimiento (art. 11.3.e), y la investigación de mercado con datos no atribuibles queda fuera de la ley (art. 28) ([Ley 25.326](https://servicios.infoleg.gob.ar/infolegInternet/anexos/60000-64999/64790/texact.htm)).

**[I]** "Agregado" no equivale a "disociado", sobre todo con paneles chicos. Con 300-500 hogares en una región, una celda "marca X en cadena Y en localidad Z por semana" puede tener 2 compradores. Y la cadena tiene el mismo ticket con el medio de pago.

**Lo que tiene que cumplir el dato que sale:**

- la regla de dos pisos del informe "Paneles de tickets", que comparto: 10 hogares por celda, ningún hogar con más del 30%, nunca sucursal por día, importes redondeados;
- **grilla fija en Empresas**, sin filtros libres que permitan restar celdas superpuestas (ataque por diferencia), con supresión secundaria;
- **nunca microdatos**, ni seudonimizados: reactivarían el art. 11 completo y la responsabilidad solidaria de quien recibe;
- la metodología de disociación por escrito y fechada, como prueba del "desproporcionado o inviable".

**Contrato con la marca:** prohibido reidentificar, cruzar con otras bases y revender; uso interno; aviso si detecta datos personales; auditoría y tope de responsabilidad.

**Otro rol, en Empresas:** las plantillas de ventas por cliente pueden tener **datos de personas humanas** (almaceneros, monotributistas). Ahí Changuito es **encargado del tratamiento** (art. 25) y necesita un acuerdo de tratamiento con cada pyme y seguridad acorde.

| Riesgo | P | I | Mitigación | Costo |
|---|---|---|---|---|
| Reidentificación en paneles chicos | Media | Alta | Umbrales, dominancia, grilla fija, supresión secundaria | Desarrollo |
| Fuga de datos financieros de las pymes en Empresas | Baja-Media | Alta (pérdida de confianza B2B) | Cifrado, mínimo privilegio, sin datos reales en el demo, acuerdo de tratamiento | Bajo |
| Decisiones de precio de una pyme sobre un dato erróneo de SEPA | Media | Media | Términos B2B con tope de responsabilidad (válido entre empresas) y la procedencia del dato en cada cifra | Abogado |

## 5. Promos bancarias curadas a mano

**[R]** Cada promo tiene fuente, fecha de revisión y "confirmá en la app de tu banco", sin logos de bancos (solo nombres). Las dos cifras (en caja y reintegro) y "a confirmar" para rubros o segmentos están bien pensados.

**[F]** El consumidor de la Ley 24.240 incluye a quien usa un servicio "en forma gratuita u onerosa" (art. 1). Las cláusulas que desnaturalizan obligaciones o limitan la responsabilidad se tienen por no convenidas (art. 37) ([Ley 24.240](https://servicios.infoleg.gob.ar/infolegInternet/anexos/0-4999/638/texact.htm)).

**[I]** Changuito no es el oferente del reintegro: el art. 7 y el art. 8, sobre lo que obliga la publicidad, apuntan al banco o al súper. Igual tiene un deber de información, y una exención total de responsabilidad en sus términos sería abusiva. El monto en juego por usuario es chico (topes de $10-20 mil). El riesgo es **reputacional**: un video viral de "Changuito me hizo perder el reintegro".

**Hoy la app no tiene términos y condiciones** ([R] no hay página). Hacen falta: carácter informativo, fuente y fecha de cada dato, limitación razonable (no exclusión total) y un canal "avisanos si está mal". **[R]** `acumula: "si"` con la nota "con algunas exclusiones" puede exagerar el ahorro: ante la duda, "no se sabe". **[I]** Nombrar al banco para identificar la promo es uso descriptivo; seguir sin logos y sin sugerir alianzas.

**Publicidad patrocinada.** **[V]** El DNU 274/2019 prohíbe la publicidad que por inexactitudes u ocultamientos induzca a error (art. 11), regula la comparativa (art. 15) y prohíbe sorteos condicionados a compra (art. 14) ([DNU 274/2019](https://www.argentina.gob.ar/normativa/nacional/decreto-274-2019-322236/texto)). La Res. 446/2025 rige la publicidad que es oferta desde el 3-12-2025 ([norma](https://www.argentina.gob.ar/normativa/nacional/resolución-446-2025-419693)). **[I]** "Sin tocar el ranking" es la regla correcta. Sumar: "Patrocinado" en un espacio separado del listado; nunca mezclar el precio SEPA con el del anunciante; por contrato el anunciante responde por vigencia, stock y condiciones; y si paga una cadena, declarar el conflicto en "Cómo se calcula".

## 6. Riesgos no legales

| Riesgo | P | I | Mitigación | Costo |
|---|---|---|---|---|
| **Conflicto con ProHygiene** | Media | **Alta** | Ver abajo | 0 + una consulta laboral |
| Notebook de ingesta en la casa (luz, red, robo). Con la ventana de 7 días de SEPA, una semana caída es un hueco permanente | Media | Alta | Copia de los ZIP crudos. Segunda PC o runner de respaldo. Alerta diaria si falta una fecha. **[I]** Si la notebook fuera del empleador, el riesgo pasa a Alto | Bajo |
| Un solo desarrollador | Media | Alta | El repo está muy documentado (OpenSpec, DECISIONES). Falta un runbook de una página: ingesta, secretos, deploy | 0 |
| Google Cloud: suspensión o cambio de la capa gratuita, todo en una cuenta personal | Baja | Alta | Copia de marts y código fuera de GCP. Separar la cuenta del negocio | 0 |
| Gemini: cambio de precio o de términos (ya cambiaron en 2026) | Media | Media | Abstraer el lector. Dejar siempre el monto a mano como vía | 0 |
| Marca "Changuito" registrada por otro en las clases 9, 35 o 42, y el lanzamiento masivo choca con una oposición | **Desconocida** | Alta (renombrar después de la campaña) | Búsqueda en el INPI y solicitud antes de los videos | Arancel INPI por clase, más agente opcional (verificar) |
| Operar como persona humana: responsabilidad ilimitada, facturación B2B | Alta | Media | Monotributo para facturar. SAS cuando haya ingresos o socios | Bajo |

**ProHygiene, en detalle.**

- **[F]** La LCT impone deberes de fidelidad (art. 85, que incluye la reserva sobre la información del empleador) y de no concurrencia (art. 88) mientras dure el contrato. La no concurrencia cae si el empleador la autoriza ([texto de la LCT](https://servicios.infoleg.gob.ar/infolegInternet/anexos/25000-29999/25552/texact.htm); [doctrina](https://abogados.com.ar/index.php/clausulas-de-no-competencia/16862)). **[I]** Las invenciones están en los arts. 82-83: lo que el trabajador crea por su cuenta, en principio, es suyo; lo que crea en cumplimiento de su tarea, no. Conviene leer el texto exacto.
- **[I] Tres señales de alerta en la memoria del proyecto:** el plan "app gratis, luego ProHygiene, luego demo" (venderle o probar con el propio empleador); el diseño "como los reportes de ProHygiene" y las ideas del chat DESO; una metodología de tests "portada del backup del trabajo". Nada es ilegal en sí, pero un empleador molesto puede alegar uso de información propia, más si Empresas vende análisis de P&L, que es la tarea de Rodrigo.
- **Qué hacer:** leer contrato y reglamento (exclusividad, PI, confidencialidad, equipos); no usar equipos, horario ni cuentas del empleador, y confirmar de quién es la notebook de ingesta; documentar con git que el material es propio; **pedir autorización por escrito antes de ofrecerle Empresas a ProHygiene.**

## 7. Top 5 antes del lanzamiento público

| # | Acción | Por qué antes | Costo estimado [I] |
|---|---|---|---|
| 1 | **Ordenar lo de ProHygiene:** contrato, equipos, permiso por escrito antes de ofrecerle Empresas | Puede costar el trabajo y el proyecto juntos, y empeora con la exposición | 0; consulta laboral de USD 100-200 si hay exclusividad o cláusula de PI |
| 2 | **Abogado de datos y consumo:** términos y condiciones (no existen), política de privacidad, modelo de señales, segundo consentimiento, contrato tipo con marcas | Una sola primera impresión; los términos cubren precios y promos mal informados | USD 500-1.500 por un paquete cerrado |
| 3 | **Corregir privacidad:** retención de 55 días de Google, nunca Gemini gratis, mayoría de edad, `GET /promos/productos` a POST, domicilio y mail del proyecto | Hoy la página afirma cosas que no son del todo así, y la AAIP mira la prueba | Horas + Gemini pago (centavos por ticket) |
| 4 | **Marca "Changuito" en el INPI** (clases 9, 35 y 42) y dominio | Renombrar después de los videos tira la difusión | Aranceles por clase (verificar en inpi.gob.ar), más agente opcional |
| 5 | **Señales agregadas al recibir y sin lo sensible; AAIP antes de tickets "a estudios"; copia de los ZIP crudos de SEPA** | Es la decisión más discutible del diseño, y cada semana sin copia se pierde para siempre | TAD (arancel a confirmar), horas, disco o GCS Archive casi gratis |

**Lo que puede esperar a tener usuarios:** el panel de tickets para marcas y negociar las fotos con las cadenas. Lo que no puede esperar es lo que después no se arregla: la marca, el empleador y el texto que leyeron las primeras visitas.
