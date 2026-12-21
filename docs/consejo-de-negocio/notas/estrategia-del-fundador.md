# Estrategia del fundador: foco, secuencia y criterios de salida

Rol en el consejo: estratega y operador de fundadores solos. Escrito el 29-11-2026 a partir del dossier, los informes de `investigaciones/reports`, el repo del demo de Empresas y búsquedas en la web. Marco como **Dato** lo que tiene fuente y como **Opinión** lo que es juicio mío.

---

## La tesis en cinco líneas

1. El activo es real: un pipeline de precios oficiales por sucursal a costo cero, una app en producción y una lista de unas 560 pymes con productos en góndola sacada de los propios datos. Pocos fundadores solos llegan con eso.
2. El problema no es técnico. Hay **cero usuarios, cero clientes y cero conversaciones de venta**, y casi todo el tiempo se va en construir.
3. Empresas está creciendo sin freno. Ya hace lo que los propios informes descartaron (facturación, cuentas corrientes, pedidos), y nadie pidió nada de eso.
4. La regla "no lanzo ni gasto hasta que esté pulido" protege de un riesgo chico (una mala primera impresión) y expone a uno grande: pasar 6 meses puliendo algo que nadie usa o que nadie paga.
5. Propuesta: **congelar el código de Empresas hoy, lanzar la app en dos tiempos (beta silenciosa en diciembre, lanzamiento con ruido cuando pase un umbral) y validar Empresas vendiendo antes de construir.** La decisión grande se toma el 28-02-2027 con números.

---

## 1. Diagnóstico de foco

### Lo que está bien

- **Costo casi cero.** Eso le compra tiempo, que es lo que más mata a los proyectos de un solo fundador. *Opinión:* es la mejor decisión que tomó.
- **Fuente defendible.** SEPA es oficial, por sucursal y diaria; Convi scrapea una sucursal de referencia por región (informe "Convi competidor de Changuito").
- **Disciplina de calidad.** Para vender datos a empresas, la credibilidad del número es el producto.
- **Ya identificó el cuello de botella:** "sin tickets no me sirve casi la información" (27-11).
- **Tiene un canal B2B que casi nadie tiene.** Sabe qué pymes están en góndola, con qué productos y a qué precio, antes de hablar con ellas ("Cuántas pymes venden en góndola").

### Los riesgos, en orden de gravedad

**1. Construir sin validar, sobre todo en Empresas.**
- **Dato (repo del demo):** `changuito-empresas` tiene 26 especificaciones. Entre ellas están `facturacion` ("facturación con CAE simulado"), `cuentas-corrientes`, `cobranza`, `pedidos`, `listas-y-acuerdos`, `presupuesto` y `estado-de-resultados`. Los commits del 26-11 son "Etapa comercial" y "Facturar y cobrar".
- **Dato (informe "Qué tiene que ser Changuito Empresas", 22-11):** "Contabilidad y ERP descartados". El MVP 1 es catálogo + PVP + reglas + casos. Además: "Góndola esquiva lo peor de eso porque no emite comprobantes ni toca ARCA".
- *Opinión:* en cuatro días el demo se fue hacia un ERP liviano, justo lo que la investigación propia dijo que no había que hacer. Es el patrón clásico del fundador técnico: cada pantalla nueva da la sensación de avanzar, y vender no da esa sensación. Ninguna de esas 26 specs se escribió a partir de lo que pidió una pyme real.

**2. Perfeccionismo disfrazado de estrategia.**
- "Una sola primera impresión buena" vale para el lanzamiento con ruido (videos, prensa), no para el primer contacto con usuarios. *Opinión:* casi ningún producto de consumo pega en el primer intento; pega la segunda o tercera versión, ajustada con datos de uso.
- Sin usuarios, "pulido" lo define el gusto de Rodrigo, que no es el usuario típico: arma P&L en el trabajo.
- **Dato (repo):** la app suma 277 commits desde septiembre (71 en el último mes) y va por la revisión 00057, sin un solo usuario externo medido.

**3. Dispersión.** Dos productos con muchos frentes cada uno (promos bancarias, fotos, tickets y señales en la app; P&L, costos, presupuesto, cobranza y facturación en Empresas). *Opinión:* con 12-15 horas por semana, un fundador solo sostiene **un** producto en construcción y **un** experimento de validación.

**4. El reloj de la competencia.**
- **Dato (informe Convi):** Convi existe desde agosto de 2026, ya cobra y retiene con un mail semanal.
- **Dato:** los comparadores de precios argentinos aparecen seguido en la prensa. Por ejemplo, [Ratoneando](https://www.rionegro.com.ar/?p=3387552), [PrecioYa](https://infonegocios.info/plus/precioya-la-app-que-compara-precios-de-supermercados-en-tiempo-real-con-diferencias-de-hasta-81-por-el-mismo-producto) y las notas recurrentes de iProfesional sobre "cuál es el súper más barato" ([ejemplo](https://www.iprofesional.com/finanzas/410903-cual-es-supermercado-mas-barato-buenos-aires)).
- *Opinión:* comparar precios no es un diferencial; el ticket sí. Cada mes sin usuarios es un mes sin tickets.

**5. La métrica que importa está apagada.**
- Las señales están desplegadas pero apagadas. Además, con un identificador que cambia cada día **no se puede medir retención**: no hay forma de saber si quien volvió el día 30 es el mismo del día 1.
- Propuesta concreta, compatible con la privacidad: que el teléfono mande, junto al id diario, la **semana de su primera visita** (por ejemplo "2026-W49") y contadores en tramos ("tickets este mes: 0 / 1 / 2-4 / 5+", "tiene lista: sí/no"). Eso alcanza para armar curvas de retención por cohorte sin un identificador persistente.

---

## 2. La secuencia

### Qué va primero, qué después y qué se congela

| Frente | Decisión | Por qué |
|---|---|---|
| App (Changuito) | **Primero.** Beta silenciosa en diciembre y lanzamiento con ruido cuando pase el umbral | Es la fuente de los tickets, que son la tesis de todo el negocio. Ya está en producción |
| Lectura de tickets con Gemini | **Prender ya, con tope de gasto** | Sin la foto, cargar un ticket es tipear montos y no genera el dato que vale |
| Empresas: código | **Congelar hoy.** Solo arreglos para poder mostrarlo | Ya alcanza para una demo. Más pantallas no cambian la decisión de compra de nadie |
| Empresas: validación | **Empezar ya, en paralelo, con poco tiempo** | Vender cuesta horas de conversación, no de código |
| Promos patrocinadas, panel de tickets para marcas, publicidad | **Congelado hasta tener 300+ hogares con tickets** | **Dato (informe "Paneles de tickets"):** los paneles útiles arrancan con 300-500 hogares estables |
| Pymes sin góndola, plan de USD 100 con tickets | **Fuera de los 90 días** | No hay base para venderlo |

### Cómo validar Empresas sin construir más

*Opinión:* el atajo de manual es un **MVP concierge**, que en la jerga de Rob Walling se parece al primer escalón de su ["stair step"](https://microconf.com/latest/the-stairstep-approach-to-bootstrapping): primero se vende algo chico y manual, y el SaaS viene después.

1. **Elegir 60 pymes** de la lista GS1: rubros almacén, infusiones y limpieza, presentes en 2 o más grupos de cadenas, con 5-30 productos. Conseguir quién decide (dueño, gerente comercial o *trade*) por LinkedIn o por la web de la marca.
2. **Mandar gratis "La góndola de tu marca":** un PDF o link generado desde los marts con su PVP real por cadena, la comparación contra el líder de la categoría y dónde está más caro o ausente. Es la pantalla "Primer día" del demo, pero como entregable.
3. **Pedir 20 minutos de conversación.** Preguntar por el pasado, no por el futuro (método *The Mom Test*):
   - ¿Cómo controlan hoy el precio en góndola?
   - ¿Quién lo hace y cada cuánto?
   - ¿Qué pasó la última vez que una cadena los puso caros?
   - ¿Cuánto pagan hoy por algo parecido (relevadores, NIQ, una consultora)?
4. **Ofrecer un piloto pago:** "precio fundador", USD 30-50 por mes por 3 meses, pagado por adelantado o con orden de compra. Lo que se entrega es el reporte semanal y el demo con sus datos. Una carta de intención sin plata vale poco; un pago anticipado vale mucho.

Aclaración: el rumbo del 22-11 ("herramienta de trabajo, no informe narrado") sigue siendo el destino. El reporte concierge es **un instrumento de validación**, no el producto: si nadie paga por el reporte hecho a mano, tampoco va a pagar por la herramienta.

*Opinión sobre el calendario:* en enero la Argentina corporativa está de vacaciones. Las conversaciones B2B se concentran en la primera quincena de diciembre y en febrero, y enero queda para la app, que en verano y con aguinaldo tiene un momento de consumo alto.

### Hoja de ruta de 90 días, por quincenas (1-12-2026 a 28-02-2027)

| Quincena | App | Empresas | Entregable verificable |
|---|---|---|---|
| **1-14 dic** | Cargar las promos de diciembre (ya previsto). Encender señales con cohorte semanal, tras revisar el texto. Prender Gemini con tope. Comprar dominio. Invitar a 30-50 personas reales (no colegas de datos: familia, vecinos, grupos de WhatsApp de barrio) | Congelar el código. Lista de 60 pymes. Generador del PDF "La góndola de tu marca" (es un script sobre marts que ya existen). Primeros 20 envíos | Señales encendidas y primeras 50 visitas reales. 20 envíos hechos |
| **15-31 dic** | Mirar dónde abandonan. Arreglar las 5 fricciones principales y nada más. Probar el ticket con fotos de tickets reales de 5 cadenas | 5 conversaciones antes de las fiestas | Informe de 1 página: activación y fricciones. 5 entrevistas escritas |
| **1-15 ene** | Arranca el contenido, en modo build in public: 2 videos cortos por semana con datos reales ("el mismo yogur, 38% más caro a 6 cuadras"). Ofrecer a 3-5 periodistas un dato semanal del súper más barato por zona | Pausa: solo responder | 4 videos publicados. 1 periodista que responde |
| **16-31 ene** | **Gate de lanzamiento** (ver la sección 3). Si pasa, lanzamiento con ruido: videos, Reddit/X, grupos y prensa. Si no pasa, otra quincena de arreglos y se vuelve a medir | Segunda tanda de 20 envíos, programados para la primera semana de febrero | Decisión de lanzar, registrada con los números |
| **1-14 feb** | Mail o aviso semanal de "tu lista esta semana" (Convi demostró que retiene) | 10-15 conversaciones. Ofrecer el piloto pago | 15 entrevistas acumuladas y propuestas de piloto enviadas |
| **15-28 feb** | Medir retención de la cohorte del lanzamiento a 4 semanas | Cerrar pilotos. **Decisión sobre Empresas** | **Revisión de los 90 días** con los criterios de la sección 3 |

### Presupuesto mínimo para los 90 días

| Rubro | Monto estimado | Base |
|---|---|---|
| Gemini para leer tickets | USD 5-30 por mes, con tope | **Dato:** Gemini 3.1 Flash-Lite cuesta USD 0,25 por millón de tokens de entrada y USD 1,50 por millón de salida; 2.5 Flash-Lite, USD 0,10 y USD 0,40 ([precios oficiales](https://aistudio.google.com/docs/pricing)). **Cálculo mío:** con unos 1.500 tokens de imagen y 1.500 de salida por ticket, sale alrededor de **USD 0,003 por ticket** (0,0008 con 2.5 Flash-Lite): 1.000 tickets ≈ USD 3. Para tickets usar el nivel pago. Hay que verificar en los términos si el nivel gratis usa los datos para entrenar; si es así, queda descartado para datos personales |
| Dominio | USD 10-20 por año | *Opinión:* un .com.ar o .app da credibilidad para la prensa y las pymes |
| Abogado, una consulta | USD 300-600, una vez | *Opinión:* revisar política de privacidad, consentimiento de las señales, términos e inscripción de la base en la AAIP **antes** del lanzamiento con ruido y antes de juntar tickets "para estudios" |
| Contador | Recién con el primer cobro | Ver la sección 4 |
| Publicidad paga | USD 0-100 | Solo como prueba de costo por instalación si el orgánico no arranca |
| **Total** | **≤ USD 800 en 90 días** | |

*Opinión:* propongo cambiar la regla "no gasto hasta pulir" por **"gasto con tope, atado a una hipótesis y con fecha"**. USD 30 de Gemini no son un gasto: son el precio de saber si la gente carga tickets.

---

## 3. Métricas norte y criterios de decisión

### App

- **Métrica norte:** *hogares activos por semana que hacen una acción de valor*, es decir, que arman o usan Mi compra o que cargan un ticket. Las visitas no cuentan.
- **De apoyo:** activación (nuevos que arman una lista de 5+ productos en la primera semana), porcentaje de activos con al menos un ticket por mes y retención a la semana 4 por cohorte.
- **Referencia (Dato):** la mediana de retención al día 30 en apps móviles ronda el 4% y el 5-8% ya es bueno ([UXCam](https://uxcam.com/blog/mobile-app-retention-benchmarks/), fuente de proveedor). Lenny Rachitsky pone la retención "buena" a 6 meses de una app transaccional de consumo en torno al 30% ([Lenny's Newsletter](https://www.lennysnewsletter.com/p/what-is-a-good-retention-rate)).

| Fecha | Seguir | Ajustar | Replantear |
|---|---|---|---|
| **Gate de lanzamiento (16-31 ene)** | De la beta: ≥30% arma lista y ≥20% vuelve la semana 2 | 15-30% arma lista | <15% arma lista: el problema es el valor, no el pulido |
| **28-02-2027** | ≥300 hogares activos por semana, retención semana 4 ≥20% de los activados y ≥15% de activos con al menos 1 ticket por mes | 100-300 activos o tickets entre 5 y 15% | <100 activos o <5% con tickets: el ticket como premio no funciona. Pensar un incentivo fuerte financiado por una marca, o abandonar la tesis del panel |
| **31-05-2027** | ≥1.000 activos por semana y ≥300 hogares que cargan tickets todos los meses (el primer panel vendible según el informe) | | <300 activos por semana: la app queda como portfolio o vidriera del B2B, no como negocio |

### Empresas

- **Métrica norte:** *pymes que pagaron*. Antes de eso, *conversaciones con dolor confirmado*: alguien que hoy gasta tiempo o plata en controlar precios.

| Fecha | Seguir | Ajustar | Replantear |
|---|---|---|---|
| **28-02-2027** | ≥3 pilotos pagos de ≥20 conversaciones. Construir **solo** el MVP 1 (catálogo + reglas + casos) a partir de lo que pidieron | 1-2 pilotos, o mucho interés sin pago: probar otro segmento (marcas medianas que ya pagan relevamiento, distribuidores, agencias de trade marketing) | 0 pilotos con 20+ conversaciones: congelar Empresas 6 meses. El negocio pasa a ser la app más promos patrocinadas |
| **31-05-2027** | ≥10 clientes pagos y ≥USD 500 de MRR, con al menos un cliente que renovó | | |

**Criterio global de salida (*Opinión*):** si al 31-05-2027 no hay ni 1.000 hogares activos por semana ni USD 500 de MRR, Changuito vuelve a ser un proyecto de portfolio. Sigue siendo un portfolio excelente, pero se deja de tratar como un emprendimiento al que se le dedican las noches.

---

## 4. Modelo operativo

### Horas

*Opinión:* con trabajo full time, lo sostenible por 6-12 meses son **12-15 horas por semana**. Por ejemplo, dos noches de 2 horas, el sábado a la mañana (5 horas) y una hora suelta para responder mensajes. Más que eso suele ser sprint, no régimen. El ritmo de 71 commits por mes sugiere que hoy está por encima.

Reparto propuesto durante los 90 días:

| Destino | Antes (estimado) | Propuesto |
|---|---|---|
| Producto (código) | ~95% | **50%** |
| Distribución y contenido | ~0% | **30%** |
| Conversaciones con clientes | ~0% | **20%** |

**Automatizar con IA:** código, tests y auditorías (como ya lo hace); el PDF "La góndola de tu marca" por pyme; borradores de prospección que él personaliza; un script semanal que busque las mayores diferencias de precio por zona para videos y prensa; la carga semiautomática de promos bancarias, con revisión y fuente; subtítulos y cortes de video.

**No delegar nunca:** las conversaciones con clientes y la decisión de qué *no* construir; la voz pública (los videos tienen que ser él: *opinión*, la cara del fundador con el dato convierte mejor que una marca anónima); la revisión final de cada número publicado; privacidad y consentimiento; los acuerdos de precio.

### Formalización

- **Monotributo, al primer cobro, no antes.** Es habitual ser monotributista y empleado en relación de dependencia a la vez (confirmarlo con un contador). **Dato:** desde diciembre de 2026, la categoría A de servicios tiene un tope anual de $12.009.410 y una cuota de $49.527 por mes; la C, $24.670.494 y $66.020 ([iProfesional](https://www.iprofesional.com/impuestos/469207-monotributo-arca-escalas-topes-e-importes-desde-diciembre-2026); verificar en ARCA). *Cálculo mío:* 10 clientes a USD 50 son unos USD 6.000 por año, dentro de las categorías bajas. Factura C, cobro por Mercado Pago (suscripción) o transferencia; la pyme paga en pesos, así que conviene fijar el precio en USD convertido al tipo de cambio del día de la factura.
- **SAS** cuando entre un socio, se acerque el tope del monotributo, una marca grande pida una sociedad o se empiecen a usar datos de tickets con fines comerciales (la responsabilidad limitada importa con datos personales). *Opinión:* no antes de mediados de 2027.
- **Base inscripta en la AAIP** antes de encender "sumar mis tickets a los estudios" (informe "Paneles de tickets e incentivos").

### Socio

- *Opinión:* el perfil que falta es **comercial con red en proveedores de supermercados**, no técnico. Alguien que fue *key account* o gerente de trade marketing en una pyme alimenticia o en una distribuidora, que conozca a los compradores de las cadenas y hable el idioma del dueño de pyme.
- **Cuándo:** después del 28-02. Si hay pilotos pagos, acelera; si no los hay porque Rodrigo no llega a quien decide (y no por falta de interés), es la solución.
- **Condiciones:** vesting de 4 años con 1 de cliff, nunca sin vesting; antes, 2-3 meses de prueba como asesor o a comisión.

---

## 5. Las tres decisiones a tomar ya

1. **Congelar el código de Empresas y pasar a vender.** Recomendación: sí, desde hoy. Ni una spec más hasta tener 3 pilotos pagos o hasta el 28-02, lo que llegue primero. Facturación, cuentas corrientes y pedidos quedan como están; si un cliente los pide, vuelven. Esas horas pasan a la lista de 60 pymes, el PDF de góndola y las entrevistas.
2. **Lanzar en dos tiempos en vez de esperar al producto pulido.** Recomendación: beta silenciosa con 30-50 personas reales en la primera quincena de diciembre y lanzamiento con ruido solo si pasa el gate de enero. Se conserva la buena primera impresión para el público grande, pero se pule con datos y no con gusto propio.
3. **Encender la medición y gastar con tope.** Recomendación: en la misma semana, señales con cohorte semanal (tras revisar el texto; si hace falta, el abogado se adelanta a diciembre) y Gemini con tope de USD 30 por mes. Sin medición no hay gate ni revisión de febrero; sin lectura de tickets, la tesis central no se puede probar.

---

## 6. Riesgo personal y de carrera

### El empleador

- **Dato:** la Ley de Contrato de Trabajo impone deberes de fidelidad y de no concurrencia (arts. 85 y 88): el trabajador no puede hacer negocios propios que afecten los intereses del empleador sin su autorización. Hay fallos que confirmaron despidos por emprendimientos que competían con el empleador ([iProfesional](https://www.iprofesional.com/legales/187513-empleado-infiel-armo-una-empresa-para-competir-con-su-empleador-y-ordenan-que-no-sea-indemnizado); [abogados.com.ar](https://abogados.com.ar/ratifican-sentencia-contra-empleado-que-efectuo-negociaciones-que-afectaban-intereses-de-su-empleador/2758)).
- *Opinión:* ProHygiene no vende en supermercados, así que **no hay competencia directa** y el riesgo es bajo. El riesgo está en la *higiene* de la separación:
  - **Tiempo y equipos:** nada de Changuito en horario laboral ni en equipos o cuentas de la empresa. Si la máquina de la ingesta diaria es de la empresa, moverla a una propia antes de lanzar.
  - **Material interno:** usó reportes internos del empleador como fuente de ideas para el demo. Ya decidió que tomar ideas está bien y no lo reabro. Solo sugiero dejarlo **verificable**: borrar las copias locales, confirmar que ningún archivo ni dato del empleador quede en los repos ni en el Artifact, y anotar con fecha que se hizo. Cuesta una hora y cierra el único flanco serio.
  - **Contrato:** revisar cláusulas de exclusividad o de propiedad intelectual sobre desarrollos.
  - **Visibilidad:** con videos, el empleador se va a enterar. *Opinión:* mejor contarlo antes, como proyecto personal que no compite.

### Energía

*Opinión:* el mayor riesgo de un fundador solo con trabajo full time no es quedarse sin plata: es quemarse en el mes 4 y abandonar sin haber tenido la prueba de mercado. Reglas que funcionan: un día por semana sin Changuito, un horario de corte a la noche y la revisión de 90 días como hito real, con permiso explícito para bajar el ritmo si los números no están.

### Cuándo dejar el trabajo

*Opinión*, con criterios concretos. Que se cumplan **todos**:

1. MRR de al menos el 60-70% del sueldo neto actual, sostenido 3 meses seguidos y con clientes que ya renovaron.
2. Crecimiento de al menos 10% mensual en MRR o en hogares activos durante esos 3 meses.
3. Un colchón de 9-12 meses de gastos en dólares. En la Argentina además se pierden la obra social y los aportes del régimen general: hay que sumar el costo de una prepaga y de la jubilación.
4. Que el tiempo sea el cuello de botella: demanda que no se puede atender con 15 horas por semana.

Con el escenario central de los informes (unos 100 clientes a USD 100), eso llega en un año y medio o dos. *Opinión:* lo realista es **2028**; antes, solo si los números superan claramente ese escenario. Mientras tanto, el sueldo es la inversión que financia el proyecto, no un obstáculo.

---

## Fuentes

Internas: el dossier, los informes de `C:\Users\rschmitz\Desktop\investigaciones\reports\` y el repo del demo `C:\Users\rschmitz\Desktop\changuito-empresas\` (carpeta `openspec/specs` y log de git). Las externas están enlazadas en el texto.
