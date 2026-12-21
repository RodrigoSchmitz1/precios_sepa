# Notas del inversor escéptico

Rol: abogado del diablo, con la cabeza de un ángel o VC latinoamericano que vio morir muchos comparadores de precios. Escrito el 29-11-2026 sobre el dossier y los informes de `investigaciones/reports`.

**Cómo leer esto.** Si algo lleva enlace, es dato con fuente. Si dice "estimo" o "supuesto", es cuenta mía y puede errarle por 2 o 3 veces. Las cifras que vienen del propio proyecto (pymes por prefijo GS1, ahorro entre cadenas, fallas de ingesta) están marcadas como "dato interno".

---

## 0. La tesis en contra, en un párrafo

Changuito tiene un motor de datos muy bueno, pero el negocio todavía no aparece por ningún lado. Hay 310 commits desde el 3-08, 57 revisiones en producción, 32 cambios archivados y dos productos, y del otro lado cero usuarios, cero conversaciones con clientes y cero pesos cobrados.

El dato diferencial, SEPA, explica la parte chica del ahorro. Según el análisis interno de dispersión, la diferencia entre cadenas la explican Maxi (-5% contra Carrefour) y Changomas (-4%). La parte grande del ahorro está en las promos bancarias, con reintegros de 20 a 30% ([Mercado](https://mercado.com.ar/marketing/modo-activa-reintegros-de-hasta-30-en-supermercados-de-todo-el-pais)). Esa parte hoy se carga a mano, tiene 8 promos de una sola cadena, y en ella ya juegan MODO, las apps de los bancos y Convi.

El negocio que se puede monetizar, que son los tickets y las marcas, depende de una función apagada y de una escala de usuarios que ningún comparador argentino independiente mostró públicamente.

---

## 1. Pre-mortem: es mayo de 2028 y Changuito fracasó

Las causas están ordenadas de la más probable a la menos probable.

### 1.1. Murió de pulido: salió tarde, una sola vez, y la ola de prensa duró una semana (probabilidad alta)

**Cómo pasa.** La regla "primero termino y pulo, después gasto", sumada a "una sola primera impresión buena", lleva a lanzar en el segundo trimestre de 2027. Los videos y una nota en iProfesional o el Cronista traen un pico de 10 a 20 mil visitas. A los 30 días queda el 3-5%.

**El antecedente local es exactamente ese.** Mirá Precios salió en la prensa con 11 mil usuarios a los dos meses y la meta de 100 mil a fin de año ([Cronista](https://www.cronista.com/infotechnology/actualidad/argentinos-crearon-una-app-que-compara-precios-y-te-dice-cual-es-la-oferta-imbatible-del-dia-en-cualquier-supermercado)). La nota siguiente hablaba de unos 15 mil ([iProfesional](https://www.iprofesional.com/tecnologia/412128-argentinos-crearon-app-ahorrar-supermercado-como-funciona)). Ratoneando, PrecioYa, Comprando y Pricely tuvieron su nota y no se conoce tracción posterior ([La Nación](https://www.lanacion.com.ar/tecnologia/asi-se-puede-buscar-el-precio-mas-bajo-de-todos-los-supermercados-producto-por-producto-nid03012024/), [Infonegocios](https://infonegocios.info/plus/precioya-la-app-que-compara-precios-de-supermercados-en-tiempo-real-con-diferencias-de-hasta-81-por-el-mismo-producto)).

**El error de fondo.** La primera impresión no es un evento único. Lo único que salva un lanzamiento es haber iterado la retención con 200 usuarios reales antes de la ola. Hoy no hay ni uno.

### 1.2. No hubo uso recurrente: el "más barato" ahorra poco y lo que ahorra mucho no escala (probabilidad alta)

**Cómo pasa.** El usuario abre la app, ve que su compra sale $3.500 menos en Market que en Día y sigue yendo al súper de la esquina el día que su banco devuelve el 25%. La cifra SEPA es correcta pero no le cambia la conducta.

**La parte que sí le cambia la conducta se cae.** "Con qué pagar esta semana" depende de un archivo curado a mano. Diciembre exige cargar Carrefour, Cencosud, Coto y Día, y además cambian todos los meses, con topes y segmentos. Con un trabajo full time, en marzo el archivo está desactualizado. Una promo vencida que el usuario descubre en la caja le destruye la confianza en una sola compra.

**La competencia en ese terreno.** MODO ya publica las promos de supermercados de 19 bancos en su propia app ([iProfesional](https://www.iprofesional.com/economia/447872-reintegro-en-coto-con-modo-como-obtener-20-por-ciento-de-devolucion-y-ahorrar-hasta-25000-pesos-por-mes)). Convi las normaliza a diario y retiene con un mail semanal.

### 1.3. Los tickets nunca llegaron (probabilidad alta)

**Cómo pasa.** Sin OCR, "Mis gastos" es un formulario de montos a mano. Nadie lo sostiene más de dos semanas: Mint, con carga automática por banco, tenía 3,6 millones de activos contra 20 millones declarados ([TechCrunch](https://techcrunch.com/2023/11/02/personal-finance-monarch-intuit-mint)). Aun con OCR prendido, el embudo del propio informe (5-15% prueba y 10-30% sigue) da unos 75 hogares estables con 5.000 activos por mes (estimo, valor medio). El primer umbral vendible, 300-500 hogares, no se alcanza nunca.

**Por qué esto mata más que la app.** El USD 100 del plan superior, los estudios para grandes y la medición de promos dependen todos de esta curva. Sin tickets, Empresas queda reducido a un monitor de precios SEPA.

### 1.4. Las pymes miraron el demo, dijeron "qué bueno" y no pagaron (probabilidad media-alta)

La pyme típica tiene 7 productos en góndola (dato interno, por prefijo GS1). El mecanismo tiene tres partes:

- **No fija el precio de góndola:** lo fija la cadena. Una alerta de "estás 8% más caro que el líder" no tiene una acción posible detrás, salvo negociar una promo con el comprador de la cadena, que es otro trabajo.
- **El súper no suele ser su canal principal:** para muchas pymes son el mayorista y el almacén, que SEPA no ve, salvo SEPA Mayoristas, que todavía no está cargado.
- **El demo pide subir plantillas de ventas, costos, gastos, cobranza y presupuesto.** Es un onboarding de ERP para una empresa donde el dueño hace todo. El propio informe del 22-11 descartó contabilidad y ERP, y el demo igual tiene P&L, cobranza y gastos.

**El resultado probable** es de 3 a 8 clientes, mitad amigos de amigos, con churn del 4-6% mensual (estimo, habitual en SaaS para pymes).

### 1.5. El fundador se quedó sin tiempo antes que sin plata (probabilidad media)

Una persona con trabajo full time sostiene a la vez cinco frentes:

- la ingesta en una notebook de su casa;
- un pipeline que ya falló del 19 al 23-11 (dato interno);
- la curaduría mensual de promos;
- dos productos;
- ventas B2B, que exigen reuniones en horario laboral.

El modo de falla no es dramático: cada incidente se come un fin de semana, el roadmap se corre y la motivación se erosiona. Además, si ProHygiene (su empleador) aparece en algún momento como piloto, referencia o fuente de ideas de Empresas, hay un conflicto de intereses y de propiedad intelectual que conviene dejar por escrito antes de cobrarle a nadie.

### 1.6. Shock de plataforma o legal (probabilidad baja, impacto total)

Hay cuatro escenarios posibles:

- **SEPA se degrada o se elimina** en una ola de desregulación. Ya fue modificada por la Disp. 494/2024. Libertad no informa y Farmacity lo hace en forma intermitente.
- **VTEX o una cadena manda una carta documento** por las fotos de catálogo, que no tienen licencia.
- **Una denuncia ante la AAIP** por las señales "prendidas por defecto". La AAIP ya sancionó por consentimiento que no se puede probar ([Allende & Brea](https://allende.com/privacidad-y-ciberseguridad/sancionan-a-un-laboratorio-por-falta-de-consentimiento-expreso-en-el-tratamiento-de-datos-personales-03-13-2025/)), y "prendido con aviso" es justo lo que no se presume.
- **La zona gris de vender análisis de SEPA a fabricantes**, que el dossier da por resuelta y un informe previo no.

Ninguno es probable por separado, pero hay cuatro.

### 1.7. Alguien con distribución hizo la parte que importa (probabilidad baja-media)

MODO, una app bancaria o la app de una cadena agrega "tu lista sale X con tu tarjeta acá". Changuito tiene mejor dato, pero ellos tienen al usuario adentro. El caso de mySupermarket en el Reino Unido es la advertencia: tuvo decenas de millones de usuarios, levantó GBP 3 millones y USD 10 millones (de Greylock y WPP) y lanzó en 2014 un tablero de "Insights" para marcas, que era exactamente el pivote B2B. Igual cerró en marzo de 2020 ([Wikipedia](https://en.wikipedia.org/wiki/MySupermarket)). Su sucesor, Trolley.co.uk, en 2022 tuvo que salir a pedir aportes por problemas de licencia de datos.

---

## 2. ¿Hay negocio? Fuente por fuente

### 2.1. SaaS para pymes con productos en góndola (USD 50-100 por mes)

**Tamaño.** El universo es de 1.000 a 1.400 pymes (dato interno, estimado por prefijo GS1, no es un padrón). El informe supone captar entre 5 y 10%. Mi supuesto para un fundador part-time sin equipo comercial es otro: en 18 meses convierte entre 1 y 3% del universo, es decir de 10 a 40 clientes, a un promedio de USD 60 porque la mitad va a pedir el plan barato. Eso da **USD 600 a 2.400 por mes**. El techo teórico con 140 clientes a USD 100 es USD 14.000, y para eso hace falta un vendedor.

**Quién paga y por qué.** El dueño o el gerente comercial de una pyme que ya vende en 2 o más cadenas, que son unas 560 (dato interno), si el producto le ahorra un viaje del repositor o le da un argumento para la negociación anual con la cadena.

**La objeción más fuerte.** "No decido el precio de góndola y con 7 productos lo miro yo en Precios Claros gratis." El producto tiene que vender una **acción** con plata atrás: el momento de pedir una promo, una cadena donde le falta presencia, el margen que pierde por la erosión de listas. No alcanza con mostrar un dato. Y cobrar en USD a una pyme argentina pone el precio en el rango de Colppy o Xubio (ARS 68.500 a 253.900 más IVA, según el dossier), que son software obligatorio. Esto es optativo.

### 2.2. Datos de tickets para marcas

**Tamaño.** Lo comprarían las ~100 empresas grandes y algunas medianas. El informe estima, en el escenario central, 5 estudios por año a USD 6.000, sin validar con un solo comprador. Yo veo **USD 0 en los primeros 18 meses**, porque hacen falta 300-500 hogares estables y para eso, con el embudo del propio informe, entre 30 y 100 mil usuarios activos por mes.

**Quién paga.** Trade marketing o insights de una multinacional o de una nacional grande, que hoy le compra a Worldpanel, NIQ, Scentia o Scanntech.

**La objeción más fuerte.** "Tu panel es de cazadores de ofertas urbanos, no está ponderado y lo maneja una persona sin empresa constituida. Mi compliance no lo aprueba." Encima, NIQ ya bajó a pymes en el Cono Sur en 2026 ([NIQ SMB Argentina](https://develop.nielseniq.com/wp-content/uploads/sites/4/2026/03/SMB-Argentina.pdf)).

### 2.3. Promos patrocinadas y publicidad

**Tamaño.** Con 10 mil activos por mes, el propio informe calcula unos USD 400 por mes. La pyme que pauta gasta USD 300 a 2.000 por mes, casi todo en Meta ([Novoads](https://novoads.ai/es/blog/presupuesto-publicidad-digital-pymes), fuente comercial). Para sacarle una parte a Meta hay que mostrar alcance segmentado por zona, y eso pide decenas de miles de usuarios.

**La objeción más fuerte.** Es un comparador cuyo activo es la neutralidad. La primera promo patrocinada mal etiquetada, o con precio desactualizado, cuesta más confianza de lo que factura. Y la Res. 446/2025 le carga requisitos al formato (vigencia, stock, CUIT del oferente).

### 2.4. Suscripción del consumidor

**Tamaño.** Con 20 mil activos por mes, si el 2% paga USD 2 por mes, son **USD 800 por mes** (estimo; conversión freemium típica de 1 a 3%).

**La objeción más fuerte.** Ya regalaste lo único por lo que se paga: el cruce lista × tarjetas, que justamente Convi cobra. Es la única señal de disposición a pagar que hay en el mercado, y no tiene tracción pública. Hoy no recomendaría cobrar, pero hay que medir si alguien pagaría antes de descartarlo.

### 2.5. Otros que el dossier no mira y que me parecen más plausibles

- **Altas de tarjetas y billeteras (CPA).** "Con la Cuenta X ahorrarías $8.000 este mes. ¿No la tenés? Abrila acá." Las fintech y los bancos pagan por cliente adquirido. Es la monetización con mejor encaje con la propuesta y con menos conflicto con la neutralidad, si se muestra separado. No encontré tarifas públicas en Argentina, así que hay que preguntarle directamente a 2 o 3 fintechs. Si la tarifa por alta es de miles de pesos, 50 altas por mes ya superan al SaaS pesimista (estimo).
- **Datos SEPA procesados para medios y consultoras.** Por ejemplo, un índice semanal por cadena y región. El mercado es chico (USD 200 a 1.000 por mes con suerte), pero da marca y credibilidad gratis.
- **El monitor de precios para las propias cadenas regionales.** Es otro comprador posible, con más plata que las pymes.

### 2.6. Orden que yo defendería

1. SaaS liviano, solo de góndola, sin P&L.
2. CPA de tarjetas en la app.
3. Promos patrocinadas a las mismas pymes del SaaS.
4. Recién después, tickets como dato.

Suscripción del consumidor y estudios para grandes: no antes de 2028.

---

## 3. Economía cuando escale

### 3.1. Costos variables e infraestructura (estimaciones mías salvo enlace)

**Lectura de tickets.** Gemini 2.5 Flash-Lite cuesta USD 0,10 por millón de tokens de entrada (imagen incluida) y USD 0,40 por millón de salida ([Google](https://developers.googleblog.com/gemini-25-flash-lite-is-now-stable-and-generally-available/)). Un ticket rinde unos 2.000 tokens de entrada y 800 de salida, o sea **menos de USD 0,001 por ticket**. Con 12.000 tickets por mes son unos USD 10, o USD 50 si los dudosos pasan por un modelo mayor.

**Conclusión: tener el OCR apagado "porque cuesta plata" es un error de priorización.** Cuesta menos que un café por mes, y sin él no hay ni medición del embudo de tickets.

**Cloud Run.** Hoy está casi en cero. Con 50-100 mil activos por mes y los marts en memoria (1 GiB por instancia, picos de sábado), calculo **USD 50 a 200 por mes**.

**BigQuery.** El pipeline gasta unos 350 GiB por mes de consulta (dato interno: unos 11,75 GiB por día), dentro del TiB gratis. El riesgo es el storage del histórico y el cruce de tickets: **USD 10 a 50 por mes** a los 18 meses si se precalcula como propone el informe.

**Fijos chicos que hoy no están en ninguna cuenta:**

- monotributo o SAS, contador y dominio;
- inscripción en la AAIP;
- una consulta legal de datos personales y publicidad (USD 500 a 1.500, una vez);
- la suscripción de Claude.

Son **USD 150 a 300 por mes** prorrateados.

**Total de caja con 100 mil activos por mes: USD 300 a 600 por mes.** La infraestructura no es el problema.

### 3.2. Adquisición: acá está la plata de verdad

Para llegar a 30 mil activos por mes con una retención a 30 días del 5-10% hacen falta de 300 mil a 600 mil visitantes nuevos en el año. Si fueran pagos, a un costo por visitante de USD 0,20 a 0,50 en Meta Argentina, serían **USD 60 mil a 300 mil** (estimo; supuesto sin fuente local firme). Eso no es financiable con los ingresos de arriba, así que la adquisición tiene que ser orgánica: videos, prensa, WhatsApp. Lo orgánico no se compra; se prueba. Hasta que no se pruebe, el plan de "llenar las redes de videos" es una esperanza, no un canal.

En B2B, cada pyme pide de 2 a 4 conversaciones más un onboarding. Estimo de 4 a 8 horas del fundador por cliente cerrado, en horario laboral.

### 3.3. Punto de equilibrio

| Umbral | Qué cubre | Cuánto hace falta (estimo) | Cuándo, en el escenario realista |
|---|---|---|---|
| **De caja** | Infraestructura, fijos y Claude, unos USD 400-600 por mes | **8 a 10 pymes a USD 60** | Mes 6 a 9 desde que empiece a vender, si empieza ya |
| **Del costo de oportunidad** | 15-20 h por semana valuadas en USD 15-25 la hora, más la caja: unos USD 2.000 por mes | **30 a 35 pymes**, o 15 pymes más CPA de tarjetas | Mes 15 a 24 |
| **Para dejar el trabajo** | Un sueldo de control de gestión senior más caja, supuesto en USD 3.000-4.000 por mes | **55 a 70 pymes a USD 60**, con churn del 4% reponiendo 2-3 por mes | No antes de 24 a 30 meses sin un vendedor ni un canal (contadores, cámaras) |

**Conclusión.** Como emprendimiento unipersonal, el equilibrio de caja es trivial. El equilibrio que importa, el del tiempo del fundador, está a dos años, y depende de una cosa que hoy tiene cero evidencia: que una pyme pague.

---

## 4. Lo que me haría cambiar de opinión: criterios a 90 días

**Condición previa.** Se lanza con lo que hay antes del 15-12 a un grupo cerrado: 200-500 personas de WhatsApp, LinkedIn y un barrio. Se prende el OCR (son USD 10). Se prenden las señales en modo opt-in, para medir sin riesgo con la AAIP. Y se arranca ya la venta de Empresas, sin esperar a que el demo esté terminado.

**Métricas de la app al día 90:**

- **Activación:** usuario que armó una lista o marcó una tarjeta.
- **Retención W4:** activados que vuelven en la semana 4.
- **Tickets:** usuarios con 2 o más tickets en 30 días.
- **Prueba de canal:** un video o una nota que traiga 1.000 o más activaciones con medición.

**Métricas de Empresas al día 90:**

- conversaciones con pymes de la lista GS1;
- pymes que pagan por adelantado (3 meses, aunque sea a USD 30);
- una conversación con trade marketing de una empresa grande y una con una fintech por CPA.

| | **Seguir** (acelerar) | **Pivotear** | **Abandonar como negocio** (queda como portfolio) |
|---|---|---|---|
| Usuarios activos por mes al día 90 | ≥ 5.000 | 1.000-5.000 | < 1.000 con canal probado y fallado |
| Retención W4 de activados | ≥ 20% | 8-20% | < 8% |
| Usuarios con 2+ tickets en 30 días | ≥ 150 | 30-150 | < 30 |
| Conversaciones con pymes | 40 hechas | 40 hechas | 40 hechas (si no las hizo, no hay veredicto: es lo primero que falla) |
| Pymes pagando por adelantado | ≥ 5 | 1-4 | 0 |
| Fintech o banco interesado en CPA | Tarifa concreta | Interés sin número | Nadie |

**Cómo leer los cruces:**

- **App bien y pymes no:** pivotear a consumidor con CPA de tarjetas y patrocinio; Empresas se congela.
- **Pymes sí y app no:** Changuito queda como vidriera y marketing; todo el foco va a un SaaS de góndola liviano, sin P&L y con SEPA Mayoristas. Hay que revisar también vender a cadenas regionales.
- **Las dos mal:** se cierra como negocio con la frente alta. Como portfolio senior ya es excelente.

**Lo que sí me convencería de poner plata:** 10 pymes pagando por adelantado sin descuento de amigo, o 300 hogares estables subiendo tickets. Lo primero prueba que hay cliente; lo segundo, que existe el activo que nadie más tiene en Argentina, que es el precio pagado por cadena y sucursal.

---

## 5. Veredicto

**En una frase:** hay un motor de datos de primera buscando cliente; hoy no es un negocio sino un portfolio sobresaliente con una opción barata de convertirse en un negocio chico, y esa opción vence si en 90 días no hay usuarios que vuelven ni pymes que pagan.

**(a) La app gratis como negocio: 3/10.** Como producto está muy bien hecha y es honesta con el dato. Como negocio, el ahorro diferencial es chico (4-5% entre cadenas), el ahorro grande depende de curaduría manual en un terreno con competencia (MODO, bancos, Convi) y la historia de los comparadores independientes en Argentina y el mundo es mala. Sube a 5 si aparece el CPA de tarjetas con números.

**(b) Changuito Empresas: 4/10.** Es la única fuente que no depende de usuarios, y eso vale. Pero el mercado es chico (1.000-1.400 pymes, 7 productos cada una), el precio no lo decide el cliente y el demo está sobredimensionado: P&L, cobranza y presupuesto para una empresa de 7 productos. Además no hubo una sola conversación de venta. Sube a 6 con 5 pymes pagando y un producto recortado a góndola, presencia, acción y mayoristas.

**(c) Fundador y ejecución: 6/10.**

- **Ejecución técnica y rigor: 8.** Hay un pipeline incremental con costo casi cero, precios deterministas, auditorías que se autorrefutan, legal leído en la fuente y una disciplina que rara vez se ve en un fundador solo.
- **Ejecución comercial: 2.** Cuatro meses construyendo dos productos sin usuarios ni clientes. Hay un "no gastar" que frena gastos de USD 10 que destraban aprendizaje, y una estrategia de lanzamiento única que es lo contrario de lo que funciona.

El promedio es 6, y lo que define si sube o baja no es técnico: es si en diciembre sale a hablar con 40 pymes y a poner la app en manos de 300 personas reales.
