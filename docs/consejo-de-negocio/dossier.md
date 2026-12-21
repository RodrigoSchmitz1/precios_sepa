# Dossier para el consejo: Changuito y Changuito Empresas

Estado al 29-11-2026. Lo escribe Claude a partir del repo, las decisiones registradas y los informes de investigación previos. Es el material común de todos los miembros del consejo: léanlo entero antes de opinar. Las fuentes para profundizar están al final.

---

## 1. Quién y con qué

- **Fundador:** Rodrigo, argentino. Trabaja en relación de dependencia en ProHygiene, en control de gestión y planeamiento: hace reportes, P&L, presupuesto y tableros. ProHygiene no vende en supermercados. Changuito empezó como proyecto de datos de portfolio y el 27-11 lo redefinió como **emprendimiento**.
- **Equipo:** una persona que desarrolla con IA (Claude). No hay socios ni inversión.
- **Costos hoy:**
  - BigQuery en capa gratuita, con cuota dura diaria y techo de 32 GiB por día.
  - Cloud Run con memoria de 1 GiB y como máximo 3 instancias.
  - La suscripción de Claude.
  - Prácticamente costo cero de infraestructura.
- **Regla vigente:** "primero termino y pulo Changuito y Changuito Empresas, después gasto". Nada pago (Gemini para leer tickets, alertas por mail, publicidad) hasta el lanzamiento.
- **Plan de lanzamiento:** "voy a ir por todo". Llenar las redes de videos y difundirlo mucho una vez que el producto esté pulido. Quiere una sola primera impresión buena.

## 2. La fuente de datos: SEPA

- **Qué es:** SEPA (Sistema Electrónico de Publicidad de Precios Argentino) es la obligación de las cadenas de informar sus precios a la Secretaría de Comercio. Se publica a diario como ZIP abierto en datos.gob.ar, con el precio de cada producto por código de barras (EAN) en cada sucursal, y las promos que declara la cadena. Es la base de Precios Claros, el sitio oficial.
- **Cobertura cargada:** unos 17-18 comercios por día, que suman 14 banderas grandes más 6 súper regionales y Farmacity (aparte, solo higiene y bebés). Son 2.510 sucursales y unos 18.240 productos idénticos que venden 2 o más empresas. Desde el 19-11 se carga el 96% de las filas del ZIP.
- **Limitaciones:**
  - Son listas de precios, no stock.
  - Algunas cadenas informan de forma intermitente: Farmacity 6 de 7 días, La Agrícola 5 de 7, Libertad nada en la semana medida.
  - No trae las promos bancarias.
  - El histórico propio empieza en septiembre u octubre de 2026.
- **SEPA Mayoristas:** existe y trae el mismo detalle (Makro, Maxiconsumo, Yaguar, Nini, Basualdo, La Agrícola Regional; sin Diarco ni Vital).
- **Marco legal leído:** Res. 12/2016, art. 5, en el texto de la Disp. 494/2024. El paquete "podrá utilizarse por quien lo requiera para su procesamiento y circulación en páginas web y/u otros medios digitales... tendrá como único fin aumentar el acceso a la información de los consumidores". No prohíbe expresamente el uso comercial ni exige registro. Rodrigo leyó el Boletín Oficial y da el riesgo por resuelto. Un informe previo lo marcó como zona gris para vender análisis a fabricantes, y competidores del tipo Turbodato ya venden datos de precios.
- **Pipeline:**
  - Una notebook en la casa de Rodrigo descarga el ZIP diario y lo sube a BigQuery con load jobs (sin costo de consulta).
  - dbt arma marts incrementales, disparados por GitHub Actions.
  - La API (FastAPI en Cloud Run) lee los marts a memoria con la Storage Read API y no consulta BigQuery por request.
  - El frontend es React/Vite servido por la misma API.

## 3. Changuito: la app gratis para el consumidor (en producción)

Es una web app pensada para el celular (PWA), sin cuentas: todo lo personal queda guardado en el teléfono. Está en producción en Cloud Run, revisión 00057 del 29-11. Todavía **no se lanzó** ni se difundió, y no hay métricas de uso ni base de usuarios.

### Lo que hace hoy

- **Barra del celular:** Promos | Buscar | **Ticket** (botón central) | Mi compra | Mis gastos. "Más" queda en el menú de arriba, con Más barato, Inflación y Cómo se calcula.
- **Portada:**
  - Una cifra de "tu compra cerca tuyo", con la cadena más barata y cuánto más sale en la siguiente.
  - "Con qué pagar esta semana": chips por día y "tu mejor opción hoy", es decir súper, tarjeta y total de tu lista.
  - Las promos del día.
  - "Ver un ejemplo" para empezar sin armar nada.
- **Zona del usuario:** barrio o localidad, o la ubicación del teléfono. Todo se calcula con las cadenas que tienen sucursal cerca.
- **Buscar / El mismo producto:** el mismo EAN en todas las cadenas, con el precio de cada una (la mediana baja entre sus sucursales), dónde está más barato y la historia del precio.
- **Mi compra (lista):**
  - **Cifra arriba:** el total en la cadena más barata de tu zona. Si marcaste tus tarjetas, incluye la promo bancaria de hoy, por ejemplo "$ 51.419 en Market pagando con la Cuenta Digital (10%)" frente a "$ 54.984 en Día sin promo bancaria".
  - **Cada producto:** foto, precio en esa cadena, su promo cerca y "más barato en X".
  - **Otras opciones hoy:** las demás cadenas y la opción "cada cosa donde está más barata".
  - **Compartir por WhatsApp.**
- **Promos:** las promos de góndola que declara SEPA, como vidriera, más "avisame cuando esté de oferta" (avisos de oferta, guardados en el teléfono).
- **Promos bancarias:**
  - **Datos:** archivo curado a mano desde las páginas de descuentos de cada súper (nunca desde Convi), con fuente y fecha de revisión por promo. Primera carga: 8 promos de Carrefour de noviembre. El 1/12 toca cargar diciembre de Carrefour, Jumbo/Disco/Vea, Coto y Día.
  - **Mis tarjetas:** el usuario marca sus bancos y billeteras.
  - **Cálculo:** "pagás en caja / te devuelven", con topes, mínimos, segmentos y canal.
- **Mis gastos:**
  - **Carga:** foto del ticket o monto a mano. La lectura de la foto con Gemini está **apagada** porque cuesta plata; sin ella, solo hay montos a mano.
  - **Lo que muestra:**
    - gasto del mes, por súper y por rubro (barras con ícono);
    - "Lo que ahorraste": promos de góndola más el banco, porque al anotar el gasto se elige con qué pagaste;
    - "Podías ahorrar X" en el más barato de tu zona, que necesita los productos del ticket;
    - lo que más compraste;
    - tu inflación personal;
    - bajar a Excel.
  - **Mes de ejemplo:** para quien no cargó nada.
- **Fotos de producto:**
  - **Fuentes:** desde el 29-11 salen de los catálogos públicos (VTEX) de Carrefour, Jumbo, Vea y Día, y como último recurso de Open Food Facts. Las sirve la propia API, así el celular no habla con terceros.
  - **Cobertura:** 67 de 70 categorías y 40 de 40 básicos.
  - **Licencia:** las fotos de catálogo no tienen licencia abierta; se usan en miniatura para identificar el producto.
- **Más barato:** vidriera por categoría con foto. Muestra la cadena que gana en más categorías cerca tuyo, por ejemplo "Market gana 44 de 66 en Palermo".
- **Señales anónimas:**
  - **Qué miden:** rubros vistos, búsquedas por categoría (nunca el texto) y avisos pedidos o quitados.
  - **Identificador:** al azar y cambia cada día.
  - **Estado:** desplegadas **apagadas**.
  - **Modelo elegido por Rodrigo:** prendidas por defecto, con aviso de una línea y un interruptor de un toque en el menú. Hay que revisar el texto con la AAIP antes de encender.
- **Escáner de código de barras:** para agregar productos a la lista.

### El problema central que Rodrigo identificó (27-11)

"Sin tickets no me sirve casi la información." Las búsquedas y las alertas son poca señal para vender a empresas, así que la app tiene que **recompensar cargar tickets**. Rodrigo descartó los sorteos, porque los bancos y los súper ya tienen promos fuertes: "quizás con software darle los beneficios". La apuesta actual es que el premio por cargar tickets sea información útil. Se lo dan cuatro cosas:

1. Mis gastos.
2. "Lo que ahorraste".
3. "Con qué tarjeta pagar", gratis, cuando la competencia lo cobra.
4. "Podías ahorrar X".

La lectura de tickets por foto está diseñada pero apagada. Según el diseño:

- **Qué lee:** solo cabecera, renglones y descuentos. Descarta DNI, tarjeta y nombre, y usa el QR de ARCA para no cargar dos veces el mismo ticket.
- **Cruce con SEPA:** directo por código de barras cuando el ticket lo trae (Carrefour, Coto, Jumbo). Si no, buscando candidatos por cadena, sucursal, día y precio.
- **Consentimiento aparte, opcional:** "sumar mis tickets a los estudios". Las compras de farmacia quedan fuera.

## 4. Changuito Empresas: el producto B2B (demo, no lanzado)

### Decisiones de Rodrigo

- **Cliente principal:** las **pymes con productos en góndola**, porque las grandes tienen equipos propios. Evaluar también algo para pymes sin productos en góndola.
- **Estrategia:** que Changuito gratis sea sólido y viral, y que por arrastre aparezca Changuito Empresas. La publicidad de marcas viene después, siempre marcada como patrocinada y sin tocar nunca el ranking por precio.
- **Ambición:** no busca un unicornio, pero "USD 100 por pocas pymes es poco"; quiere dar más a más empresas. Idea del "unicornio adaptado": copiar el modelo de un SaaS grande y ofrecerlo mucho más barato, con estructura unipersonal, más la viralidad de la app y los datos SEPA/INDEC.
- **Planes tentativos (23-11, sin cerrar):**
  - Sin plan gratis.
  - Cerca de USD 50 por mes: todo Changuito Empresas.
  - USD 100 por mes: lo anterior más la inteligencia que salga de los tickets (compradores reales, impacto de promos y publicidad, conversiones).
  - Antes se habló de un plan único de USD 100 sin costo de implementación, con el trabajo a medida aparte.
- **Rumbo de producto (22-11):** no es "insights en palabras + bandeja de avisos + páginas cargadas de texto". Tiene que ser una **herramienta de trabajo**: datos, flujos y modelos, como los SaaS grandes, no un informe narrado.
- **Profundidad:** "lo más completo e inteligente posible, que no sea visto como una calculadora". Que cruce lo que carga la empresa con SEPA y propague solo.

### Lo que tiene el demo hoy

Lo construyó en paralelo, en `Desktop/changuito-empresas`: React, con una empresa ficticia, "Tres Ríos Alimentos" (fideos, yerba, harina), con precios de la competencia reales de SEPA y series reales de INDEC, BCRA y el REM. Está publicado como Artifact privado de claude.ai, versión 8.

- **Catálogo como entrada:**
  - **Grilla editable:** PVP sugerido, mediana de góndola, tira de cadenas, contra el sugerido, contra el líder, presencia y estado.
  - **Casos:** uno por producto y regla, con responsable y estado abierto, en curso o resuelto.
  - **Reglas:** debajo del sugerido 10%, más caro que el líder 8%, margen mínimo 40%, sin presencia.
- **Primer día:** la góndola real de **tu marca** en SEPA antes de subir ningún dato.
- **Carga de plantillas Excel/CSV:** mapeo de columnas, todo o nada ante errores, cada archivo reemplaza su período. Las plantillas son Productos con EAN, Ventas con la cascada lista, descuento, bonificación y neto, Costos (receta e insumos), Gastos, Cobranza y Presupuesto.
- **Secciones de gestión:**
  - Resultados y P&L.
  - Esperado contra real.
  - Hallazgos, aunque el rumbo pide bajar el texto.
  - Clientes, con canibalización.
  - Ventas, con precio, volumen y mezcla.
  - Costos unitarios y "qué empuja tu costo", con series reales.
  - Gastos y cobranza (pérdida por inflación).
  - Erosión entre listas de precios.
  - Presupuesto con palancas.
- **Consumidores:** señales de demanda y precio pagado, simulados con la forma que tendrán los marts reales y umbral de 10 personas.
- **Pronto:** promos destacadas, compradores reales, "promo que terminó en compra".

### Investigación previa (resumen de los informes)

- **Relevamiento SaaS y mercado (21-11):**
  - No se encontró a nadie que junte P&L y costos propios con precios de góndola para pymes.
  - Precios de referencia:

    | Producto | Precio |
    |---|---|
    | Prisync | USD 99-399 por mes |
    | NIQ Byzzer | desde USD 1k por paquete; entrada en EE.UU. de USD 4.950 a 10.000 por año |
    | Vividly | cerca de USD 1.500 por mes |
    | Colppy y Xubio | ARS 68.500-253.900 + IVA por mes |

  - NIQ lanzó suscripciones para pymes en Argentina en 2026.
  - Faro Retail y Kompara, mencionados en otro chat, no se encontraron en la web.
- **"Qué tiene que ser Changuito Empresas" (22-11):**
  - Anclarse en datos de mercado para marcas de consumo masivo: la pata de precio y distribución de NIQ Byzzer/Circana, más Prisync y el flujo de Crisp.
  - Ser un sistema de registro liviano, no BI (la adopción de BI ronda el 25%, según BARC).
  - Contabilidad y ERP descartados.
  - MVP 1: catálogo vinculado a SEPA, PVP con versiones y aprobación, reglas y casos.
  - MVP 2: listas de precios con costo e inflación.
  - MVP 3: reporte vía contador.
- **"Cuántas pymes venden en góndola" (22-11, medido con los prefijos GS1 779 en SEPA):**
  - Unas 560 pymes en 2 o más grupos de cadenas, unas 300 en uno solo y unas 100 empresas grandes.
  - La pyme típica tiene 7 productos en góndola (el 10% con más productos llega a 30).
  - Con regionales e histórico, entre 1.000 y 1.400 pymes en góndola.
  - Captando del 5 al 10%, salen de 50 a 140 clientes: **USD 5.000 a 14.000 por mes**.
- **"Changuito Empresas con tickets y anuncios" (22-11):**
  - Base: SaaS de precios, y después, en este orden:
    1. promos patrocinadas a precio fijo;
    2. datos de compradores reales y encuestas (con 300-500 hogares estables);
    3. tendencias (1.000-2.000);
    4. participación de mercado (3.000-5.000 o más, y 12 meses);
    5. canje verificado tipo Ibotta, solo si una marca lo financia.
  - Sin premios hacen falta unos 100-300 mil usuarios activos por mes para juntar esos paneles.
  - Escenarios:

    | Escenario | Total | Solo SaaS |
    |---|---|---|
    | Pesimista | ~USD 3.400/mes | USD 3.000/mes |
    | Central | ~USD 18.000/mes | USD 10.000/mes |
    | Optimista | ~USD 85.000/mes | USD 26.000/mes |

  - Ley: dos consentimientos separados, datos agregados con un mínimo por celda, sin farmacia, sin guardar la foto, base inscripta en la AAIP.
- **"Paneles de tickets e incentivos" (24-11, aprobado por Rodrigo):**
  - No pagar por tickets y arrancar sin ellos.
  - En el mundo: Numerator, Circana y NIQ tienen 200-250 mil hogares estáticos; Fetch paga unos 2,5 centavos por ticket y factura unos 12.
  - Worldpanel en Argentina tiene unos 3.500 hogares que escanean en casa. Scanntech mide la tienda: el comprador que pasa por varias cadenas queda libre.
  - En Argentina, el reintegro del banco aplasta al cupón.
  - Tres paneles posibles con pocos usuarios: precio pagado contra lista, canasta y fuga entre cadenas, y respuesta a promos. Más un umbral de agregación.
- **"Convi, competidor de Changuito" (27-11):**
  - **Qué es:** convi.ar, una PWA de una persona en Córdoba, con dominio desde agosto de 2026.
  - **Datos:** scrapea el e-commerce de 12 cadenas, con una sucursal de referencia por región (unos 110 mil precios), y normaliza a diario las promos bancarias de las páginas de cada súper.
  - **Modelo:** freemium. El cruce lista × tarjetas y la carga de la lista en el sitio del súper son pagos, por Mercado Pago.
  - **Diseño y retención:** muy bien diseñada (es la mejor hecha del mercado según Rodrigo), con fotos de producto. Retiene con un mail semanal ("tu lista, cada jueves").
  - **Debilidades:** sin vigencia ni fuente por promo y sin tracción pública.
  - **Restricciones para nosotros:** sus términos prohíben extraer datos, y Rodrigo decidió no usar nunca sus datos.
  - **Diferenciales de Changuito:** dato oficial por sucursal, ticket, B2B y privacidad.

## 5. Avances recientes (noviembre de 2026, todo en producción)

- **App para el usuario (27-11):** barra con Ticket en el centro, una sola cifra, Mis gastos por rubros, inflación personal, productos vigilados.
- **Promos bancarias (27-11):** curadas a mano, con su fuente.
- **Precios deterministas (28-11):** mediana baja exacta y desempates estables.
- **Diseño v2 (29-11):**
  - fotos de producto;
  - la cifra de Mi compra con tu tarjeta;
  - Más barato como vidriera;
  - Mis gastos por lo que ahorraste;
  - "Con qué pagar esta semana".
- **Fotos de los súper (29-11):** cobertura casi total.

En Empresas, demo v8, con catálogo, casos y reglas, y consumidores simulados.

## 6. Preguntas abiertas que el consejo tiene que ayudar a resolver

1. ¿Hay negocio? ¿Cuál es el más plausible: SaaS para pymes, datos de tickets para marcas, publicidad o promos patrocinadas, suscripción del consumidor, o una mezcla? ¿En qué orden?
2. ¿La app gratis puede volverse masiva y conseguir tickets sin pagar premios? ¿Cuál es el gancho real de retención?
3. ¿Changuito Empresas tiene que vender a pymes con productos en góndola (USD 50-100) o a marcas medianas y grandes (que pagan más por medir promos)? ¿El demo actual apunta bien?
4. ¿Qué tan grandes son los riesgos legales y de plataforma? Por ejemplo: SEPA, fotos de catálogos, consentimiento de las señales prendido por defecto, datos de tickets, AAIP.
5. Para un fundador solo, con trabajo full time, ¿qué construir, qué cortar y qué medir en los próximos 90 días? ¿Cuándo lanzar? ¿Qué criterios de continuar o abandonar?
6. ¿Qué foso (moat) puede construir Changuito frente a Convi, a las apps de los súper y los bancos, y a jugadores grandes como NIQ, Scanntech y Kantar?

## 7. Fuentes para profundizar (leer solo lo que haga falta)

- **Informes:** `C:\Users\rschmitz\Desktop\investigaciones\reports\`.
  - `Relevamiento SaaS y mercado Changuito.md`
  - `Qué tiene que ser Changuito Empresas.md`
  - `Cuántas pymes venden en góndola.md`
  - `Changuito Empresas con tickets y anuncios.md`
  - `Paneles de tickets e incentivos.md`
  - `Convi competidor de Changuito.md`
- **Decisiones técnicas y de producto de la app:** `C:\Users\rschmitz\Desktop\precios_sepa\docs\DECISIONES.md` (largo; las secciones del final son las más recientes).
- **Especificaciones vigentes de la app:** `C:\Users\rschmitz\Desktop\precios_sepa\openspec\specs\*\spec.md`.
- **Demo de Empresas:** `C:\Users\rschmitz\Desktop\changuito-empresas\` (`openspec/specs/`, `README.md`, `docs/`).
- **App en producción:** https://precios-sepa-api-803135877045.us-central1.run.app
