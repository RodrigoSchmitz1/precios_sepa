# Decisiones de diseño

El [README](../README.md) cuenta qué hace Changuito y cuáles son las decisiones
principales. Acá está el detalle: cada caso con lo que se midió, cómo se
resolvió y qué test lo cubre ahora.

1. [Ingesta y orquestación](#ingesta-y-orquestación)
2. [Comparar cosas que no son comparables](#comparar-cosas-que-no-son-comparables)
3. [El índice de precios](#el-índice-de-precios)
4. [Destacar sin inventar un umbral](#destacar-sin-inventar-un-umbral)
   y [cuánto conviene comparar](#cuánto-conviene-comparar)
5. [Datos que se pierden en silencio](#datos-que-se-pierden-en-silencio)
6. [Cuando falta el dato](#cuando-falta-el-dato)
7. [Ruido de la fuente](#ruido-de-la-fuente)
8. [La IA interpreta, el código cuenta](#la-ia-interpreta-el-código-cuenta)
9. [Una sección que se retiró](#una-sección-que-se-retiró)
   y [lo que se midió y no se publicó](#lo-que-se-midió-y-no-se-publicó)
10. [Geografía](#geografía) y [la zona del usuario](#la-zona-del-usuario)
11. [Tests](#tests)
12. [Costo](#costo)

---

## Ingesta y orquestación

**La descarga corre en una máquina de casa y no en la nube, y no es un
descuido.** El portal `datos.produccion.gob.ar` responde 403 a los rangos de IP
de datacenter: se verificó contra GitHub Actions y Google Colab, mientras que
una conexión doméstica recibe 200. No es un problema de User-Agent. Todo lo
demás (transformación, categorización, API) sólo habla con BigQuery y Gemini,
así que corre en la nube sin restricciones.

Se descartó montar un relay por proxy residencial para saltear el bloqueo: es
eludir deliberadamente un control que el portal puso a propósito.

La ingesta corre en una notebook a las 07:00 y reintenta cada 2 horas hasta el
mediodía; más tarde, la carga pesada caería en horario de uso. Las fechas que
faltan se leen de la lista de particiones, que no consume cuota, así que un
reintento sin nada que hacer cuesta cero y termina en segundos. Como SEPA
publica los últimos 7 días, la notebook tendría que estar apagada una semana
para perder datos. `orquestacion/scripts/instalar_ingesta.ps1` deja una PC
lista con un comando.

Cuando la ingesta carga algo, dispara el pipeline de GitHub Actions en ese
momento (`disparar_pipeline.py`). El cron diario queda de respaldo: GitHub no
garantiza el horario de los cron, y hasta septiembre de 2026 arrancaba entre 3 y
6 horas tarde. El pipeline no corre si no hay nada nuevo, porque un día sin
datos rearmaba los mismos marts por ~12 GiB: decide con metadata de las tablas
(`hay_que_transformar.py`) y corre igual si el código de dbt de `main` no es el
que aplicó la última corrida. Si el dato
no llega en 3 días, falla y GitHub avisa por mail.

---

## Comparar cosas que no son comparables

El error recurrente, en nueve formas distintas:

- **La canasta básica** (una sección que ya se
  [retiró](#una-sección-que-se-retiró)) sumaba las categorías que cada
  localidad tuviera, entre 20 y 32, y comparaba esos totales entre sí. Una
  localidad con menos datos parecía más barata: la mediana era $177.419 con 20
  categorías contra $388.726 con 30. El ranking medía cuántas categorías
  faltaban, no precios. Pasaron a entrar sólo las localidades con la canasta
  **completa**, con un test que lo garantiza.

- **"Supermercado más barato"** dividía las victorias de cada cadena por *todos*
  los productos comparables de la categoría, no por los que esa cadena
  efectivamente vende. Una cadena que ofrece 20 de 148 no podía pasar de 13,5%
  por barata que fuera. Al corregir el denominador, el líder cambia en 22 de 58
  categorías.

- **La inflación** restaba el nivel de precios de dos fechas. Como ese nivel es
  la mediana de los productos que hubiera ese día, la resta mezclaba cambios de
  precio con cambios de surtido: "Bazar y hogar" en Disco daba +75,76% sin que
  ningún precio se hubiera movido. Se reemplazó por un **índice encadenado sobre
  muestra pareada** (ver abajo).

- **La gama** (económico / medio / premium) ordenaba por el precio del *envase*,
  así que donde los tamaños varían ordenaba por tamaño: la bolsa grande, que es
  la más barata por kilo, caía en "premium". En 4 de 47 categorías el
  "económico" salía **más caro por unidad** que el "premium". Como la canasta
  filtra por económico, el sesgo llegaba al número publicado.

- **Un mismo producto venía en dos unidades.** Al reconocer `EA` ("each"), el
  mismo producto pasó a llegar como "380 GR" en una cadena y como "1 EA" en
  otra: el 13,3% de los productos, que son el 50,2% de las filas. La gama
  tomaba una unidad cualquiera y dividía el precio por una mediana de
  cantidades que mezclaba gramos con conteos, así que unas milanesas quedaban
  "económicas" y entraban a la canasta como pollo a $20.566/kg. Lo publicado:
  el pollo más caro que la carne y la canasta 34% más cara de lo real (mediana
  de $371.128 contra $245.352). Ningún test fallaba, porque cada tabla era
  consistente por separado: el error estaba en cómo se unían. Hoy la gama
  tiene grano producto × unidad, y un test compara la canasta económica contra
  la gama media; contra las tablas viejas fallaba en 6 de 32 categorías. Las
  fechas ya publicadas se recalcularon con una variable de dbt, sin borrar
  filas del histórico a mano.

- **"Carne vacuna" no era carne vacuna.** La taxonomía no tenía categoría para
  el cerdo y la clasificación lo mandaba ahí, junto con achuras, cordero y
  milanesas; "Pollo" mezclaba presas con nuggets y patitas rebozadas. La canasta
  comparaba una carne abaratada contra un pollo encarecido: el pollo salía
  $11.500/kg y la carne $8.390. Se agregaron Cerdo, Otras carnes, Achuras y
  menudencias y Elaborados de carne, y se reclasificaron los 3.098 productos del
  rubro con reglas explícitas para cada confusión que apareció (una "picada" no
  es carne picada; una "milanesa de nalga" sin rebozar es un corte crudo). La
  clasificación quedó versionada: se agregan filas en vez de pisar las
  anteriores. El pollo económico pasó a $3.979/kg y la carne a $9.990.

- **"Aceite medio" era aceite de oliva.** La gama corta en tercios, por precio
  por kilo, todos los productos de la categoría. Si la categoría mezcla
  productos distintos, "medio" no es una marca intermedia sino otro producto:
  Tu canasta cotizaba el aceite a $31.194/L (todo el girasol quedaba en
  "económico"), la papa a $10.493/kg (papas congeladas) y la harina con
  rebozadores y premezclas. 21 categorías tenían el "medio" a 3 veces o más del
  "económico". Se agregaron siete categorías (aceite de oliva y especiales,
  verduras y papas procesadas, edulcorantes, premezclas, rebozadores, pastas
  frescas y comidas preparadas) y se volvieron a clasificar 11.389 productos en
  dos pasadas. El aceite medio pasó a $4.914/L, la papa a $2.990/kg y la
  harina a $2.028/kg. La serie histórica marca ese salto entre el 22 y el 23 de
  septiembre.

- **Un maple de huevos contaba como un huevo.** En las categorías que se
  cotizan por pieza, muchas cadenas informan el paquete entero como "1 UN":
  "HUEVO BLANCO CARREFOUR CARTON X 30 UNI" llega con cantidad 1. Pasaba en 65
  de 221 huevos y 150 de 354 pañales, y el huevo premium costaba $2.250. Peor
  en Higiene bebé: Tu canasta pide 100 unidades pensando en toallitas, pero la
  mediana mezclaba chupetes y mamaderas, así que la toallita económica salía
  $2.520 y esa línea sumaba unos $250.000. Hoy, en esas categorías, la
  cantidad se lee de la descripción ("X 30 UNI", "48U", "MAPLE") y sólo
  cuentan envases de 3 a 200 piezas: lo que no dice cuántas trae no tiene
  precio por pieza, y no se inventa. La lectura se revisó sobre los 1.519
  productos de las cuatro categorías para que no tome medidas como "25X25 CM"
  o "45 X 55". La toallita económica pasó a $62 y el huevo premium a $450.

- **Jumbo salía la canasta más barata del país.** La portada lo publicaba
  ("$160.079 en Jumbo y $213.084 en La Anónima") cuando, en productos
  idénticos, Jumbo es 13,7% más cara que Maxi y entre 6% y 7% más cara que
  Dia, Coto y Carrefour. Era un efecto de composición: la gama económica corta
  el tercio barato con un umbral de todo el mercado y cada cadena quedaba con
  la mediana de lo que tenía debajo. En carne, Jumbo tenía sólo puchero y dos
  picadas comunes ($7.165 el kilo); Maxi, muchos cortes, varios más baratos que
  esos pero también otros cerca del corte ($12.995 de mediana). Tener más
  surtido barato subía la mediana, y con 4,44 kg de carne en la canasta esa
  sola línea le daba a Jumbo $25.885 de ventaja. Hoy cada categoría vale lo
  mismo en todas las cadenas y se ajusta por el nivel de cada una en productos
  idénticos, como en Más barato. Donde no hay productos idénticos (la carne
  fresca: cada cadena codifica sus cortes) va el nivel general de la cadena, y
  la página lo dice. La más barata pasó a ser Maxi, la distancia entre la
  primera y la última bajó de 25% a 14%, y La Anónima de +33% a +13%.
  La auditoría del 28-10 midió el límite del método: el nivel de cada cadena
  sale de sus propios productos, no de los mismos que las demás, y comparadas
  de a pares contra Maxi las cadenas del medio cambian de lugar (Dia pasa de
  segunda a detrás de Market y Carrefour, por 1,7 puntos). Los extremos sí se
  sostienen. La página lo dice: entre cadenas que difieren en menos de 2%, el
  orden no es firme.

---

## El índice de precios

Medir inflación restando promedios es incorrecto cuando el surtido cambia. El
modelo calcula, para cada día, un factor contra la fecha anterior usando **sólo
los productos presentes en ambas**, y la variación de un período se obtiene
encadenando esos factores. La API exige la cadena completa: si a una serie le
falta un eslabón no se muestra, en vez de multiplicar salteando el hueco.

El estimador es la **media geométrica de los relativos** (índice de Jevons). El
primer intento usó la mediana y estaba mal: los cambios de precio son
esporádicos (el 97,9% de los productos no cambia de un día al otro), así que la
mediana de los relativos vale 1,0 por construcción y daba 0,00% en 563 de 564
series. Con Jevons pasan a 201 series con variación real.

Ese mismo 97,9% define cómo se presenta. La primera versión de la página abría
con un selector de categoría y mostraba sus 14 cadenas: como casi nada se mueve
de un día al otro, cualquier categoría daba una pantalla de ceros, y encontrar
la que sí se había movido era recorrer más de 50 a mano. La página ahora abre
con **el ranking completo del mercado** (una categoría es la media geométrica de
los factores de todas sus series) y la apertura por cadena es el segundo click.
Sólo entran las categorías cubiertas por al menos 3 empresas (ver más abajo):
con una sola, el número no es el mercado, es un supermercado.

**El índice no medía los básicos (2026-10-27).** Al calcular cuánto aporta cada
categoría a la inflación de la canasta apareció que el 48% de las series (599
de 1.238) no tenía factor ningún día. El factor se calculaba sólo sobre la gama
económica y pedía 20 productos distintos pareados por cadena, y los básicos
tienen pocos: el tercio económico de aceite, azúcar o papa son 3 a 5 productos
por cadena. Azúcar, manteca y papa no tenían índice en ninguna cadena; leche,
arroz y pan, en 1 o 2. La página no los mostraba y ningún test lo veía, porque
cada serie que sí tenía factor estaba bien calculada: lo que faltaba eran series.

Se midió antes de cambiar nada: contando productos distintos por cadena, con
todas las gamas y un mínimo de 10 la canasta tendría índice en 32 de 32
categorías (99,8% de su peso), contra 24. La primera corrida lo confirmó: el
26-10 la canasta tiene 32 de 32 (leche y aceite, en 14 cadenas) y el sitio 67
de sus 69 categorías con al menos 3 cadenas, contra 52 el día anterior. El
costo en ruido es chico: el desvío diario del factor de una cadena es 0,73% con
~22 productos y 0,47% con ~83. Usar todas las gamas es además lo correcto: el
IPC releva todas las variedades, y como cada relativo es de un producto contra
sí mismo, mezclar gamas no mezcla niveles de precio. El cambio no lee un byte
más (dry run: 1,308 GiB antes y después).

Con el cambio, el período pasó a ser **un mes calendario**, encadenado a nivel
mercado: cada día la categoría es la media geométrica de las series que tienen
dato ese día (con al menos 3 empresas), y el mes encadena esos días. Antes cada
serie tenía que estar completa desde el 15 de septiembre, así que una cadena
que faltaba un día quedaba afuera para siempre y la cobertura empeoraba al
crecer la historia. Un mes, además, se puede comparar con el IPC. Octubre quedó
con el método anterior, porque el crudo ya había vencido; noviembre es el
primer mes entero con el nuevo. Un test (`indice_cubre_la_canasta`) falla si
menos de 30 de las 32 categorías de la canasta tienen índice.

**Tres empresas, no tres cadenas (2026-10-28).** El mínimo diario contaba
banderas. Carrefour tiene cuatro (Carrefour, Market, Express y Maxi) que fijan
precios juntas, así que "4 cadenas" podían ser 2 empresas: Verduras, la
categoría que más aportaba a la cascada, se midió así 16 de los 27 días de
octubre, con Carrefour y Coto. Era la misma trampa que ya se había evitado en
los destacados de El mismo producto, y lo encontró la auditoría. Ahora la
empresa sale de la seed `mapeo_cadenas` y se piden 3. El costo es real: en
octubre la canasta pasó de +1,80% a +0,95%, lo medido del gasto de 73,5% a
58,1%, y Verduras, Frutas, Legumbres y Vinagre salieron de la cascada (el
ranking pasó de 46 a 37 categorías). Las que quedaron no cambiaron su
variación. Se prefirió un número sobre menos gasto a uno que llama "mercado" a
dos supermercados. La pérdida es sobre todo de octubre, que se encadena con el
índice viejo (sólo la gama económica) hasta el 25: con el nuevo, desde el
26-10 la canasta tiene 31 de 32 categorías con 3 empresas (falta Pollo), y el
test `indice_cubre_la_canasta` pasó a contar empresas sin bajar su mínimo.

**Cuánto aporta cada categoría.** El ranking dice qué se movió, pero no cuánto
pesa: un +4% en sal y un +1% en carne no se pueden comparar, porque en la
canasta se gasta cientos de veces más en carne. La página abre con la
variación de la canasta básica del mes, como un índice de Laspeyres: cada
categoría pesa lo que cuesta su cantidad del INDEC al precio del cierre del mes
anterior, y su incidencia es ese peso por su variación. Las incidencias suman
exactamente la variación de la canasta, y por eso se dibujan como cascada (un
test lo verifica sobre 200 tablas al azar). Las categorías sin índice no se
inventan: quedan afuera y la página dice sobre qué parte del gasto se midió.
Cuando no es toda la canasta, el titular lo dice ("Las 17 categorías medidas
… subieron 0,95%", no "La canasta básica subió"), y las categorías sin precio
se listan aparte, porque ni siquiera entran en el denominador de la cobertura
(auditoría del 28-10).

La primera versión tomaba el índice de cada categoría sólo en la unidad en que
la canasta la pide, y la misma página mostraba Verduras +4,48% en el ranking y
+7,25% en la cascada. La unidad importa para el peso (un precio por kilo), no
para la variación, que es de cada producto contra sí mismo: las dos secciones
usan ahora el mismo índice, calculado en un solo lugar de la API.

---

## Destacar sin inventar un umbral

Mostrar "la mayor diferencia del día" es una invitación a publicar un error de
carga. El primer intento, con las promos, fue un tope arbitrario: descartar todo
descuento mayor al 70%. Funcionaba, pero no había forma de defender el número.

El criterio que lo reemplazó es pedir **respaldo**, no fijar un techo:

- El precio de una cadena es la **mediana entre sus sucursales**, y una
  diferencia sólo se destaca si los dos extremos vienen de **3 sucursales o
  más**. Con tres, una sucursal con el precio mal cargado no puede mover la
  mediana; con dos, sí. Las demás se muestran igual, pero sin destacarse y
  diciendo sobre cuántas sucursales se calcularon.
- Se piden **3 empresas distintas**, no 3 cadenas. Carrefour tiene cuatro
  banderas (Hiper, Market, Express y Maxi) y Cencosud otras tantas: contar
  banderas hacía pasar por "está en todo el mercado" a un producto que vende una
  sola empresa, y podía titular comparando Maxi contra Express.
- En el mapa de categorías × cadenas, la celda vacía significa **"no llega a 20
  productos comparables"**, que no es lo mismo que ganar 0%. Pintarlas igual
  sería afirmar algo que el dato no dice.

---

## Cuánto conviene comparar

La pregunta es simple: si comparo antes de comprar, ¿cuánto ahorro? Por
producto, el ahorro es cuánto más barato es el precio más bajo que el precio
típico (la mediana entre empresas). Por categoría se publica la **mediana** de
ese ahorro, no el máximo, por la misma razón que en los destacados: lo que
titula con el extremo no resiste los errores de la fuente. Entran sólo los
productos que venden 3 o más empresas, con los extremos respaldados por 3 o más
sucursales. El 26-10 eran 9.501, con un ahorro típico de 5,6%; con la mediana
exacta (ver abajo), 6,7%.

**Muchas categorías daban exactamente 5,0%**: perfumería, yogur, cerveza,
pañales. Una mediana clavada en un número redondo en categorías tan distintas no
es dispersión de mercado, así que se investigó antes de publicar. No era un error
de la fuente sino **reglas de precio**:

| | Productos que venden las dos | Más cara | Igual | Más barata | Escalones |
|---|---|---|---|---|---|
| Maxi frente a Carrefour | 14.638 | 4,5% | 38% | 58% | 5% (21% de los productos), 10% (11%), 15% (2%) |
| SuperChangomás frente a Changomás | 25.309 | 0,4% | 37% | 63% | 5% (31%), 4% (29%) |

Son banderas de la misma empresa que cobran lo mismo que su hermana o un escalón
fijo menos. Entre las dos tienen el precio más bajo en el 64% de los productos
comparables, y sin Maxi el ahorro típico baja de 6,7% a 4,2%. La sección lo dice
con todas las letras: publicado sin esto, "conviene comparar" se leería como
dispersión del mercado cuando en buena parte es "andá a esa bandera".

**La pista era en parte un artefacto (2026-10-28).** La auditoría encontró que
el precio típico no era la mediana: `APPROX_QUANTILES(x, 2)[OFFSET(1)]` devuelve
el valor de abajo cuando hay una cantidad par, así que con 4 empresas la
referencia era la segunda más barata, y una empresa con dos banderas valía lo de
la más barata. Esa referencia caía seguido en el precio de Carrefour, con Maxi
un escalón de 5% justo debajo: de ahí tantas categorías en 5,0% exacto. Con la
mediana exacta (macro `mediana`, que promedia los dos del medio) son 2 de 51 y no
11, el ahorro típico sube de 5,6% a 6,7% (cambia la referencia de 2.365 de
10.389 productos) y los niveles de Tu canasta en cada cadena no se mueven más de
0,2%. Las reglas siguen en pie, porque se miden bandera contra hermana sin pasar
por la referencia: la pista que llevó a ellas estaba sesgada, el hallazgo no.

El resto de las medianas del proyecto se dejaron como están, a propósito. El
precio de un producto en una cadena (la mediana entre sus sucursales) y los
precios por categoría de cada sucursal o localidad son precios que se
muestran, y la mediana de abajo devuelve uno que alguna sucursal cobra de
verdad: $4.775 y no $4.887,50. Medido sobre El mismo producto, sólo el 0,6% de
los precios salen de dos sucursales con precios distintos, que es donde la
diferencia pesa. La mediana exacta va donde el número es una estadística contra
la que se compara, como el precio típico del mercado.

Las reglas no están escritas a mano: la API las detecta cada día comparando cada
cadena que suele tener el precio más bajo con sus hermanas de la misma empresa
(la seed `mapeo_cadenas`). Si mañana una bandera cambia su política, la página lo
refleja sola. Todo sale del índice de El mismo producto que la API ya tiene en
memoria: no consulta BigQuery.

---

## Datos que se pierden en silencio

Lo más peligroso no es el dato que rompe la corrida, sino el que desaparece sin
avisar:

- El mapeo de unidades de la fuente no contemplaba `EA` (el código GS1 de
  "each"), que cubre el **16,4% del catálogo**. Como todo lo que necesita
  cantidad descarta las filas sin unidad, esos productos quedaban fuera de la
  gama, la canasta y el índice **sin que nada fallara**.
- La composición de la canasta declaraba `Leche fluida` en gramos, siendo un
  líquido que se normaliza a `cc`: el join por unidad nunca matcheaba y **la
  leche no entraba en la canasta**, siendo uno de los ítems de mayor peso.
- La ingesta local dejó de correr cinco días y **nada avisó**. Había un test
  escrito para eso, pero comparaba los históricos contra la última fecha de los
  marts: cuando la ingesta se detiene los marts tampoco avanzan, así que la
  referencia envejecía junto con ellos y la comparación seguía dando bien.
  Encima el backfill cargaba las fechas viejas e imprimía `Cargadas`, mientras
  BigQuery las expiraba en menos de un minuto por la retención de 3 días. Se
  perdieron tres días de historia **con el pipeline en verde y reportando
  éxito**.
- El portal de SEPA estuvo caído del 26 al 27 de septiembre. El 25 llegó tarde
  y la ingesta abrió la retención del crudo para que no se perdiera, pero no la
  de `stg_productos`, su copia en dbt, donde el 24 ya había vencido. El índice
  compara cada día contra el anterior disponible, así que el 25 y el 28 quedaron
  sin factor y la página de inflación cortó su período en el 24, sin ningún
  error. Ahora la ingesta abre y cierra la retención del crudo y de sus copias
  juntas; las fechas afectadas se recalcularon con la misma variable de dbt que
  las correcciones de método.
- El ZIP que SEPA publicó para el 11 de noviembre **no traía a Cencosud**. La
  ingesta lo anotó como un comercio más que no vino y siguió, porque que falte
  uno es normal (hay un número de comercio que no viene nunca). Jumbo, Disco y
  Vea, con unos 10.000 productos cada una el día anterior, desaparecieron de El
  mismo producto, Más barato y los históricos de ese día: 11 cadenas en lugar
  de 14, sin aviso. Al revisar los históricos (66 fechas, del 7 de septiembre al
  11 de noviembre) apareció que **ya había pasado dos veces**: Cooperativa
  Obrera el 29 de septiembre y Dia el 8 de noviembre, las dos por la misma
  causa. Son 3 días de 66, dos de ellos en la misma semana. Ese 11 de
  noviembre, sin Cencosud, los productos comparables bajaron un 9% y en uno de
  cada cuatro la cadena más cara era de Cencosud, así que las brechas
  publicadas se achicaron por la cadena que faltaba y no por el mercado.
- Desde el 20 de diciembre SEPA dejó de traer a Coto. El control de cadenas
  compara con el día anterior, así que avisó una vez y después pasó en verde; al
  tercer día Coto salió de los precios y el sitio comparaba sin ella sin
  decirlo. Ahora el último precio se usa hasta **7 días** (eran 2), porque
  cambian poco: en Coto, del 1 al 19 de diciembre, a 2 días cambiaba el 2,8% de
  los productos, a 7 el 7% y a 10 el 9,2%. Dentro del tope no hay aviso general
  (la fecha está en el detalle del producto); pasado el tope el sitio nombra la
  cadena que falta y `dbt test` falla una sola vez
  (`historico_cadenas_ausentes`).

Los casos tienen ahora un test que falla si vuelven a aparecer. El de la
ingesta detenida, además, cambió la ingesta: abre la retención de particiones
antes de un backfill, la vuelve a cerrar cuando ya no hace falta, y verifica que
lo que cargó siga existiendo en vez de darlo por hecho. El de la cadena que
falta (`cadenas_del_ultimo_dia_completas`) compara el último día contra el
anterior y no contra una lista fija de cadenas: falla si una que tenía más de
1.000 productos falta o llega con menos de la mitad. En las 66 fechas ninguna
cadena perdió más de la mitad sin desaparecer del todo, así que el corte no da
falsas alarmas. Es `error` y no `warn` porque un aviso que no manda el mail no
lo ve nadie.

Ese día el sitio **usa el precio del día anterior para la cadena que falta, y
lo avisa**: qué cadenas y de qué fecha son sus precios. Se eligió sobre sólo
avisar, porque la brecha publicada seguiría achicándose por la cadena que falta
y no por el mercado. También sobre no publicar el día, que tiraría los precios
nuevos de las otras cadenas. El arrastre se sostiene en una medición: de un día
al siguiente cambia de precio el 1% de los pares producto × cadena (1,2% en
Cencosud). Tiene dos límites. Dura como máximo dos días, porque más atrás el
precio deja de ser el de hoy. Y no se escribe en los históricos, que guardan lo
que SEPA publicó y no una estimación.

Cómo quedó:
- **El arrastre vive en `mart_mismo_producto`, no en la tabla intermedia.**
  `int_precio_producto_cadena` alimenta a `mart_quien_gana` y, por él, a
  `historico_quien_gana`: completarla ahí habría escrito precios arrastrados
  en la historia. Cada fila del mart lleva `fecha_precio`. El tope es la
  variable `dias_maximos_arrastre`, que también lee el test
  `arrastre_dentro_del_tope`. Tiene que ser menor que los 3 días que retiene la
  tabla intermedia: más atrás no hay de dónde sacar el precio. Leer 3 días en
  vez de 1 suma 37 MB por corrida (de 841 a 878 MB en el dry run).
- **Más barato nacional se calcula desde el índice de Mismo producto.** Antes
  leía `mart_quien_gana`, que no tiene la cadena arrastrada, así que Más barato
  y Mismo producto habrían contado cadenas distintas el mismo día. Usa la misma
  función que la vista de la zona. En un día completo da los mismos ganadores y
  conteos que el mart en las 66 categorías. Los porcentajes difieren a lo sumo
  en una décima, porque BigQuery y Python redondean distinto los ,x5. El sitio
  hace además dos consultas menos.
- **Un producto que el último día vende sólo la cadena arrastrada toma el
  nombre de `stg_categorias`.** El mart lee los nombres del crudo de la última
  fecha, y leer tres fechas para eso triplicaría su parte más cara. Son
  productos que no llegan a la comparación: hace falta otra cadena con precio.
- Con el dato real del 11 de noviembre, el mart nuevo devuelve 30.889 precios
  arrastrados de Jumbo, Disco y Vea. En 11.098 de ellos, la cadena arrastrada es
  la más cara del producto: son brechas que el sitio había publicado achicadas.

---

## Cuando falta el dato

Al depurar las carnes quedaron pocos productos económicos de pollo y pescado, y
esos frescos se venden en pocas sucursales: con precio estrictamente local sólo
16 localidades completaban la canasta, una de CABA. Se midieron tres salidas
sobre los datos del 2026-09-09:

- Ampliar a gama económica + media: 92 localidades, pero la canasta deja de ser
  la económica.
- Tomar el tercio más barato de cada localidad: 72, pero el recorte de extremos
  saca los pollos enteros y el pollo vuelve a salir más caro que la carne.
- **Mantener la gama económica y usar la mediana provincial en las categorías
  que no tienen precio local, con un tope por canasta.**

Se eligió la última, como hacen los índices oficiales con los precios
faltantes. Cada categoría imputada va marcada en el desglose del sitio.

El tope empezó en 2, por temor a que con más precios provinciales la canasta
dejara de describir a su localidad. Ese temor se midió el 2026-09-24: en las
localidades que sí tienen precio local, se lo reemplazó por el provincial.
Imputar una categoría mueve la canasta 0,0% en la mediana y como mucho 1,9% (la
papa fuera de CABA), y aceite, azúcar, pollo y leche juntos, 0,7%. Las mismas
cadenas cobran lo mismo en toda la provincia. El tope pasó a 4, sin cambio en
la mediana.

La misma escasez decidió qué hacer con las menudencias. El INDEC incluye 270 g
de hígado, y al contrastar la composición contra su tabla por región apareció
otro error: las carnes estaban repartidas en tercios iguales, 2.090 g de vacuna,
pollo y pescado, cuando el INDEC da 4.440, 1.650 y 180. Se corrigió el reparto,
pero el hígado quedó afuera: se compra sobre todo en carnicerías, que SEPA no
cubre, y en los supermercados es un producto puntual. Es el 0,2% del costo.

---

## Ruido de la fuente

- **SEPA mezcla importes de cuota en la columna de promoción.** La portada
  mostraba colchones con "98,8% OFF". Los valores de promo son un diccionario
  chico de números redondos reusados entre productos de precio muy distinto, y
  para el más barato de cada grupo el valor es exactamente `lista/10`: las
  clásicas 10 cuotas sin interés. Un techo fijo de descuento las frenaba, pero
  dejaba la lista llena de promos clavadas en ese techo: de 200, 79 tenían
  exactamente 70% y 186 no eran alimentos. Ahora cada promo entra según la
  evidencia que la respalda (que la cadena declare el porcentaje, que el precio
  se sostenga contra otras empresas, o un techo más bajo si no hay ninguna de
  las dos) y la página dice cuál de las tres es.
- **Hay provincias enteras disfrazadas de localidad.** "BUENOS AIRES" agrupaba
  425 sucursales repartidas en 555 km. Se excluyen por dispersión geográfica y
  no por lista de nombres: una localidad real es compacta.
- **La misma ciudad venía escrita de dos formas** ("Salta" y "SALTA"), lo que la
  partía en dos y le daba la mitad de las muestras a cada una.
- **Una cadena entera puede informar mal un precio.** FANTA Zero 1,75 L figuraba
  a $309 en HiperChangomás (31 sucursales) y $369 en Changomás (53), mientras
  SuperChangomás (la misma empresa) y las otras diez cadenas la informaban entre
  $4.939 y $5.190. "El mismo producto" lo publicaba como 1.579% de diferencia, y
  revisados los 12 destacados de ese día, **los 12 eran errores de la fuente**.
  Las guardas que había miraban la coherencia de cada cadena consigo misma, que
  es justo lo que este error no rompe: los $309 salían de 31 sucursales. Ahora
  cada precio se contrasta contra la mediana **entre empresas** y el que se
  aparta no entra en la brecha, pero se muestra tachado en vez de desaparecer.
- **La marca puede venir en otro campo.** Dia manda "REPELENT NARANJ AERO" con la
  marca "BONTE" aparte: en una zona de CABA, sus 40 promos tenían marca y
  ninguna la repetía en la descripción. La página la usaba solo para poner
  mayúsculas y la descartaba, así que "vino tinto" no decía de qué bodega.
  Ahora se agrega cuando la descripción no la trae.
- **Cada cadena declara un tamaño distinto para el mismo código de barras.**
  FANTA 1,75 L: 1750 cc para unas, "1,7 cc" para Cencosud (litros cargados como
  centímetros cúbicos) y "1 unidad" para Carrefour, que es lo que se carga
  cuando no se informa el peso. Se vota un tamaño por producto, **por empresas y
  no por banderas**: contando banderas, el error de Cencosud valía tres votos.

Auditando ese hallazgo apareció un patrón que vale más que el caso: **lo que
agrega resiste, lo que titula con el extremo no**. Con el mismo filtro aplicado
a "Más barato", sólo 56 de 48.152 victorias cambian de dueño y **ninguna de las
63 categorías cambia de líder**, porque cada categoría promedia miles de
comparaciones. El índice de inflación ya recortaba los relativos fuera de
`[0,5, 2]`. La sección vulnerable era la única que publica un extremo
individual como titular.

---

## La IA interpreta, el código cuenta

Tu canasta le pasaba a Gemini las cantidades del INDEC y le pedía que armara la
canasta ajustándolas. Armaba sólo lo que el usuario nombraba: "vivo solo, como
mucha carne y muchos huevos, y tomo mate" salía con carne, huevos y yerba, y
nada más. Reforzar la regla en el prompt lo arreglaba en una corrida y fallaba
en la siguiente. Y cuando sí ajustaba, erraba la cuenta: "tomamos mucha leche"
salía con menos leche que la base de ese hogar.

Ahora el modelo devuelve sólo lo que depende del texto (cuántos adultos
equivalentes son, qué no consumen y qué sube o baja, como un factor) y la
canasta la arma el código: la base del INDEC multiplicada por el hogar, con un
test que la compara contra la tabla del INDEC de la seed `composicion_canasta`.
Los seis ejemplos de la página dan la misma canasta en corridas sucesivas.

---

## Una sección que se retiró

Hubo una sexta sección, **Canasta básica**: el costo de la canasta alimentaria
del INDEC en cada localidad. Buena parte de las decisiones de arriba salieron de
ella, y aun así se sacó el 2026-10-08. Medido ese día, 75 de las 89 localidades
eran de CABA o de la provincia de Buenos Aires, no había ninguna del norte, y
Chubut salía más barato que CABA, cuando la Patagonia es la región más cara de
la canasta oficial. No era un error de cálculo sino un límite de la fuente: SEPA
informa cadenas grandes, que fijan precios casi iguales en todo el país, y lo
que encarece una región (el almacén, la verdulería, la carnicería del barrio)
no está en SEPA. La pregunta que prometía la sección, cuánto cuesta comer en
cada lugar, el dato no la puede responder, y un número que no convence le resta
credibilidad al resto. La canasta del INDEC sigue como punto de partida de Tu
canasta, donde sí sirve.

---

## Lo que se midió y no se publicó

Dos preguntas que parecían buenas secciones y que el dato no sostiene. Se
dejan escritas porque un resultado nulo bien medido evita volver a construir
lo mismo.

**¿Una cadena cobra más donde tiene menos competencia?** No. Se comparó cada
sucursal contra la mediana nacional de su propia cadena, en las mismas
categorías y gamas, para no confundir competencia con qué cadenas hay en cada
lugar (2.451 sucursales en 431 localidades, el 26-10). Según cuántas empresas
hay en la localidad, la diferencia fue −0,26% con una, +0,22% con dos, +0,16%
con tres y +1,32% con seis o más: nada, o levemente al revés, probablemente por
costos de las ciudades grandes. Las cadenas fijan casi el mismo precio en todo
el país: entre su 5% de sucursales más baratas y su 5% más caras, Dia va de
−0,4% a +2,1% y Coto de −4,7% a +2,9%.

Lo que sí pesa es **qué cadenas hay cerca**. Con la canasta comparada en
productos idénticos, la mejor opción disponible en la localidad típica cuesta
9,3% más que la más barata del país (Maxi), y 13,5% más en la Patagonia, donde
la única cadena es La Anónima. Recalculado el 29-10 con los barrios y las
provincias corregidos, la mediana no se movió; ponderado por sucursales es
7,8%. En CABA la mejor opción a mano es casi siempre Dia, a +7,8%: Maxi tiene
una sola sucursal en la ciudad. Maxi es la más barata
disponible en sólo 33 de 382 localidades.

**¿Qué parte de los productos tiene cada cadena?** No se puede saber con SEPA.
Por catálogo daba Carrefour 82%, Coto 80%, Maxi 59% y Dia 26% de los productos
que venden 3 o más empresas, pero Changomás, SuperChangomás e HiperChangomás
informan exactamente el mismo catálogo: es la lista de la empresa, no lo que
tiene cada bandera. Por sucursal, la probabilidad de encontrar los productos
más difundidos dependía de cómo se eligieran: ordenados por sucursales, Dia
salía primera porque tiene 971 y cualquier producto suyo queda entre "los más
difundidos"; ordenados por cadenas, el grupo Changomás salía con 100% porque
informa su catálogo entero en cada sucursal. SEPA es una lista de precios
vigentes, no de stock, y un ranking de surtido premiaría a quien informa más.

---

## Geografía

Las cadenas reportan toda CABA como "Capital Federal". El barrio real se
resuelve por **point-in-polygon** contra la geometría oficial del GCBA, y desde
el 2026-10-29 manda siempre la coordenada (ver abajo).

Hasta el 2026-10-28 eso no le pasaba a Carrefour. La lista de nombres
genéricos ("CIUDAD AUTONOMA DE BUENOS AIRES") se comparaba sin normalizar
tildes, y Carrefour escribe "Autónoma": sus 360 sucursales de la ciudad (326
Express, 25 Market, 8 Carrefour y 1 Maxi) quedaban en una localidad genérica,
fuera de todos los barrios. Quien elegía Palermo en Tu canasta veía Dia, Coto,
Disco y Jumbo, pero ninguna cadena de Carrefour. Se encontró midiendo cuánta
competencia hay en cada localidad: una "localidad" de CABA tenía sólo cadenas
de una empresa. Ahora se compara sin tildes y un test
(`caba_sin_localidad_generica`) falla si una sucursal que cae dentro de un
barrio vuelve a quedar con un nombre genérico.

El mismo día apareció otro: 34 sucursales informadas con la provincia de CABA
estaban en otra parte (22 en la ciudad de Córdoba, otras en el conurbano, en
Chubut y en San Luis), y aparecían como localidades de CABA. Las coordenadas lo
delatan: no caen en ningún barrio. Ahora se les asigna la provincia de la
sucursal más cercana de otra provincia, si está a menos de 50 km, y un test
avisa (sin cortar la corrida) si queda alguna. En 3 el texto y las coordenadas
se contradicen —una "Córdoba" con coordenadas en Mendoza, "Cacheuta" con
coordenadas en Córdoba, una "Capital Federal" justo afuera del límite— y manda
la coordenada: no hay forma de saber cuál de los dos datos de la cadena es el
bueno.

**En CABA, siempre el barrio de la coordenada (2026-10-29).** Hasta ese día se
respetaba el barrio cuando la cadena informaba uno, y sólo se reemplazaban los
nombres genéricos. Al recalcular el costo de no tener opciones aparecieron 58
"barrios" en una ciudad que tiene 48: 23 sucursales en nombres que no son
barrios ("Paternal", "Once", "Pompeya", "Barrio Norte", "V Illa Lugano", "Cdad.
De Bs.As"), cada uno una localidad aparte en Tu canasta, y otras donde la cadena
dice "Almagro" y la coordenada cae en el barrio de al lado. Una lista de nombres
nunca iba a cubrir todas las variantes, así que ahora la localidad de una
sucursal de CABA es el barrio donde cae su coordenada, y el test pide eso
exactamente. Con el cambio quedan los 48 barrios oficiales.

**No sólo CABA (2026-10-29).** Un test nuevo (`localidad_no_es_otra_provincia`)
busca localidades que nombran otra provincia y encontró 12 más: seis Dia de
Jujuy cargadas con el código de San Juan, una Maxi de Jujuy como Salta, las Maxi
de Santa Rosa y Plaza Huincul como Buenos Aires, una Dia de Palermo con
"Buenos Aires" escrito en lugar del código, y la Express de Mendoza que decía
"Córdoba". La corrección por coordenadas pasó a ser general: es sospechosa una
sucursal de "CABA" fuera de todo barrio, una sin código de provincia válido o
una cuya localidad nombra otra provincia, y toma la provincia de la sucursal
limpia más cercana a menos de 50 km (prefiriendo la provincia que nombra, si
hay alguna cerca; si no, manda la coordenada). Si su localidad es un nombre de
provincia o un genérico ("Córdoba", "JUJUY", "CAPITAL FEDERAL"), toma también
la de la vecina: Carrefour usaba "Córdoba" para Jesús María, Alta Gracia o
Carlos Paz. Un nombre propio, aunque no aparezca en ningún otro lado
("Laferrere"), se conserva. Quedaron 19 sucursales corregidas y el test en 0.

## La zona del usuario

**El problema (2026-11).** El sitio pedía "tu zona" de cuatro formas que no se
hablaban: el mapa de Promos, las localidades de Tu canasta, el punto de "Dónde
comprarla", y nada en Más barato, Mismo producto e Inflación. Probado en un
celular por alguien que no lo conocía, el recorrido natural fue elegir la
localidad en el inicio y buscar un producto, y en Mismo producto la zona ya no
estaba. Fue el primer cambio hecho con OpenSpec: la propuesta, las specs, el
diseño y las tareas están en `openspec/changes/zona-compartida/`, y al
archivarse las specs pasan a `openspec/specs/`.

**Una sola zona.** Es un barrio o una localidad con sucursales, se elige una vez
(buscando o con la ubicación del teléfono, que se resuelve en el navegador y no
viaja a la API), se ve en el encabezado de todas las páginas, se recuerda en el
navegador y va en la URL (`?zona=<provincia>:<nombre>`), así cualquier link
copiado la lleva. Un link gana sobre lo guardado; uno con una zona que ya no
existe avisa. "Capital Federal" no es una zona: en CABA la zona es el barrio.

**El precio de un producto sigue siendo el de la cadena.** No hay precio por
sucursal de un código de barras, y la zona no lo inventa: dice cuáles de las
cadenas el usuario tiene cerca y cuál de ellas es la más barata. Es honesto
porque una cadena cobra casi lo mismo en todo el país (ver [lo que se midió y
no se publicó](#lo-que-se-midió-y-no-se-publicó)), y la página lo aclara con o
sin zona.

**Más barato en la zona se recalcula, no se filtra.** Filtrar las filas del
ranking nacional a las cadenas de la zona daba un número engañoso: cada
porcentaje se calculó contra todas las cadenas del país, y una cadena de Palermo
"perdía" contra Maxi aunque Maxi no esté en Palermo. La API recalcula quién gana
producto por producto entre las cadenas de la zona, desde el índice de El mismo
producto que ya tiene en memoria, con las reglas de `mart_quien_gana`. Con todas
las cadenas, el cálculo da el mismo ganador que el mart en las 66 categorías,
con los mismos porcentajes (medido el 12-11). Una cadena sin precios ese día se
ignora: el 11-11 Vea, Disco y Jumbo no tuvieron, y la zona de Palermo no podía
romperse por eso.

**Tu lista también compara en la zona (2026-11-17).** zona-compartida dejó
afuera a Tu lista, y un explore hecho por alguien sin el contexto del proyecto lo
encontró enseguida. Con "Lomas de Zamora" elegida, la lista decía "ahorrás 11%"
contra la Cooperativa Obrera, que no tiene sucursales ahí, y en la misma página
el recuadro del producto sí comparaba en la zona. Ahora la API cotiza la lista
también entre las cadenas de la zona, con el mismo criterio que Más barato: se
recalcula, no se filtra, porque "combinando cadenas" necesita la más barata de
la zona en cada producto. Las cadenas de afuera van en "Otras cadenas del país",
plegadas y sin ahorro. Un producto que no vende ninguna cadena de la zona se
nombra arriba y queda afuera de los totales. Si contara, un solo producto
regional dejaría a la zona sin ninguna cadena completa y sin titular. Change
`lista-en-tu-zona` en OpenSpec.

**El titular del producto también es de la zona (2026-11-17).** Con "Lomas de
Zamora" elegida y la Playadito de 1 kg, el titular decía "7% más caro en Coto y
2 más que en Vea", y en Lomas no hay Vea. Las tarjetas también eran nacionales,
y un recuadro verde más abajo nombraba otra cadena como la más barata de la
zona. Ahora el titular, la tira de precios y las tarjetas salen de la misma
cuenta: la de la zona, si hay zona y alguna cadena de la zona vende el producto
con precio creíble. El recuadro verde se fue, porque decía lo mismo una segunda
vez. Lo nacional queda en una línea debajo de las tarjetas y en "Otras cadenas
del país". Change `respuesta-antes-que-el-titular` en OpenSpec.

**Menos de un 5% es "casi lo mismo".** Un 3% en rosa y en letra grande
presentaba como noticia algo que no lo era. Debajo del 5% (el escalón de Maxi
frente a Carrefour, y el orden de lo que varía una cadena entre provincias), el
titular dice que cuesta casi lo mismo y cuántos pesos de diferencia hay. Tu lista
usa la misma regla desde el mismo día: con Lomas de Zamora decía "ahorrás $ 212
(2%)" en verde, y ahora dice que cuesta casi lo mismo, con la diferencia en
pesos (change `lista-casi-lo-mismo`).

**La respuesta antes que el titular.** En el celular, el titular a sangre ocupaba
media pantalla y el primer resultado de una búsqueda quedaba a 561 px, debajo
del teclado de iOS. Con una búsqueda, un producto elegido o una lista guardada,
el titular de Mismo producto pasa a la versión compacta: medido en WebKit a
414x896, la búsqueda arranca a 294 px y Tu lista a 308. Al hacerlo apareció un
error que ya estaba en producción: la banda sube 40 px y tapaba el botón "←
Todos los productos", que quedaba invisible y no se podía tocar.

**La portada también es de la zona (2026-11-17).** Con "Lomas de Zamora"
elegida, la portada seguía diciendo "Maxi" (la más barata del país) y "ahorrás
12%" entre dos cadenas que casi nadie tiene cerca a la vez. La zona cambiaba
una línea chica, no los titulares. Ahora, con zona:
- **La tarjeta principal** es "Tu súper más barato cerca", con la misma cuenta
  de Más barato en tu zona. En Lomas sigue siendo Maxi, porque Maxi tiene
  sucursales ahí, pero ahora entre las cadenas de Lomas: 62 de 64 categorías.
- **La de ahorro** cotiza la canasta en las sucursales de la zona: 10% entre
  Maxi y Express.
- **Una zona de una sola cadena,** como Rafaela, no recibe ningún ranking ni
  ningún "ahorrás". La portada dice que SEPA informa solo La Anónima y cuánto
  sale la canasta ahí.
- **Lo que más subió** sigue siendo nacional y lo dice en la misma tarjeta.

Change `portada-de-tu-zona` en OpenSpec.

**Tu lista, a mano en todo el sitio (2026-11-17).** La lista vivía al fondo de
Mismo producto, en una sección que no se llamaba "lista", y ninguna otra página
podía saber que existía. Quien tocaba "+ Lista" no veía adónde iba el producto.
Ahora es un estado compartido (`ProveedorLista`), guardado con la misma clave
de siempre, así que ninguna lista armada se perdió. El encabezado de todas las
páginas muestra el changuito con la cantidad de productos, que cambia en el
momento al agregar y también si se cambia en otra pestaña. `/lista` es su
página. La barra del celular no cambió: reemplazar "Inflación" por "Mi lista"
queda para cuando se vea si el acceso del encabezado alcanza. Change
`lista-a-mano` en OpenSpec.

---

## El buscador

**El problema (2026-11-17).** Lo encontró el explore externo y después se
midió con 20 búsquedas de la compra diaria contra el índice real:
- **"leche":** los 8 primeros resultados eran Águila, Actimel, arroz con leche,
  Kinder, Cofler y Cindor.
- **"huevos":** el primero era el huevo Kinder.
- **"azucar":** Coca Cola, Schweppes y Nido.
- **"pan":** mantecas y tapas de empanada.
- **"yerva":** nada.

El buscador buscaba pedazos de texto ("pan" está dentro de "empanada") y
ordenaba por la cantidad de cadenas. Como casi todos los productos están en 13
o 14 cadenas, el orden real era el alfabético.

**Palabras, ortografía y relevancia.**
- **Palabras:** cada palabra buscada tiene que ser el comienzo de una palabra
  del producto. Así "gall" sigue encontrando galletitas.
- **Ortografía:** se igualan b/v, s/z/c suave, y/ll y la h muda, tanto en el
  producto como en la búsqueda.
- **Orden:** lo que se buscó va primero. Primero la categoría que la búsqueda
  nombra entera, después la que nombra en parte. Después, el producto que tiene
  las palabras en el nombre que muestra la página. Recién después cuentan las
  cadenas.

Después del cambio, las 20 búsquedas devuelven su categoría arriba, "yerva"
encuentra lo mismo que "yerba", y las que ya andaban ("fideos", "cafe",
"detergente", "fernet") siguen igual. Una búsqueda tarda menos de 0,1 s: un
vocabulario ordenado por índice deja buscar el prefijo con bisect.

**La memoria (17-11, el mismo día).** Con un set de palabras por producto, el
índice pasó de 101 a 215 MiB (47.637 productos). Cloud Run tiene 512 MiB y
cortó por memoria 13 veces en las revisiones 00028 y 00029. Se me pasó porque
revisé los logs justo después del deploy, antes de que llegara tráfico. Ahora
las palabras visibles y las de la categoría se guardan como tuplas de cadenas
internadas: la misma palabra en miles de productos es un solo objeto, y la
tupla de cada categoría se comparte. El texto completo, que solo sirve para
armar el vocabulario, queda como un único texto. El índice ocupa 105 MiB más
8 de vocabulario, con los mismos resultados en las 20 búsquedas. Desde ahora,
los logs se revisan unos minutos después del deploy y no enseguida.

**Lo que no se arregló, a propósito.**
- **Pañales con "pan":** sin tilde, "pañal" empieza con "pan". Sacarlo haría
  que "panales" no encontrara pañales, así que queda en la lista, después de
  todo lo que dice "pan" entero.
- **Errores de clasificación:** son de la categoría de dbt, no del buscador.
  Actimel figura como "Leche fluida" y el "JABON PAN BLANQUEADOR" como Pan.
  Quedan anotados para revisar la clasificación.

---

## Las promos de tu lista

**El problema (2026-11-18).** Lo que se aprende en el sitio se aprende una
sola vez: "Maxi", "da casi lo mismo". Lo que cambia cada semana son las promos
de lo que uno compra, en el súper que tiene cerca, y no estaban conectadas con
la lista ni con el detalle de un producto. Fue el candidato 5 del explore
externo.

**Lo que se midió antes de hacerlo.** Con las promos del 17-11, leídas con
`list_rows` y sin cuota:
- **Volumen:** había 103.272 promos válidas. 8.963 de los 47.637 productos de
  Mismo producto tenían al menos una.
- **Productos comunes con promo cerca:** se tomaron los 400 productos que están
  en más cadenas y se contó cuántos tienen una promo a menos de 3 km del centro
  de la zona.
  - Caballito: 122.
  - La Plata: 103.
  - Palermo: 85.
  - Lomas de Zamora: 62.
  - Bahía Blanca: 59.
  - Rafaela: 12.
- **Si conviene:** en casi 9 de cada 10 de esos casos, la promo queda debajo
  del precio más bajo del producto.
- **Quién informa promos:** casi todas las de productos comparables son de
  Cooperativa Obrera, Carrefour y Día. Coto informó 37, y Disco y Jumbo,
  ninguna.

**Las reglas.**
- **Cerca:** a menos de 3 km del centro de la zona (`RADIO_PROMOS_KM` en
  `api/mapa_promos.py`). Usar las sucursales del lugar dejaba afuera a la de
  cuatro cuadras que está en el barrio vecino, y en un barrio chico quedaban una
  o dos.
- **Vigente:** la fecha de fin se lee de la leyenda ("hasta 23/11/2026", "al
  30/11/2026", "hasta el 2026-11-20"), y la trae el 98% de las promos. Las
  vencidas se descartan, porque los datos son del día anterior y una promo
  "hasta el 17/11" leída el 18 ya no sirve. Las de Día "hasta agotar stock" van
  sin fecha.
- **Qué promo se muestra:** solo la que deja el producto más barato que la
  cadena más barata de la zona. Un café de Carrefour a $ 6.383 en promo no
  sirve si Maxi lo vende a $ 5.989 sin promo. Es una sola regla
  (`promosQueConvienen`), la misma en Tu lista y en el detalle.
- **Por producto:** una promo por cadena, la más barata, y hasta 3 en el
  detalle. En Tu lista, la mejor.

**Por qué el total no las incluye.** Los totales comparan el precio de cada
cadena en todo el país. Las promos son por sucursal, y Coto, Disco y Jumbo casi
no las informan. Sumarlas al total haría ganar a la cadena que más informa, no
a la que cobra menos. Por eso van aparte, debajo de cada producto.

**Costo y memoria.** Sale del índice del mapa, que ya estaba en memoria. Sumar
`id_producto` y el índice por producto lo llevó de 18,1 a 22,1 MiB con las
filas reales. Una lista de 60 productos en Palermo se resuelve en 4 ms y no
consulta BigQuery.

---

## La historia del precio

**El problema (2026-11-18).** El sitio sabía cuánto costaba un producto hoy,
pero no cuánto costaba antes. `int_precio_producto_cadena` vence a los 3 días y
el crudo a los 4, así que no podía decir "tu yerba bajó" ni ayudar con la
sospecha de "inflan y después descuentan". Fue el candidato 6 del explore
externo, con la condición de medir antes el almacenamiento. La historia solo se
junta desde el día en que se empieza a guardar: el pasado no se puede rehacer.

**Lo que se midió.** Con la metadata de las tablas (`__TABLES__`, sin cuota) y
dos consultas chicas sobre `int_precio_producto_cadena` del 16 y 17-11, unos
100 MiB en total:
- **Espacio:** 7,1 de los 10 GiB gratuitos estaban usados.
- **Foto diaria:** 229 mil precios por producto y cadena, unos 8,5 MiB por
  día. Llenaba lo que queda en menos de un año.
- **Cuánto cambia:** de un día al otro cambiaron 2.950 precios (1,3%) y
  aparecieron 1.023 productos.
- **Ruido de la mediana:** 1.539 de esos cambios vinieron con otra cantidad de
  sucursales informando, y la mitad era de menos del 3%. Es la mediana que se
  mueve cuando entra o sale una sucursal, no la cadena que remarca. Los 1.411
  con las mismas sucursales eran casi todos del 3 al 10%.

**La decisión: un registro de cambios.** `historico_precio_producto` guarda una
fila por producto y cadena solo cuando el precio cambia (o la primera vez). La
primera corrida guardó 204.719 filas en 10,2 MiB. La segunda (datos del 18-11)
sumó 6.962 filas en 0,34 MiB, más que los 4 mil estimados: 5.814 precios que
cambiaron (3.948 de ellos en 3% o más) y 1.148 productos nuevos, casi todos de
Día. Son unos 125 MiB por año. Una foto semanal ocupaba unos 440 MiB por año y
perdía el día del cambio.
- **La fuente es `mart_mismo_producto`:** el mismo precio creíble que muestra
  la página. Los saltos de más del 50%, que son errores de carga, no entran, y
  el "antes $ X" coincide con lo que la página mostró ese día.
- **Una cadena que no vino o viene arrastrada** no suma filas: no está en el
  mart, o trae el mismo precio.
- **Es data irrecuperable,** como los otros históricos: nunca `--full-refresh`.

**Qué se cuenta.** `mart_cambio_precio` se queda con el último cambio de cada
producto y cadena si pasó en los últimos 30 días, fue de 3% o más y es el
precio de hoy (`cambio_precio_dias` y `cambio_precio_minimo_pct` en
`dbt_project.yml`). La API lo pega a cada precio del índice de Mismo producto.
El detalle dice "Bajó 10% el 25/11 (antes $ 4.000)" y Tu lista dice "Bajó 6%
en Día el 25/11", solo si cambió en la cadena más barata de tu zona. Sin cambio
no se dice nada, nunca "sin cambios": antes de empezar a guardar no se sabe.

**Costo.** Las dos tablas nuevas leen unos 30 MiB por corrida, contra un tope
de 32 GiB por día. La API las lee con la Storage Read API, sin cuota. Queda para
cuando haya un mes de historia: si una promo es real o si el precio subió antes.

---

## Compartir por WhatsApp

**El problema (2026-11-18).** En la Argentina, un sitio de precios se difunde
por WhatsApp, en el grupo del barrio o el de la familia. Le pedí un producto a
producción con el user agent de WhatsApp y llegó el `index.html` genérico, sin
`og:title`, `og:description` ni `og:image`. WhatsApp no ejecuta JavaScript,
así que los links llegaban sin tarjeta, solo con una URL de Cloud Run que
parece un virus. Tampoco había botón para compartir, ni `apple-touch-icon`, ni
manifest. Y el favicon era el logo por defecto de Vite. Fue el candidato 7 del
explore externo.

**La tarjeta la arma la API.** `servir_frontend` completa el `<head>` del
`index.html` compilado según la página (`api/compartir.py`):
- **Qué cambia:** la descripción, `og:title`, `og:description`, `og:url` y el
  host de la imagen.
- **El host** sale del pedido, con https detrás del proxy de Cloud Run. Si un
  día hay dominio propio, sigue andando sin tocar nada.
- **Todo texto se escapa:** el código del producto llega por la URL y la
  descripción viene de SEPA.
- **El `<title>` de la pestaña no se toca:** la app no lo actualiza al navegar,
  y entrar por el link de una yerba dejaría su nombre en la pestaña aunque
  después se pase a Inflación.
- **Alternativas descartadas:** prerenderizar no sirve para 47 mil productos,
  y detectar crawlers por user agent es frágil.

**Un producto dice su rango, no la cadena más barata.** "Playadito yerba mate
suave 500g · de $ 2.490 a $ 2.850 en 14 cadenas", y debajo "Mirá dónde conviene
en tu zona". La cadena que conviene depende de la zona y esa regla vive en el
frontend. Repetirla en el servidor sería tenerla en dos lugares, y un link de
Palermo abierto en Rosario nombraría una cadena que ahí no está.

**Sin esperar.** Si el índice de Mismo producto no está en memoria, va la
tarjeta general y el índice se carga en segundo plano. En una instancia fría
la carga tarda unos 4 segundos, y el crawler corta antes.

**El botón Compartir.** Está en el detalle del producto:
- En el celular abre el menú nativo (`navigator.share`). En la computadora
  copia el link.
- El texto es el nombre del producto y el titular que muestra la página,
  tomado de la pantalla. Así dice exactamente lo mismo, sin una segunda regla.
- "En tu zona" pasa a ser la zona de quien comparte ("En Palermo, CABA cuesta
  casi lo mismo..."): para quien lo recibe, "tu zona" no es la suya.

**Íconos.** El favicon es ahora el chango de la marca. `apple-touch-icon`, los
íconos del manifest y la imagen de 1200x630 se generan una vez con
`frontend/scripts/generar_iconos.py` (Playwright) y quedan commiteados. No
van en el build porque casi nunca cambian.

**Queda afuera:**
- **Dominio propio:** cuesta plata y es decisión de Rodrigo.
- **Una imagen por producto.**
- **Compartir Tu lista entera:** primero hay que decidir si reemplaza o suma a
  la lista de quien la recibe.
- **Pedidos HEAD:** el sitio responde 405, igual que antes. WhatsApp pide con
  GET.

---

## Tu canasta confiable

**El problema (2026-11-18).** El diferencial de Tu canasta es que los números
se puedan creer, y tenía tres fallas que decían "no está terminado". Fue el
candidato 8 del explore externo. Las reproduje en producción, en WebKit a
414 px, con la canasta del INDEC para 2 adultos y 2 chicos en Lomas de Zamora.
- **El "+" no se veía en el celular.** La caja del control medía 77 px y el
  contenido 106 px, y el "+" caía en x=117, fuera del `overflow-hidden`. En
  Pan desaparecía el "−". La regla que lleva los campos a 16 px, para que iOS
  no haga zoom, agrandaba el número, y el control se encogía dentro de la fila.
  El campo, además, era `type=number` y mostraba "20.86" con punto.
- **El mapa del paso 4 abría en el Obelisco** con la zona en Lomas. Si se
  tocaba el centro del mapa, recomendaba sucursales de San Telmo y daba "en
  una sucursal $ 738.063".
- **Dos totales que parecían la misma cuenta.** El paso 3 decía "En Maxi te
  sale unos $ 514.122". Aun con el punto en Lomas, el paso 4 daba Carrefour
  $ 676.951 (31 categorías), y el paso 3 tenía a Carrefour en $ 556.269. La
  diferencia: el paso 3 suma solo las 25 de 32 categorías que venden todas las
  cadenas, para comparar parejo. Quedan afuera azúcar, papa, verduras, frutas,
  pollo, pescado y huevos, y eso se decía en letra chica.

**Lo que se cambió.**
- **El control de cantidades:**
  - No se encoge. En el celular comparte la fila con la gama, que baja de línea
    si no entra; en la computadora queda la grilla de siempre (`sm:contents`).
  - El campo es de texto con teclado decimal. Muestra "20,86", acepta coma o
    punto y aplica el valor al salir del campo, para no pelear con lo que se
    está escribiendo.
  - Medido en WebKit: 32 de 32 filas enteras a 375 y a 414 px.
- **El paso 4 arranca en el centro de la zona** y calcula sin tocar nada. Tocar
  el mapa lo mueve; cambiar la zona lo lleva a la nueva. En Lomas, las
  sucursales quedaron a menos de 1,5 km.
- **El paso 3 dice qué suma.** Su titular empieza "En las 25 categorías que
  venden todas, …". Debajo, una línea visible dice que verduras, frutas, pollo,
  huevos y 3 más no entran ahí y que el paso 4 sí las suma. El total de la
  canasta entera es uno solo, el del paso 4.

**Lo que no se hizo:** completar el paso 3 con las 7 categorías que faltan al
precio de la zona, igual en todas las cadenas. Los números se habrían parecido,
pero diría "en Maxi te sale $ X" contando verdura que Maxi no informa.

**Un caso que queda así a propósito:** una canasta guardada con otra localidad
(Córdoba con la zona en Rosario) compara cadenas en Córdoba y busca sucursales
en Rosario. El paso 4 es "cerca tuyo", y tu zona es dónde estás.

---

## Las cadenas cerca de tu zona

**El problema (2026-11-18).** Para el sitio, "las cadenas de tu zona" eran las
que tienen sucursal dentro del barrio o de la localidad. Medido en `/zonas`,
331 de las 559 zonas (59%) tenían una sola cadena. En 147 de ellas había otra
empresa a menos de 3 km del centro, entre ellas las 10 de CABA. En Villa
Soldati la portada decía "Tu única cadena cerca: Día — SEPA informa una sola
cadena en tu zona", con cuatro empresas o más a unas cuadras. Más barato decía
que no había con qué comparar. El barrio es un límite administrativo, y la
gente compra cerca, cruce o no el límite. Fue el candidato 9 del explore
externo, que pedía "decirle la verdad al que no tiene opciones". Medirlo mostró
que primero había que dejar de decir que no tenía opciones a quien sí las
tiene.

**La regla.** Las cadenas de una zona son las que tienen sucursal en el lugar
más las que tienen una sucursal a menos de 3 km de su centro
(`RADIO_CERCA_KM` en `api/mapa_promos.py`). Es el mismo radio de las promos
cercanas: una sola definición de "cerca". El cambio está en `/zonas`, así que lo
toman juntos la portada, Más barato, Mismo producto y Tu lista. Con 5 km
quedaban 176 zonas de una sola cadena, casi lo mismo que con 3. Con 3 se suman
menos cadenas lejanas en el conurbano denso.
- **Antes:** 331 zonas con una cadena, 90 con dos y 138 con tres o más.
- **Después:** 186, 85 y 288. Ninguna de CABA queda con una sola.
- **Villa Soldati:** pasa a tener Coto, Día, Express y Jumbo, y Más barato dice
  "En tu zona, Coto es la más barata en 34 de las 47 categorías".
- **Costo:** armar `/zonas` pasó de 25 a 267 ms, y por eso se arma una vez por
  carga del índice del mapa. Antes se armaba en cada pedido.

**Lo que cuesta no tener opciones.** Las 186 zonas que siguen con una sola
cadena son 90 de Día, 40 de La Anónima, 34 de la Cooperativa Obrera y 12 de
Vea, y la otra cadena más cercana está a una mediana de 50 km.
- **La portada dice a cuánto está:** en Rafaela, "La otra cadena más cercana,
  Cooperativa Obrera, está a unos 35 km"; en Esquel, a 195 km.
- **Y cuánto saldría la misma canasta** en la cadena más barata del país:
  "En Maxi (Carrefour), la más barata del país, sale 12% menos".
- **Se presenta como un costo, no como un "ahorrás":** la más barata del país
  no está a mano. Es el dato de "lo que sí pesa es qué cadenas hay cerca", que
  estaba medido desde octubre y no se había publicado. Con el ranking del
  18-11, Día está +8% sobre Maxi y La Anónima +14%.
- **Sin total nacional, sin cifra:** la Cooperativa Obrera y Vea no venden el
  80% de la canasta y no tienen total nacional. Ahí la portada dice solo la
  distancia.

**Queda como estaba:**
- **Tu canasta** sigue cotizando por localidad, como dice su spec. En Villa
  Soldati el paso 3 puede comparar el país, rotulado como tal.
- **El ahorro de la portada,** cuando la localidad no alcanza para cotizar,
  sigue siendo el del país, y lo dice.

---

## Formatos de una cadena

**El problema (2026-11-18).** Mismo producto mostraba Changomás,
SuperChangomás e HiperChangomás en tres filas, y Carrefour, Market y Express
en otras tres. El titular decía "3% más caro en Coto que en Changomás y 1 más",
que no se entiende. El explore externo propuso juntarlos: "Changomás (3
formatos)", "Carrefour (Market, Express, Hiper)" y Maxi aparte. Fue el
candidato 10.

**Lo que se midió antes.** Sobre los 47.740 productos de Mismo producto, las
banderas de una empresa no cobran lo mismo:

| Par | Productos | Mismo precio | Diferencia |
|---|---|---|---|
| Carrefour y Market | 18.425 | 89% | — |
| Carrefour y Express | 5.599 | 44% | p90 de 8% |
| Changomás y SuperChangomás | 27.696 | 36% | SuperChangomás 4% más barata de mediana |
| Changomás e HiperChangomás | 27.725 | 38% | — |
| Vea y Disco | 9.320 | 9% | Vea 4% más cara |

Juntar cada empresa en una fila habría escondido diferencias reales.
SuperChangomás es una de las dos cadenas que explican el ahorro por comparar
(ver "Dispersión y reglas de precio").

**La decisión: agrupar solo lo que cobra exactamente lo mismo.** En el detalle,
los formatos de una cadena con el mismo precio, la misma marca de creíble y la
misma fecha van en una fila: "Changomás · HiperChangomás", con las sucursales
sumadas (`utils/formatosDeCadena.ts`).
- **Los que cobran distinto siguen separados.** En el aceite Cocinero, Carrefour
  y Market ($ 6.925) van juntos, y los tres Changomás ($ 6.649, $ 6.929 y
  $ 7.069) y Express ($ 7.129) quedan en sus filas.
- **Quedan afuera:** Maxi, porque tiene otra lógica de precio (−5% de mediana
  contra Carrefour), y Vea, Disco y Jumbo, porque para la gente son súper
  distintos.
- **Las filas por producto** bajan de 4,29 a 3,48, y de 14 a 12,4 en los 400
  productos más comunes.
- **Los titulares y extremos** nombran las cadenas: hasta tres con "y", y "y N
  más" solo con más de tres. Los formatos al mismo precio se nombran juntos. En
  10.501 productos, el precio más bajo lo comparten formatos de una misma
  empresa, y de ahí venía el "y 1 más".

**Qué no cambia:** ningún precio, total ni porcentaje. Tu lista, Más barato y
Tu canasta siguen por bandera, porque sus totales sí difieren. Las cadenas de
una zona también siguen por bandera: una zona puede tener un Express y no un
Carrefour.

---

## Arreglos del segundo explore

**El problema (2026-11-19).** Un segundo explore externo, con un agente sin
contexto que usó el sitio en el celular antes de leer el código, encontró ocho
errores concretos. Los verifiqué contra la API y el código, y se confirmaron
todos.

**Los arreglos.**
- **Unidades escritas en el buscador.** "leche la serenisima 1 litro" daba 0
  resultados, porque los tamaños se indexan como "1l" y "1lt", y "litro" no es
  el comienzo de ninguna palabra. `normalizar` lee "litro(s)", "kilo(s)",
  "gramo(s)" y "mililitro(s)" después de un número como su abreviatura. El
  índice no cambia.
- **Buscar zona por palabras.** "lomas zamora" no encontraba Lomas de Zamora,
  porque se buscaba el texto entero dentro del nombre. Ahora cada palabra tiene
  que ser el comienzo de una palabra del nombre o de un alias, sin contar "de",
  "la", etc.
- **Un mismo lugar con nombres parecidos es una zona.** Laferrere aparecía tres
  veces ("Laferrere", "Gregorio de Laferrere" y "Gregorio Laferrere"). Se
  juntan los lugares de la misma provincia a menos de 2 km cuando las palabras
  de un nombre están contenidas en las del otro. Medido con los datos del día:
  las zonas pasan de 559 a 531, y 26 quedan con alias (Villa Lugano con Lugano,
  José C. Paz con y sin punto, Paternal y La Paternal, Bariloche, Escobar,
  Derqui...). Alguno es un barrio y su ciudad (Nueva Córdoba en Córdoba). Con
  las cadenas a 3 km dice casi lo mismo, y "nueva cordoba" sigue encontrando
  la zona. Un link viejo con un alias abre la zona.
- **El ejemplo de la portada, con zona.** La Coca Cola comparaba todas las
  cadenas del país sin decirlo. Con zona compara las cadenas cerca, si al menos
  dos venden el producto. En Palermo pasa de +26% (Maxi a La Anónima) a +7%,
  entre Vea y Market. Si no alcanzan, dice "en todo el país".
- **"N sucursales en el país"** en la sección "En tu zona" del detalle: el
  conteo es de toda la cadena.
- **"Ninguna cadena cerca informa precio de"** en vez de "No se consigue en tu
  zona", en Tu lista y en el titular del detalle. SEPA es una lista de precios,
  no de existencias.
- **El paso 4 de Tu canasta compara lo comparable.** El "Mejor total" es el que
  cubre más categorías y, a igual cobertura, el más barato, igual que el orden
  de la API. "Contra una sola" solo resta si cubren lo mismo, y cada opción
  incompleta dice qué le falta ("sin Papa y tubérculos").
- **El paso 4 arranca en 3 km,** el radio de "cerca" de la zona y las promos.
  Con 2 km, el Maxi de Lomas, a 2,5 km, estaba en la zona y no en este paso.
  Ahora entra en la opción de 3 sucursales.

**Lo que queda para otro change:** un total "con las promos de tu súper
cerca". En Tres Arroyos, la Playadito de 1 kg sale $ 4.890 en Vea frente a
$ 5.199 en la Coope (precio de lista), pero la Coope de calle Colón la tiene en
promo a $ 4.080. El titular recomienda Vea con la promo más barata a la vista.

---

## El total con las promos cerca

**El problema (2026-11-19).** Tu lista y el titular de un producto comparan el
precio de lista de cada cadena. Las promos se muestran debajo, pero no entran en
ninguna cuenta. El segundo explore externo mostró que así la recomendación puede
salir al revés: en Tres Arroyos, el titular dice que la Playadito de 1 kg
conviene en Vea a $ 4.890, y más abajo, en la misma pantalla, la Cooperativa
Obrera de Colón 33 la tiene en promo a $ 4.080.

**Lo que se midió.** Con los índices en memoria, sin cuota:
- **Canasta de 20 productos genéricos:** las promos no cambian el ganador en
  ninguna de 63 zonas. Esos productos casi no tienen promos.
- **Listas realistas** (200 listas de 12 productos al azar entre los 400 más
  comunes, en 60 zonas), con promos vigentes sin compra múltiple y de una sola
  sucursal por cadena a menos de 3 km:
  - la cadena más barata cambia en la mitad de las listas (mediana 52,5%, p75
    64%);
  - en 45 de las 60 zonas cambia en el 20% o más;
  - cuando cambia, la lista sale un 4% menos de mediana (13% en Lanús).
- **Quién pasa a ganar:** casi siempre Día. Sus promos son precios
  promocionales de la sucursal, sin club ni tarjeta. Los "2do al 50%" están
  marcados como compra múltiple y no cuentan.
- **Promos por sucursal que informa cada cadena:** Día 960, Carrefour 956,
  Cooperativa Obrera 707, Market 224, La Anónima 214, Express 69, Coto 33, Maxi
  26. Los tres Changomás, Vea, Disco y Jumbo no informan ninguna.

**La decisión.** El total de siempre sigue a precio de lista: meter las promos
haría ganar a la que más informa (ver "Las promos de tu lista"). La otra cuenta
va aparte:
- **En Tu lista, debajo del total de siempre:** "Con las promos de esta semana
  conviene Cooperativa Obrera (Colón 33 · Tres Arroyos): te sale $ 34.471, 12 de
  tus productos en promo, hasta el 30/11".
  - Se calcula en una sola sucursal real por cadena, la que deja la lista más
    barata (`promos_de_lista`, `POST /api/promos/lista`). Responde en 17 a 52 ms
    desde memoria.
  - Solo aparece si cambia el ganador o baja el total un 1% o más.
- **Las cadenas que casi no informan se nombran** (menos de 50 promos por
  sucursal, `POCAS_PROMOS_POR_SUCURSAL`): "Vea casi no informa promos en SEPA:
  si tiene, no están en esta cuenta".
- **En el detalle, debajo del titular:** "Con promo: $ 4.080 en Cooperativa
  Obrera (Colón 33 · Tres Arroyos), hasta el 30/11". El titular de precio de
  lista no cambia.

---

## La lista en el centro

**El problema (2026-11-19).** Tu lista es la tarea con más valor del sitio:
armar lo que compro siempre y ver dónde me conviene, ahora también con las
promos cerca. Pero en el celular se llegaba solo por un changuito sin texto. La
barra de abajo tenía Inflación, la sección más analítica, y la portada no
arrancaba por la lista. Lo marcaron los dos explores externos.

**La barra.** Rodrigo decidió que "Mi lista" ocupe el lugar de Inflación en la
barra del celular, con el número de productos. Inflación sigue en el menú de la
computadora, en "¿Qué querés saber?" de la portada y en `/inflacion`.

**El armado rápido.** Son 40 básicos en seis grupos (almacén, desayuno,
lácteos, bebidas, limpieza, higiene), y cada uno se suma o se saca con un toque.
- **De dónde salen:** de una lista fija de búsquedas (`BASICOS` en
  `api/mismo_producto.py`) que la API resuelve con el buscador del sitio, una
  vez por día.
- **Por qué búsquedas y no categorías:** el producto "más común" de cada
  categoría de la canasta del INDEC daba una polenta para Harina, un
  endulzante para Azúcar, una crema para Quesos y un postre para Yogur. Con el
  texto que tipea la gente salen Playadito 1 kg, Natura 1,5 L, Ala o Favorita,
  casi siempre en 13 o 14 cadenas.
- **Un detalle que apareció al probarlo:** con la lista vacía, el primer toque
  la convertía en "lista con productos" y el armado se plegaba, justo cuando se
  estaba armando. Ahora, si se entró con la lista vacía, el armado queda arriba
  y abierto toda la visita, y la comparación aparece debajo. Con productos al
  entrar, queda plegado en "Sumar básicos".

**La portada.** Con productos guardados, debajo del buscador aparece "Tu lista
· 3 productos: en Vea te sale $ 13.465", con el mismo pedido y la misma vista
que Tu lista. Con zona compara las cadenas cerca. Sin lista, la portada queda
como antes.

---

## Todos los supermercados de SEPA y Farmacity

**Lo que se midió (2026-11-19).** Se bajaron a la PC los 7 ZIP diarios de SEPA
minoristas del 13 al 19 de noviembre, sin tocar BigQuery. El portal no acepta
descargas parciales, así que se bajaron enteros, unos 330 MB cada uno.
- **SEPA trae 17 o 18 comercios por día, no decenas.** Los 8 que se cargaban
  eran el 96% de las filas: 14,4 millones de precios por día.
- **Lo que faltaba** son unas 540.000 filas por día (4%) y 506 sucursales:
  - seis supermercados regionales: Toledo (Mar del Plata, 28), Comodín y Maxi
    Comodín (Jujuy, 26), Mariano Max (Córdoba, 11), California (Misiones, 7),
    La Agrícola Regional (Crespo, 4) y Unicoop (Patagones y Viedma, 3);
  - Farmacity y Simplicity: 335 sucursales en 17 provincias, unos 1.950
    códigos de barras;
  - tres tiendas de estaciones de servicio (Axion, Deheza, Estación Lima), con
    unos cientos de productos.
- **Casi no abren territorio nuevo:** muy pocas de esas sucursales quedan a más
  de 3 km de una que ya estaba. Suman una cadena más en ciudades grandes fuera
  de CABA, que es lo que Rodrigo prioriza. Para crecer de verdad en cobertura
  haría falta otra fuente: SEPA solo obliga a las cadenas grandes.
- **Libertad (comercio 16)** estaba en la lista y no vino ningún día de esa
  semana. Queda por si vuelve.
- **Costo:** +4% de filas, dentro del plan gratuito. Eran 7,2 GiB guardados y
  unos 405 GiB por mes de consultas en noviembre.

**Qué entra y cómo.**
- **Los seis regionales entran como cadenas plenas.**
- **Las estaciones de servicio quedan afuera.**
- **Farmacity entra como farmacia**, por decisión de Rodrigo. Compara sus
  productos en El mismo producto, con "farmacia" junto al nombre, y compite en
  Más barato solo en Higiene y Bebés. No cuenta como cadena cerca, no arma
  zonas y no entra en los totales de Tu lista ni en Tu canasta.
- **La regla vive en un solo lugar.** El formato y si el comercio informa
  todos los días están en `seeds/mapeo_cadenas.csv`. Los rubros de la farmacia
  están en la variable `rubros_farmacia` y en la macro `compite_en_rubro`. El
  test `farmacia_solo_en_sus_rubros` lo vigila desde afuera.

**Comercios que no informan todos los días.** En la semana medida, Farmacity
faltó 1 día y La Agrícola 2. El control `cadenas_del_ultimo_dia_completas`
habría puesto el pipeline en rojo cada vez, así que esos dos están marcados con
`informe_diario = false` y el control no los cuenta. Esos días El mismo
producto usa su último precio dentro del tope de arrastre, como con cualquier
cadena que falta. El control sigue igual para el resto.

**Inflación no salta.** Las series se encadenan por cadena y categoría, y solo
cuentan las que tienen el mes completo. Una cadena nueva entra al mes de
llegar, y una intermitente no entra.

**Un bug viejo que apareció de paso.** `deteccion_cambios_comercio` marcaba los
21 comercios como "modificación" todos los días, porque comparaba la fila
entera y `stg_comercio` suma columnas propias que la foto anterior no tiene.
Ahora compara solo lo que viene de SEPA (CUIT, razón social y bandera).
`deteccion_cambios_sucursales` marca 1.122 de 2.510 sucursales con las mismas
columnas a los dos lados, así que ahí la causa es otra. Queda para revisar
aparte.

**Cómo se probó sin tocar producción.**
- Los modelos se construyeron vacíos (`--empty`, 0 bytes procesados) en un
  dataset aparte, `dbt_prueba_comercios`.
- Los tests unitarios corrieron ahí, incluido uno nuevo con una farmacia que
  gana Perfumería y no aparece en Golosinas.
- Que `dbt seed` sin `--full-refresh` acepta las columnas nuevas del seed se
  verificó cargando primero la versión vieja.
- La memoria del índice de El mismo producto se estimó con los ZIP: unas 13.400
  filas de precio más sobre unas 205.000, un 6,5%.

---

## Compartir y pegar la lista

**El problema (2026-11-19).** En una familia la compra se arma entre varios,
pero Tu lista vivía solo en el navegador de quien la armó. Una lista que
llegaba escrita por WhatsApp había que cargarla producto por producto. Lo marcó
el segundo explore externo como oportunidad 3.

**Compartir.** "Compartir lista" abre el menú nativo del celular con un texto
que se entiende sin abrir el link: los productos con sus cantidades y dónde
sale menos, en la zona de quien comparte. Donde no hay menú nativo, copia el
texto y el link juntos.
- **El link lleva la lista entera** (`/lista?l=<id>x<cant>-…`, unos 800
  caracteres con 50 productos) y no se guarda nada en el servidor.
- **Separadores:** `x` y `-`, porque WhatsApp y los navegadores no los
  escapan, y la coma sí.

**Abrir una lista recibida.** Se muestra cotizada en la zona de quien la abre y
no toca la lista guardada hasta que la persona elija, por decisión de Rodrigo.
- **Sin lista propia:** se guarda directo.
- **Con lista propia:** se elige entre sumar (en un producto repetido queda la
  cantidad mayor) y reemplazar.
- **Al resolverla,** el parámetro sale de la URL: recargar no repite la
  pregunta.

**Pegar una lista escrita, sin IA.** Rodrigo eligió el buscador del sitio en
vez de Gemini: es gratis, instantáneo y no hay nada que abusar. Cada renglón
pierde las viñetas, los emojis y las palabras de relleno, y separa la cantidad
del principio o del final. "1 kg" se reconoce como tamaño y no como cantidad.
Si el renglón nombra solo un básico ("yerba", "leches"), va primero el producto
de los básicos. La persona ve lo elegido y lo puede cambiar o sacar antes de
sumar.

**Medido sobre 30 renglones típicos de una lista.**
- **Antes**, con el buscador solo:
  - "2 leches" buscaba el 2% de grasa;
  - "1 docena de huevos" no traía nada;
  - "yerba" daba primero "Amanda P4 N Trad".
- **Ahora**, en un solo pedido de 0,13 s, los 30 renglones traen candidatos y
  en 27 el primero es razonable. Los otros tres se arreglan con un toque:
  - "galletitas" trae primero unas Saladix de jamón;
  - "leche la serenisima" trae la Protein;
  - "atún" ofrece una lata de Whiskas como tercera opción.

**Un detalle del E2E.** WebKit sin interfaz no resuelve el portapapeles, así
que la prueba usa un portapapeles de prueba y verifica el texto exacto que se
copia.

---

## Mis gastos y la barra nueva

Openspec `mis-gastos-y-barra-nueva` (2026-11-22). Mis gastos registra lo que
cada persona gasta en el súper a partir de la foto del ticket o de un monto
anotado a mano. Todo queda en el teléfono, sin cuentas.

**La barra del celular cambió.** Pasó a ser Promos | Buscar | Mi lista |
Mis gastos | Más. "Buscar" es Mismo producto, adonde lleva el buscador de la
portada, y es lo que más usa la gente de afuera (unas 25 IP distintas en los
registros del mes, contra 59 en total). Más barato y Tu canasta pasaron a la
hoja "Más", junto con Inflación y Cómo se calcula. Más barato repite lo que ya
dice la tarjeta principal de la portada. A Tu canasta la abrieron unas 9 IP,
pero solo 3 la usaron con la IA, y se va a unir con Mi lista en otro change.
En la computadora el menú conserva todo y suma Mis gastos.

**Qué imprime cada cadena** (fotos públicas de prensa, 2026-11-22):
Carrefour y Jumbo imprimen el código de barras de 13 dígitos debajo de cada
producto. Coto imprime código interno + código de barras con un cero adelante,
y las promos como línea propia con importe negativo. Día imprime solo texto
abreviado ("GASEOSA COCA SIN AZU"). Los pesables traen un código que empieza
con 2 con el precio adentro. Varios imprimen DNI y tarjeta parcial. De ahí
salen los dos caminos del cruce: por código, directo contra el índice de
Mismo producto, y sin código, por candidatos de la misma cadena con precio
parecido (±15 %), elegidos por Gemini o descartados.

**La foto no se guarda y la respuesta es una lista blanca.** La API arma la
respuesta solo con los campos previstos (cadena, CUIT del comercio, sucursal,
fecha, comprobante, total, líneas y descuentos), así que un DNI que el modelo
transcriba igual nunca sale. El modelo devuelve las líneas de cada foto por
separado y la API saca el tramo repetido donde dos fotos se superponen. Dos
líneas iguales dentro de una misma foto se quedan: son dos compras.

**"Hubieras pagado" compara precio de lista con precio de lista.** Se toman
las líneas vinculadas tal como figuran en el ticket, antes de los descuentos,
y se comparan con la cadena de la zona más barata que tiene todos esos
productos. Para comparar, lo vinculado tiene que cubrir al menos el 60 % del
ticket. Comparar lo pagado con promos contra precios de lista haría parecer
cara una compra hecha con descuento. El umbral vive en `api/tickets.py` y la
página lo recibe en cada lectura.

**Gemini con facturación.** En el plan gratis, Google puede usar lo que se le
manda para mejorar sus productos, y eso contradice el aviso de que la foto no
se guarda. Antes del deploy se activa la facturación del proyecto de la clave.
Con Flash-Lite cuesta del orden de USD 0,001 por ticket. Topes en memoria: 20
tickets por hora por IP y 2.000 por día, por instancia.

**Medido con Gemini real** (`gemini-flash-lite-latest`, 2026-11-22, las
cuatro fotos públicas, sin guardarlas en el repo):

| Ticket | Líneas leídas | Vinculadas | Cómo |
|---|---|---|---|
| Carrefour | 3 de 3 | 3 | por código |
| Coto (dos recortes) | 4 de 4 visibles + 1 promo | 2 | por código; el pesable y el repasador (código interno) no |
| Jumbo | 1 de 1 | 1 | por código |
| Día | 1 de 1 | 0 | sin código; el candidato no entró por precio |

- Las 7 líneas con código de barras se vincularon, y la categoría salió bien
  en todas. Se tarda entre 3 y 6 segundos por ticket.
- El código del vino de Coto lo leyó mejor el modelo (`07790805012027`) que
  la transcripción a mano de los fixtures.
- La promo de Coto salió como descuento.
- En ninguna respuesta apareció el DNI ni la tarjeta, que la foto de Jumbo
  muestra.
- En Día la Coca sin azúcar no tuvo candidato: el ticket es de enero de 2025
  y el precio de hoy en SEPA está fuera del ±15 %. Con tickets del mes no
  debería pasar. Para tickets viejos queda la categoría (Gaseosas).
- Dos ajustes salieron de esta prueba:
  - Con el nombre "Carrefour", gana Carrefour y no Maxi (Carrefour).
  - "04712 - 00116390" se guarda como "04712-00116390", así el control de
    duplicados no falla.

**Excel y no CSV.** Excel en es-AR espera `;` y coma decimal, y un CSV mal
abierto rompe los montos. SheetJS se baja del CDN oficial (la versión de npm
está abandonada) y se carga con `import()` al tocar el botón: 492 KB en un
chunk aparte que no pesa en la carga de la página.

## Mi compra: Mi lista y Tu canasta en una sola sección

Openspec `mi-compra` (2026-11-22). Mi lista y Tu canasta respondían lo mismo,
"¿dónde me sale más barata la compra?", con dos niveles de detalle: productos
exactos y categorías. En los registros del último mes Tu canasta la abrieron
unas 9 IP y solo 3 la completaron con la IA. Se unieron en **Mi compra**
(`/lista`), con la lista de productos exactos como base: el precio es el de
ese producto y no una mediana de categoría, y es la que se conecta con Mis
gastos.

**De Tu canasta se conservó:**
- La IA que interpreta el hogar.
- La canasta básica del INDEC.
- Repartir la compra entre súper cercanos.

Las dos primeras terminan en el mismo selector de marcas que ya existía
(`DeTuCanasta`): la persona elige la marca de cada categoría y entra a la
lista con las unidades que cubren el mes. Se perdió comparar varias
localidades a la vez. La zona se cambia desde el encabezado.

**Dónde comprarla cerca usa el precio de la cadena.** SEPA da el precio de un
producto exacto por cadena para todo el país, no por sucursal. A cada sucursal
cercana se le asigna el precio de su cadena y `optimizar_compra` (el mismo de
Tu canasta) se queda con la más cercana de cada una. En la práctica elige
entre 1, 2 y 3 cadenas, y la pantalla lo dice. Las sucursales salen del índice
del mapa, que ya está en memoria, sin consultas a BigQuery.

`/canasta-personalizada` redirige a `/lista` con su zona. Una canasta guardada
en el navegador se ofrece para pasarla a la lista y después se borra. Los
endpoints de categorías de la API quedan hasta otro change.

## Promos como vidriera, avisos de oferta y el mes en Mis gastos

Openspec `promos-navegables-y-mes-en-gastos` (2026-11-23). La portada abría
con el mapa y miles de promos sueltas: se miraba una vez y no invitaba a
volver. Lo que la gente haga en Changuito (qué categorías recorre, qué
productos pide que le avisen) es lo que después diferencia a Changuito
Empresas, así que Promos pasó a ser algo que se recorre.

**La vidriera la arma la API.** `GET /promos/vidriera` devuelve las promos
fuertes, las filas por rubro y por cadena y las cadenas que casi no informan,
todo desde el índice del mapa en memoria. Armarla en el navegador obligaba a
bajar las 5.000 promos de `/promos/mapa`, unos 400 KB, para mostrar unas 40.
La respuesta de Palermo pesa 56 KB y tarda 30–100 ms en local. La de todo el
país tarda 0,34 s la primera vez y queda guardada por índice y por día.

**Qué es una promo fuerte** (constantes en `mapa_promos.py`):
- vigente y sin compra múltiple;
- con respaldo (`leyenda` o `mercado`, nunca `sin_verificar`);
- primero las que están en 2 o más sucursales cerca: una crema al 70% en un
  solo local no es la promo del día;
- un producto una sola vez y hasta 3 por cadena, para que Carrefour no ocupe
  toda la vidriera.

Las filas usan el orden de la página: en más sucursales primero, y el
descuento como desempate.

**La página de una categoría cuenta como la vidriera.** `/promos/:rubro` usa
`/promos/mapa` con `rubro`, `latitud` y `longitud`: un círculo de
`RADIO_CERCA_KM` y solo promos vigentes. Con un recuadro y sin sacar las
vencidas, en Palermo la fila decía "Limpieza · 185" y la página mostraba 203.

**El mapa, a pedido.** Se abre con `?mapa=1`, que el link conserva para
compartirlo. El componente se carga aparte (46 KB). Leaflet sigue en el
paquete principal porque lo usan el mapa de la zona y Mi compra: lo que se
ahorra la portada es montar el mapa y pedir las 5.000 promos.

**Avisos en el teléfono.** "Avisame cuando esté de oferta" guarda hasta 50
productos en localStorage, sin cuenta. Al volver a Promos, la vidriera los
busca con `/promos/productos`, la misma búsqueda del detalle, y muestra la
promo más barata de cada uno. No la filtra contra el precio más bajo de la
zona, como sí hace el detalle: quien pidió el aviso quiere saber que está en
promo. No hay notificaciones con la app cerrada, porque necesitan guardar
suscripciones en un servidor. El botón vive en un solo componente
(`BotonAvisame`), el lugar a instrumentar cuando se enciendan las señales
anónimas para Empresas.

**El mes en Mis gastos.** Junta los productos vinculados de los tickets del
mes, sin los gastos a mano, y los cotiza con `/mismo-producto/lista/donde-comprar`,
la misma cuenta de Mi compra:
- La opción de una sucursal da "la más barata".
- La de dos da "mezclando dos". Se muestra solo si son dos cadenas distintas,
  cubren los mismos productos y baja el total.

Se compara contra lo que figura en los tickets antes de descuentos, igual que
cada ticket, y con el mismo mínimo de productos reconocidos. Al servidor viaja
la lista de productos y cantidades, nunca los tickets.

## Señales anónimas para Changuito Empresas

Openspec `senales-anonimas` (2026-11-23). Lo que diferencia a Changuito
Empresas es lo que la gente hace en Changuito, no los datos de SEPA. Se mide
poco y a propósito: qué categoría de promos se abre, qué producto se pide (o se
quita) en un aviso de oferta, y qué categoría se busca. La API traduce la
búsqueda a la categoría del primer resultado y descarta el texto.

**Prendidas, con aviso, y anónimas de verdad.** Rodrigo eligió este modelo:
con un "Sí / No" casi nadie suma, y esconder el "no" o meterlo en condiciones
sería engañoso y contrario a la Ley 25.326, que pide un consentimiento expreso
y destacado. La salida honesta fue que los datos no sean personales:
- el identificador al azar cambia cada día, así que no se pueden unir los
  eventos de una persona de un día con los de otro;
- no se guarda la IP (solo vive en memoria para el tope), ni la ubicación
  exacta, ni el texto buscado;
- la zona es la elegida, a nivel de localidad.

La primera vez se muestra un aviso de una línea ("Entendido" / "Más info"), y
el menú Más tiene un interruptor que las apaga en un toque. El precio de no
tener perfil es contar personas por día y no por semana.

**Escribir no cuesta consultas.** Los eventos viajan en tandas con
`sendBeacon`. La API los junta en memoria y los sube cada 5 minutos, o al
llegar a 500, con un load job a `sepa_senales.eventos`, que está particionada
por día y expira a los 400 días. Se descartó `insert_rows_json`, que se cobra.
Si una instancia muere sin apagarse, se pierden a lo sumo esos minutos.

**Agregados con umbral.** `mart_senales_rubros`, `mart_senales_busquedas` y
`mart_senales_avisos` cuentan, por semana y provincia, personas por día. Un
grupo con menos de `umbral_personas_senales` (10) no aparece. Están
deshabilitados con `senales_activas: false` hasta encender, para no gastar una
consulta diaria sobre una tabla vacía.

**Apagado hasta el lanzamiento.** `SENALES_ACTIVAS=1` en el servicio prende
todo; sin la variable, la app no muestra nada y la API responde 503. Antes de
prenderla hay que revisar el texto y confirmar que los datos anónimos no
requieren registro ante la AAIP (ver DEPLOY.md). Las líneas de ticket quedan
afuera: son compras de una persona y van a necesitar un consentimiento
explícito cuando se prendan las fotos.

## Mis gastos para volver: el incentivo es la información

Openspec `mis-gastos-para-volver` (2026-11-24). El informe de paneles e
incentivos del 24-11 (Desktop/investigaciones) concluyó que pagar por ticket no
tiene sentido en la Argentina:
- Fetch paga unos 2,5 centavos de dólar por ticket y factura unos 12;
- los reintegros bancarios de $ 6.000 a $ 15.000 por semana aplastan cualquier
  cupón;
- un premio atado a marcas ensucia el dato que después se quiere vender.

Rodrigo coincidió: el incentivo de Mis gastos es devolver información útil
sobre la propia compra.

**Compra habitual.** Son los productos vinculados que aparecen en al menos dos
tickets de los últimos 90 días, hasta 30, con la cantidad típica (mediana). Con
menos de 3 productos así no se muestra nada. De ella salen dos cosas:
- "lo que comprás seguido está en promo cerca", con `/promos/productos`, la
  misma búsqueda que los avisos de oferta;
- "dónde te conviene la próxima compra", con `/mismo-producto/lista/donde-comprar`.

La regla de "mezclar dos" pasó a `utils/mezclarDos.ts` y la comparten el
resumen del mes y la próxima compra.

**Presupuesto, informe y racha.**
- **Presupuesto:** en el teléfono, con aviso desde el 80 % (`AVISO_PRESUPUESTO`).
- **Informe del mes para compartir:** sale del mismo resumen de la pantalla y no
  nombra súper ni sucursales.
- **Racha:** cuenta semanas seguidas con un gasto, terminando en la actual o en
  la anterior, para que no se corte todos los lunes.

**Aviso de la foto.** Ahora dice que la lee Google Gemini en servidores de
Estados Unidos, y el botón es "Acepto y saco la foto": es el consentimiento
expreso para la transferencia internacional (Ley 25.326, art. 12).

## Los mismos datos dan los mismos precios

Openspec `precios-por-cadena-deterministas` (2026-11-26/27). Al validar otro
change se reconstruyó `int_precio_producto_cadena` dos veces con el mismo crudo,
y 123 de las ~258 mil medianas por cadena cambiaron, hasta 22%. La mediana salía
de `APPROX_QUANTILES`, que no es determinista en los grupos grandes. El ruido
llegaba a Mismo producto (~118 productos con otra referencia o brecha), a Quién
gana (un Yogur pasó de la Cooperativa a Maxi) y a los cambios de precio. Además,
Mismo producto elegía la marca y el tamaño con empates sin desempate: ~150
productos cambiaban de nombre y ~10 de tamaño entre corridas.

**Mediana baja, no el promedio.** El precio de una cadena es ahora la mediana
exacta entre sus sucursales y, con cantidad par, el de abajo de los dos del medio
(macro `mediana_baja`). Lo mismo el tamaño. Medido sobre el 25-11, contra lo
publicado:

| | Precios que cambian | De 3% o más |
|---|---|---|
| Mediana baja | 98 de 258.562 (máx. 27,9%) | 13 |
| Promedio de los dos del medio | 5.223 | 1.490 |

En los grupos chicos el aproximado ya daba el de abajo, así que la mediana baja
solo corrige los 98 donde se equivocaba. El promedio habría cambiado 5.223
precios el día del deploy, y la historia y los cambios de precio los habrían
leído como cambios reales. Además publica siempre un precio que alguna sucursal
cobra y un tamaño que alguna declaró (nunca 750 g entre 500 y 1.000). El
promedio sigue en la referencia del mercado entre empresas (macro `mediana`),
que no se presenta como el precio de nadie.

**Desempates.** La marca termina en el orden alfabético y el tamaño en el menor.
Al verificar apareció un tercer caso: `textos_busqueda` (`STRING_AGG(DISTINCT
...)` sin `ORDER BY`) salía distinto en 124.606 de 225.409 filas. Hoy ningún
texto llega al corte de 1.500 caracteres, así que la búsqueda no cambiaba, pero
un producto largo habría perdido palabras distintas según la corrida. Ahora va
ordenado.

**Verificado.** En un dataset de prueba, dos construcciones seguidas de cada
modelo para el 25-11 dieron 0 filas de diferencia en los dos sentidos
(`EXCEPT DISTINCT` sobre la fila entera): 258.562 filas del intermedio y 225.409
del mart. Costo: los bytes leídos no cambian (dry run: 828.523.364 el
intermedio y 1.098.763.277 el mart, antes y después). Toda la verificación,
contando la medición y las reconstrucciones extra del arreglo de
`textos_busqueda`, facturó 6,66 GiB.

**Pendiente, mismo problema.** Quedaban `APPROX_QUANTILES` en
`mart_precios_cadena_categoria` (el precio por producto del pareo del índice de
inflación), `mart_gama_productos` (más un `NTILE` sin desempate: un producto en
el borde puede cambiar de gama), los marts por categoría y la calibración de
promos. Todos menos la calibración se arreglaron en
`gama-e-indice-deterministas` (ver "Los mismos datos dan la misma gama y el
mismo índice").

## Changuito para el usuario: una cifra, rubros y lo que gana quien carga tickets

Openspec `app-para-el-usuario` (2026-11-27). Changuito dejó de ser un proyecto de
datos y pasó a ser un emprendimiento: el objetivo es que la persona tenga un buen
recorrido y quiera cargar sus tickets. Un recorrido en producción, como usuario
nuevo y en el celular, encontró cinco totales distintos en Mi compra, una portada
que se contradecía (la compra salía más barata en Día y "Tu súper más barato
cerca" decía Market), la lista repetida debajo de cada búsqueda y un "Otras" del
50 % en la dona de Mis gastos.

**La siguiente opción, no la más cara.** La cifra de tu compra compara la cadena
más barata con todos los productos contra la segunda, no contra la última. Medir
contra la más cara inflaba el ahorro con cadenas que nadie elegiría. La regla
vive en `cifraDeLista` (`utils/listaEnZona.ts`) y la leen la portada, Mi compra y
Buscar. Con la nueva referencia muchas diferencias quedan debajo del 5 % y se
dicen como "casi lo mismo", con el umbral de siempre: es lo honesto. Para eso
`/api/mismo-producto/lista` suma el precio de cada producto en cada cadena
(sale del índice en memoria, sin consultas).

**Una sola cifra en la portada.** Salieron las tarjetas del líder, "Lo que más
subió" y el ahorro de la canasta básica. Quedan solo para una zona con una sola
cadena, donde dicen lo que cuesta no tener opciones. La portada dejó de pedir
`/inflacion/resumen` y `/quien-gana` en cada visita.

**El ejemplo se pide.** Como en Convi, la compra de ejemplo aparece al tocar "Ver
un ejemplo" y no se carga sola. Si se está viendo el ejemplo, el primer producto
propio lo reemplaza (antes se mezclaba con 12 productos que nadie eligió), con 6
segundos de "Deshacer".

**Más barato e Inflación quedan en Más, pero no pesan.** En el servidor casi no
gastan: Más barato sale del índice en memoria e Inflación hace consultas chicas,
guardadas 6 horas. Lo que sí pesaba era el celular: todo el sitio bajaba en un
archivo de 670 KB (198 KB comprimido). Con esas páginas y el mapa de Mi compra
(Leaflet) descargados recién al abrirlos, el archivo principal quedó en 493 KB
(145 KB comprimido). El escáner de códigos de barras y su lector para Safari
(zxing-wasm, 947 KB) se descargan solo al tocar "Escanear", y el `.wasm` se sirve
desde el propio sitio, no desde un CDN.

**Rubros desde la API.** La dona de Mis gastos agrupa por rubro (7 y "Otros") con
el mapa categoría → rubro que manda `/api/gastos/estado`, armado del índice en
memoria. La taxonomía sigue teniendo un solo dueño (`categorizar.py`). En el mes
de ejemplo de Palermo, "Otros" quedó en 7 %.

**Tu inflación, contra la góndola.** Se calcula en el teléfono con los productos
comprados los dos meses (mínimo 3), ponderada por lo gastado. Se compara con la
variación de góndola de las mismas categorías y no con el INDEC, que el sitio no
tiene. El mes en curso se pide sin parámetro: es el mismo pedido, y la misma
caché, que la página de Inflación.

**Sin sorteos ni pago por ticket.** Los bancos y los súper ya dan promos fuertes:
lo que gana quien carga tickets es software. La comparación de cada ticket con
la cadena más barata (con una sola cotización para todo el mes), su inflación,
los productos que compra seguido vigilados solos en sus avisos y Mi compra
armada con lo que compra. Las promos bancarias y "con qué tarjeta pagar" quedan
para otro change, cuando se defina la fuente.

## Promos bancarias: curadas a mano, con su fuente y en dos cifras

Openspec `promos-bancarias` (2026-11-27). El mayor ahorro en el súper son los
reintegros y descuentos de bancos y billeteras por día, y SEPA no los trae.
Convi, la competencia mejor hecha, ya los muestra y piensa cobrar el cruce con
tus tarjetas. Changuito los da gratis, como parte de lo que gana quien usa la
app.

**La fuente son las páginas de cada súper, no Convi.** El informe
(`Desktop/investigaciones/reports/Convi competidor de Changuito.md`) encontró
que Convi lee las mismas páginas, pero sus términos prohíben extraer sus datos.
Además no hace falta: la fuente original está a mano. MODO publica un feed
estructurado y sirve para controlar. Las páginas de Carrefour, Coto, Día y Jumbo
se arman con JavaScript: leídas sin navegador vienen vacías (comprobado el
27-11). Por eso la primera etapa es curada a mano, y los lectores automáticos
quedan para otro change, después de leer términos y robots.

**Un JSON en el repo, no BigQuery.** Son entre 100 y 200 promos. El archivo
(`api/datos/promos_bancarias.json`) se versiona con git, lo valida un test que
falla con una cadena mal escrita, una vigencia al revés o una revisión futura, y
la API lo lee una vez por instancia. Costo cero, sin cuota. Lo vencido deja de
servirse solo. Se guardan solo hechos, con palabras propias: nada de legales
copiados.

**Dos cifras, nunca una.** "Con qué pagar" muestra lo que se paga en caja y, aparte,
lo que te devuelven en 10 a 30 días. Sumarlas mentiría sobre lo que sale del
bolsillo ese día. El tope se aplica entero, porque no sabemos cuánto usaste, y se
aclara. Lo que depende de rubros o de un segmento no marcado queda "a confirmar",
sin monto. Debajo de la compra mínima se dice cuánto falta. El canal es sucursal,
porque los precios de la lista son de sucursal.

**Mis tarjetas, en el teléfono.** Los bancos y billeteras marcados filtran lo que
se ve y no viajan al servidor. El endpoint devuelve todas las promos vigentes,
sin la zona ni las tarjetas del usuario.

**Queda para después.** Los lectores automáticos, y "cuánto tope te queda": si
Mis gastos sabe con qué pagaste cada ticket, Changuito puede descontar el
reintegro ya usado, algo que Convi no puede hacer.

## Un cambio de dbt mergeado llega aunque no haya datos nuevos

OpenSpec `corrida-por-commit-aplicado` (2026-11-29).

La corrida programada se saltea si no hay fechas nuevas ni código de dbt sin
aplicar. Hasta ahora, "código sin aplicar" quería decir commits con fecha
posterior al último rebuild. Pero la fecha de un commit es cuándo se escribió,
no cuándo llegó a `main`. Pasó el 27-11:

| Hora (UTC) | Qué pasó |
|---|---|
| 12:29 | Se commitea `ef2d7a1` (precios por cadena deterministas) en una rama |
| 12:35 | Una corrida manual reconstruye los modelos, todavía con el código anterior |
| después | `ef2d7a1` llega a `main` por fast-forward |
| 20:14 | La corrida programada ve el commit como "anterior" al rebuild y saltea dbt |

El cambio entró igual al día siguiente, porque llegaron datos. Pero un cambio solo
de metodología, mergeado un día sin SEPA, no habría llegado nunca a los marts, y en
este proyecto lo habitual es commitear en una rama y mergear horas después.

**Qué cambió.** Después de cada `dbt run` exitoso, el pipeline guarda el SHA que
aplicó en la etiqueta `commit_aplicado` del dataset `dbt_precios`. La corrida
programada compara con `git diff` el código de dbt de `main` contra ese commit.

- **Por qué una etiqueta del dataset.** Leerla y escribirla es metadata y no gasta
  cuota. Una etiqueta en una tabla la borra el `CREATE OR REPLACE` de dbt. La API de
  GitHub depende de la red y de un token, y el dato quedaría lejos del warehouse que
  describe.
- **Por qué comparar contenido y no historia.** Un revert al código aplicado no
  dispara una corrida de más. Una corrida manual lanzada desde otra rama tampoco
  confunde: si `main` difiere de lo que esa rama aplicó, la programada corre.
- **Ante la duda, corre.** Si no hay registro, o el commit registrado ya no está en la
  historia, la corrida corre: un "saltear" falso pierde un cambio, un "correr" falso
  solo gasta cuota.
- **El registro va antes de `dbt test`.** Si un test falla, el código igual quedó
  aplicado, y volver a correr no lo arregla y gasta ~12 GiB. La falla de tests ya
  avisa por mail.

Verificado contra el repo real: con `384f539` (el código que aplicó la corrida de
las 12:35) como commit registrado, detecta el cambio de `ef2d7a1`; con `403ec6b`
(la corrida del 28-11), no hay nada que aplicar.

## Diseño v2: fotos de producto, la cifra con tu tarjeta y Mis gastos por lo que ahorraste

Openspec `diseno-v2` (2026-11-29), a partir de las maquetas `docs/maquetas/diseno-v2.html`.

**Las fotos pasan por la API.** Las da Open Food Facts, una base abierta
(licencia CC BY-SA). El 27-11 tenía foto para 22 de 30 básicos, de unos 7 KB.
`/api/fotos/{codigo}` la pide una sola vez por producto e instancia, guarda
también el "no tiene", limita los pedidos simultáneos y responde con caché de
una semana. Que el celular le pidiera directo a Open Food Facts le diría a un
tercero qué productos mira cada persona. En el recorrido del 29-11, de 30
fotos cargaron 17, no existían 7 y 6 tardaron más de 5 segundos en Open Food
Facts: esas muestran el ícono y se vuelven a pedir la próxima vez. El archivo
principal subió de 505 a 515 KB (de 148 a 151 KB comprimido).

**La cifra de Mi compra incluye tu tarjeta.** Un domingo con la Cuenta Digital
(10 % en caja en Carrefour), Market queda en $ 51.419 y le gana a Día
($ 54.984 sin promo bancaria). Las dos opciones se ven lado a lado. Para
ordenar se usa el costo final (lo que pagás en caja menos lo que te devuelven),
pero en pantalla el reintegro sigue aparte. Sin tarjetas marcadas no se aplica
ninguna promo: la cifra queda como antes. La regla vive en
`utils/promosBancarias.ts` y la leen la portada y Mi compra.

**El ahorro del banco queda congelado en cada gasto.** Al cargar un gasto se
puede decir con qué se pagó. Si ese día había promo de esa entidad en esa
cadena, se guarda el ahorro con el gasto. Las promos cambian cada mes, y un
gasto viejo no tiene que recalcularse con las nuevas. El ahorro es el % sobre
el total anotado: con un descuento en caja, el total del ticket puede ser el ya
descontado y el ahorro real es algo mayor, pero se prefiere quedarse corto
antes que exagerar.

**Más barato como vidriera.** Una tarjeta por categoría, con la foto del
producto que venden más empresas (`/api/mismo-producto/ejemplos-por-categoria`,
del índice en memoria) y la cadena que gana con su color, filtradas por rubro.
La portada y Mi compra comparten la cotización de la lista: un solo pedido.

## Las fotos salen de los catálogos de los súper

Openspec `fotos-de-los-supers` (2026-11-29). Open Food Facts tenía foto para 26
de los 70 ejemplos de Más barato y 14 de los 40 básicos, con fotos sacadas por
usuarios y a veces más de 5 segundos de espera. Los catálogos públicos de
Carrefour, Jumbo, Vea y Día (VTEX, búsqueda por EAN sin clave) tenían 69, 65, 65
y 47 de 70; Carrefour, 39 de 40 básicos. Por eso los súper van primero y Open
Food Facts queda como último recurso.

Se baja la miniatura de 160 px (unos 7 KB contra 368 KB del original), solo de
hosts de VTEX y solo si el EAN del catálogo es el pedido. Los códigos de 13
dígitos que empiezan con 2 son internos de cada cadena (lo que se pesa): no se
buscan, el mismo número puede ser otro producto. Una fuente que no responde, o
que devuelve algo que no es JSON (una página de bloqueo), no cuenta como "no
tiene": si ninguna dio foto, no se guarda nada y se reintenta.

Las fotos de catálogo no tienen licencia abierta: se usan en miniatura, solo
para reconocer el producto y con la fuente nombrada. Si una cadena lo pide, se
saca de `CATALOGOS` en `api/fotos.py`.

## Arreglos del consejo: sin zona no hay cadena ganadora

Openspec `arreglos-del-consejo` (2026-12-01), a partir del consejo del 29-11
(`docs/consejo-de-negocio/`). Todo sin costo.

**Sin zona, la app pregunta dónde comprás.** La cifra de la compra sin zona
nombraba la cadena más barata del país, que suele ser Maxi: un súper que la
mayoría no tiene cerca. No se saca a Maxi del ranking (el 20-10 se decidió que
compita igual); el problema es que sin zona cualquier cadena puede no estar
cerca. La portada y Mi compra piden la zona, y los totales del país quedan
plegados. La vidriera sin zona deja afuera "No alimentario" y "Otros" y pone
primero las promos con tamaño en el nombre: SEPA corta descripciones
("LECHE CHOCO").

**El botón central dice "Anotar" mientras no se lean fotos.** Mostraba una
cámara que abría un monto a mano.

**Las promos de tu lista se piden por POST.** En la URL, los productos y la zona
quedaban en los registros de Cloud Run junto con la IP. El GET sigue un tiempo
para versiones abiertas de la app.

**Modelo de Gemini fijo: `gemini-3.5-flash-lite`** (`api/modelos.py`). El alias
`-latest` puede cambiar solo de modelo y de precio. El 01-12 la clave listaba
Flash-Lite 2.5, 3.1 y 3.5 estables; se fijó el más nuevo.

**Copia del ZIP de SEPA de cada día** en la PC de ingesta
(`orquestacion/RESPALDO_SEPA.md`). El ZIP pesa unos 305 MB: se guardan 60 días
(~19 GB) y no se copia con menos de 10 GB libres.

## Tu compra al carrito del súper

**"¿Hiciste la compra?" (`confirmar-compra-online`, 03-12).** Al llevar la compra
al súper, el teléfono la recuerda (productos, cantidades, precio SEPA de esa
cadena y total estimado) y, al volver a Mi compra o a Mis gastos, pregunta si se
hizo. Con "Sí" queda un gasto con origen "online" y sus productos vinculados por
código: cuenta como un ticket leído para lo que más compraste, la compra
habitual y la comparación, y dice "Compra online". No se consulta al súper si se
compró: el carrito pasa a ser de la persona y sería mirar su compra sin
preguntar. Vence a los 3 días y una nueva reemplaza a la anterior; todo queda en
el teléfono.


**ChangoMás, Comodín y Toledo (`carrito-changomas-comodin-toledo`, 03-12).** Son
VTEX como Carrefour: el carrito armado en la API se abre en el checkout con las
cantidades exactas (en la portada no lo toman). Alguno de los cinco súper está en
434 de 555 zonas (78 %). Probado y descartado: Mariano Max (su sitio no expone el
catálogo), Maxi Carrefour (no tiene tienda propia: carrefour.com.ar vende a
precio de Carrefour) y Diarco (no informa a SEPA).

**Solo Carrefour y Día (`carrito-solo-carrefour-y-dia`, 03-12).** Mostrar súper
donde la función no anda queda desprolijo, y en Jumbo, Disco, Vea y Coto quedaba
producto por producto, que es más trabajo que armar el carrito uno mismo. Carrefour
y Día son las cadenas con más locales y, con nuestros datos, alguna está en 412 de
555 zonas (74 %) y en las 52 de CABA. Si la cifra es de otro súper, se ofrece el
más barato de los dos con su total. En Día, el link de carrito llevaba a la página
de pago, que muestra "sesión expirada" y pide iniciar sesión; ahora el carrito se
arma en la API, como en Carrefour, y se abre en la portada (`/?orderFormId=..`),
cargado y sin cartel. Se descartó una cuenta compartida de Changuito en cada súper
(datos y tarjetas de terceros en una cuenta, términos de los súper, bloqueo).


Openspec `carrito-del-super` (2026-12-01). Changuito deja la compra armada en el
sitio del súper; la compra y el pago siguen siendo del súper. Medido el 01-12
con un navegador sin sesión:

| Súper | Cómo | Resultado |
|---|---|---|
| Día | Su link de carrito (`/checkout/cart/add?sku=..&qty=..&seller=..&sc=1`) | Carga todo con las cantidades exactas |
| Carrefour (Hiper, Market, Express) | La API arma un carrito anónimo con la API pública de checkout de VTEX (`orderForm`) y devuelve `/checkout/?orderFormId=..` | Abre con las cantidades exactas |
| Jumbo, Disco, Vea | Un link de búsqueda por código de barras por producto | Su link de carrito vuelve a la portada vacío; el carrito armado en la API (con `sc=32`) no lo abre su checkout |
| Coto | Un link de búsqueda por código de barras por producto | No hay link de carrito; "Agregar" pide sesión |

**Por qué Carrefour no usa su link.** Con cantidades distintas las mezcla
(ordena las cantidades de menor a mayor y las asigna a los códigos ordenados como
texto): pedir arroz 3, yerba 1 y aceite 2 dejaba arroz 1, yerba 2 y aceite 3. Un
carrito distinto del de Changuito se lee como un error de Changuito. El carrito
armado en la API no usa ninguna cuenta. Si el checkout falla, se cae al link de a
1 y se dice qué cantidades poner.

**Jumbo, Disco, Vea y Coto, producto por producto.** Hacerlo "por dentro" pediría
entrar a la cuenta de la persona: no corresponde. Las cantidades las pone ella, y
los tildes quedan en el teléfono por cadena y lista.

El código interno de cada producto sale del catálogo del súper con la misma
consulta que las fotos (`fotos.item_en_catalogo`), con caché por producto. La
lista va por POST y no se guarda.

## SEPA mayoristas

Openspec `sumar-mayoristas` (2026-11-26). SEPA publica aparte el dataset de
mayoristas (`precios-claros-sepa-mayoristas`, mismo portal y mismo formato de
ZIP). Entra con el mismo detalle que los minoristas: producto, sucursal, día,
precio y promos. Agregar por cadena perdía la sucursal y la promo, que necesitan
el mapa, el perfil Comercio y Changuito Empresas.

**Qué entró** (semana del 20 al 26-11, siempre los mismos):

| Mayorista | Sucursales | Productos por día |
|---|---|---|
| Makro | 24 | ~11.000 |
| Maxiconsumo | 38 | ~6.500 |
| Yaguar | 19 | ~1.400 |
| Basualdo | 4 (precios de 1) | ~5.200 |
| Nini | 2 | ~16.800 |
| La Agrícola Regional | 4 | ~2.650 |

Son 91 sucursales y ~390 mil filas por día, 1/37 del minorista. Vital y Diarco
no informan a SEPA en ningún dataset. Maxi sigue en minoristas: SEPA declara sus
sucursales como hiper o súper y no tiene compra mínima.

**Unidades.** SEPA trae, por producto y sucursal:
- el precio del bulto;
- las unidades por bulto;
- el precio por unidad comprando el bulto.

Cada uno viene con y sin IVA. Precio del bulto = unidad × unidades en todas las
filas menos 21 de Nini. El precio de lista de un mayorista es el precio por
unidad comprando el bulto, con IVA, que es lo comparable con el precio de lista
del súper. El precio del bulto, las unidades y los precios sin IVA quedan en el
crudo.

No trae gramos ni cc. El crudo lo carga como "1 UNI", que es el caso en que
`stg_productos` ya lee el tamaño de la descripción (la regla de Carrefour).

**Dónde vive.**
- Crudo hermano `sepa.productos_mayoristas`, con las mismas columnas que
  `sepa.productos` más las del bulto. Misma partición, 3 días de retención y
  clustering por comercio, producto y sucursal.
- Tabla aparte porque cada fuente reemplaza su día con `WRITE_TRUNCATE`: con una
  sola tabla, una carga pisaría a la otra.
- Sucursales y comercio van a las tablas de siempre, en una sola carga con los
  dos datasets: dos cargas por día pisarían la foto anterior de la detección de
  cambios.
- Se descartó guardar solo los cambios de precio, aunque cambia el 6,8% de las
  filas por día: leer un día obligaría a reconstruirlo, y nadie necesita la
  historia por sucursal. También se descartó guardar meses de detalle: 90 días
  son 5,2 GiB y se pasa de los 10 GiB gratis.

**Mayorista como formato.** `formato = 'mayorista'`, como la farmacia: lo marca
el seed o el tipo de sucursal "mayorista", que ninguna de las ~2.900 sucursales
minoristas declara.

Muestran a los mayoristas aparte, con "comprando el bulto de N":
- el detalle de un producto;
- Tu lista;
- las zonas ("mayoristas cerca");
- las promos y el mapa.

Quedan afuera de:
- la más barata y la brecha;
- Más barato, Tu canasta y la gama;
- el índice de inflación;
- los titulares de la portada.

`compite_en_rubro` se corrigió para eso: dejaba competir en Higiene y Bebés a
cualquier formato que no fuera súper. Un interruptor de dbt
(`mayoristas_activos`) deja la ingesta cargando y el sitio igual hasta
encenderlo.

**Coordenadas.** Makro publica sus 24 sucursales sin longitud. Su ubicación sale
una vez de OpenStreetMap: el local de Makro de cada localidad, a menos de
0,006° de la latitud que sí publica SEPA, revisado a mano. Queda en
`seeds/coordenadas_sucursales.csv` y se usa solo cuando SEPA no trae las dos
coordenadas.

**Calidad.** Basualdo publica precios de una sola sucursal y ~15% de los que
coinciden con productos de súper son absurdos ($ 6 en productos de miles). Quedan
como no creíbles contra la referencia de los súper y no se muestran.

**Lo que dicen los números** (25-11, mismo código de barras):
- Contra la mediana de los súper, comprando el bulto: Nini −25%, Yaguar −22%,
  Maxiconsumo −15% y Makro −8%.
- Contra el súper más barato del producto, solo Nini y Basualdo salen más
  baratos. Makro sale 9% más caro y Maxiconsumo 4%.
- La Agrícola Regional cobra 13% menos en su mayorista que en su súper.

**Costo.**
- **Antes:** 7,18 GiB de almacenamiento (10 gratis) y unos 13 GiB de consultas
  por día (noviembre al 26: 322 GiB de 1024).
- **Después, medido antes del deploy:**
  - crudo mayorista con 3 días: 155 MiB;
  - la ingesta no usa cuota (*load jobs* y lista de particiones);
  - en dbt, el crudo mayorista suma unos 52 MiB leídos por día en
    `stg_productos`, y los marts leen lo mismo que antes.
- **Pendiente:** medir una semana con el interruptor prendido.
- La validación de dbt costó ~17 GiB de un día: los modelos incrementales
  informan "0 processed" pero leen el crudo de un día cada vez.

**Hallazgo aparte.** `int_precio_producto_cadena` usaba `APPROX_QUANTILES`: con
los mismos datos, 123 medianas por cadena cambiaron entre dos corridas, hasta
22%. Lo arregló `precios-por-cadena-deterministas` (mediana baja exacta y
desempates en Mismo producto), ya en `main`. El bulto de los mayoristas usa la
misma mediana.

**Actualización con `main` (01-12).** Al traer los 18 commits nuevos:
- la copia diaria del ZIP de SEPA se guarda por dataset
  (`mayorista_AAAA-MM-DD.zip`); con un solo nombre, mayoristas pisaba la copia
  minorista del día;
- "En mayoristas cerca" de Tu lista sale del desplegable de todas las cadenas,
  donde lo había dejado el diseño v2;
- el detalle muestra el último cambio de precio de cada mayorista, con la misma
  regla que los súper (`mart_cambio_precio` no alimenta la portada);
- un ticket de un mayorista busca sus candidatos en los precios de ese
  mayorista.

**Puesta en marcha (03-12).** Desplegado en la revisión 00061 y con el
interruptor prendido (PR #4). Las primeras corridas con datos reales destaparon
cosas que la validación no vio (PRs #5 a #7):
- un unit test viejo no tenía la fuente de mayoristas: los unit tests de dbt hay
  que correrlos con el interruptor en el estado de prod;
- la carga `--solo-mayoristas` no sumaba comercio ni sucursales: ahora las suma
  sin volver a guardar la foto anterior;
- dos tests de datos no contemplaban mayoristas (el formato y el rango de
  precios de Mismo producto, que sale solo de los súper), y el de categorías
  contaba como atraso los ~12 mil productos que solo venden mayoristas, que por
  diseño no se categorizan.
Verificado ese día: 91 sucursales mayoristas en el mapa, todas con coordenadas;
13.837 productos con precio de mayorista en Mismo producto, ninguno marcado
como el más barato; Quién gana y el índice sin mayoristas (23 cadenas, igual que
el día anterior). El change se archivó el 03-12 con las tareas 8.1 y 8.2
abiertas: falta medir el costo de una semana con el interruptor prendido
(desde el 04-12) y completar acá el costo después.

## Monarca: precios de una tienda online

Openspec `sumar-monarca` (2026-12-04). Supermercados Monarca (Tandil, 4
sucursales) no informa a SEPA en ningún dataset, y es donde compran los primeros
usuarios de prueba. Su tienda online usa una API JSON pública
(`web.monarcadigital.com.ar/api/products/search`): 7.565 productos, 7.022 con
EAN de fabricante (93%), un solo precio para todas las sucursales y las promos
vigentes con su tipo, vigencia y precio por unidad.

**Qué se lee y qué no.** Solo la API que usa la misma tienda, nunca HTML. Una
página cada 2 segundos, con un User-Agent genérico. Quedan afuera los productos
sin EAN de fabricante (los que empiezan con 0 o 2, o no tienen 8 ni 13 dígitos):
sin código no hay con qué compararlos.

**Conversión.**
- La presentación (`500 grs`, `1,5 lts`) se pasa a GR, KG, ML o LT. Lo que no se
  reconoce queda como `1 UNI`, y `stg_productos` lee el tamaño de la descripción,
  como con Carrefour y los mayoristas. Con el catálogo del 04-12 se reconoce el
  83%.
- Promo: se toma `unitPrice`, que ya es el precio por unidad cumpliendo la
  condición (en un 3x2, $1.932,67 sobre $2.899). La excepción es `PXQ`, donde
  `unitPrice` es el precio de lista y el de promo es `totalPrice`. Solo las
  vigentes en hora argentina, máximo 2, y se descartan las que no bajan el
  precio. 690 productos con promo el 04-12.
- Cada producto se replica en las 4 sucursales del seed: 28.104 filas por día,
  menos de 5 MiB. La primera carga (04-12, partición del 03-12) dejó 7.026
  productos en cada sucursal; las promos de una muestra coinciden con la web.

**Validación antes de cargar.** Si faltan campos obligatorios, si lo bajado no
coincide con `totalElements` o si quedan menos del 80% de los productos con EAN
de la última descarga buena, no se carga nada y el día anterior sigue en el
crudo. A los 3 días sin descarga buena, Monarca sale sola de los marts.

**Dónde vive.**
- Crudo hermano `sepa.productos_tiendas_online`, con las 13 columnas de
  `sepa.productos` más `cadena_online` y `descargado_en`. Uno solo para todas las
  tiendas online: la próxima es filas nuevas, no una tabla nueva.
- Las sucursales y el comercio van en seeds (`sucursales_tiendas_online.csv`,
  `comercio_tiendas_online.csv`), no en `sepa.sucursales`: escribirlos ahí
  mezclaría la foto anterior de SEPA y la detección de cambios vería altas y
  bajas falsas. Por lo mismo, `stg_comercio_anterior` también suma el seed.
- `id_comercio` 9001. Los ids desde 9000 quedan reservados: la carga de SEPA
  falla si alguna vez publica uno.
- Coordenadas de OpenStreetMap, revisadas a mano.

**A qué fecha va.** A la fecha más nueva de `sepa.productos`, no a la del reloj:
los marts toman el último día de SEPA, y Monarca en otra fecha quedaría afuera.
Se descartó cargar con la fecha del reloj y arrastrar el último precio en dbt:
era una regla nueva para una sola fuente.

**Cuándo se baja** (cambiado el 13-12, openspec `monarca-en-tandil`). Una vez
por día aunque SEPA no publique, y siempre a la fecha más nueva de SEPA (los
marts toman ese día). Antes solo se bajaba cuando entraba SEPA, y el 09 y el
11-12 quedó sin actualizar. Una huella de precios y promos evita cargar y
correr dbt si nada cambió en esa fecha. Con 2 días seguidos sin descarga buena
aparece una ventana de aviso en Windows (`msg.exe`: la tarea corre como S4U y
una notificación de Windows no se vería). El estado vive en
`orquestacion/estado/tiendas_online.json`. Una falla de Monarca se anota y no
corta SEPA, ni al revés. El 13-12 la corrida completa (con SEPA nuevo) costó 13,5 GiB: 10,75 de `dbt run`
y 2,74 de `dbt test` (metadata de jobs por `dbt_invocation_id`). La de un día
sin SEPA, con solo Monarca, todavía no se midió. Si SEPA se atrasa 3 días o más, el crudo ya venció y no
hay fecha donde cargar.

**Estado el 13-12.** `/api/cadenas/origen` en producción responde
`{"tienda_online":[]}` (interruptor apagado). El test
`sin_tiendas_online_con_el_interruptor_apagado` pasó en la corrida 49113356303,
pero esa corrida, como las otras que corrieron dbt desde el 08-12, terminó en
rojo en `dbt test` por `sucursales_mayoristas_con_coordenadas`: el comercio 65,
sucursal 412 (Av. San Martín 2824, Caseros) no tiene coordenadas. Del log de las
anteriores no se leyó qué test falló.

**Interruptor.** `tiendas_online_activas` (dbt) une el crudo y los seeds solo
encendido. Apagado, un test verifica que no entra ninguna fila de tiendas
online. Volver atrás es apagarlo: en la corrida siguiente los marts son solo
SEPA.

**La app lo dice.** Junto a cada precio de Monarca: "precio de su tienda
online". El precio online puede no ser el de góndola, y una promo online puede
no valer en el local. La lista de esas cadenas sale de la columna `origen` del
seed, no del nombre. La API la expone en un endpoint propio
(`/api/cadenas/origen`) en vez de sumar `origen` a cada respuesta, como decía el
diseño: es una lista de una o dos cadenas, el frontend la pide una vez, y no
cambia el formato de cinco endpoints.

**Carrito.** Fuera. El carrito de invitado de Monarca vive solo en el
localStorage de su sitio y no hay un link que lo precargue. El de cuenta
necesita la sesión de cada persona. Haría falta que Monarca ofrezca un link de
carrito.

**Costo.** ~28 mil filas por día en el crudo, que se carga con un load job (sin
cuota). Las consultas de dbt suben en proporción, ~0,2% más filas que SEPA. Se
mide con `JOBS_BY_PROJECT` el día antes y la semana después de encender el
interruptor; queda por anotar acá.

**Cómo se validó (04-12).** En datasets aparte (`dbt_prueba_monarca` y
`dbt_prueba_monarca_off`, copias de producción, que no cuestan cuota, y que se
borran solos a los 2 días):
- Apagado: el SQL compilado es idéntico al de `main`, salvo la columna nueva
  `origen` en `stg_comercio` y en `mart_mapa_sucursales`. Ningún mart cambia de
  filas.
- Encendido: `stg_productos` del 03-12 suma exactamente las 28.104 filas de
  Monarca. Monarca aparece en Tandil con sus 4 sucursales, y en Mismo producto
  con 6.092 productos (los otros ~900 solo los vende Monarca). La leche
  7793704000911 da $2.699, el precio de su tienda.
- Inflación: el factor del índice de las otras cadenas cambia en promedio
  0,05% con Monarca, lo mismo que cambia entre dos corridas sin Monarca (ver
  abajo). Monarca no aporta al índice: no tiene día anterior.
- Costó 12 GiB, más de lo estimado (5 a 6): las consultas de metadatos al
  compilar y una segunda corrida de control para separar el ruido.

**Ruido que apareció de paso.** `mart_gama_productos` calcula la mediana de cada
producto con `APPROX_QUANTILES` y corta los tercios con `NTILE` sin desempate.
Dos corridas con los mismos datos dan resultados distintos: unos 2.900 de 89 mil
productos cambian de gama, el nivel de la gama económica de una cadena y
categoría se mueve 2,6% en promedio (64% en el peor caso, en categorías por
unidad como Perfumería) y el factor del índice hasta 0,6%. No lo trajo Monarca;
queda para arreglar aparte, como se hizo con `precios-deterministas`. Se
arregló en `gama-e-indice-deterministas` (siguiente entrada).

## Los mismos datos dan la misma gama y el mismo índice

Openspec `gama-e-indice-deterministas` (2026-12-04/05). Sigue el camino de
`precios-por-cadena-deterministas` en los cuatro modelos que quedaban:
`mart_gama_productos`, `mart_precios_cadena_categoria` (nivel e índice) y los
dos marts de zona (`mart_precio_categoria_localidad` y `_sucursal`).

**Qué cambió.**
- Las medianas (precio y precio por unidad de la gama, nivel, precio del
  producto en el pareo del índice, zona) pasan a `mediana_baja`, la misma macro
  del change anterior.
- El recorte p10-p90 pasa a una macro nueva, `percentil_bajo(columna, k)`: la
  posición ⌈k·n/100⌉, en enteros. Se eligió midiendo qué devuelve el aproximado
  en arreglos de 1 a 41 valores (consulta sin tablas, 0 bytes): coincide en p10,
  p50 y p90 en los 41 tamaños. Con k = 50 es la misma posición que
  `mediana_baja`. La interpolación (`PERCENTILE_CONT`) no coincide en p90 y
  habría movido el recorte de todas las categorías.
- El `NTILE(3)` de la gama desempata por `id_producto`: entre dos productos al
  mismo precio no hay uno más económico, pero cada corrida elige el mismo.
- La media geométrica del factor suma en `BIGNUMERIC`. Sumar `FLOAT64` en
  paralelo puede cambiar el último bit según el orden; no explicaba el 0,6%, pero
  hacía fallar la comparación fila por fila.

**Verificado (05-12).** En un dataset de prueba con copias del crudo del 01 al
03-12, dos corridas seguidas de los cuatro modelos dieron 0 filas de diferencia
en los dos sentidos (`EXCEPT DISTINCT` sobre la fila entera): 84.353 filas de
gama, 3.206 de nivel, 78.560 de localidad y 500.321 de sucursal.

**Lo que se mueve el día del deploy.** Contra los marts publicados el 04-12 con
el aproximado sobre el mismo crudo:

| | Cambia | Detalle |
|---|---|---|
| Gama de un producto | 388 de 84.353 | Dos corridas con el aproximado diferían en ~2.900 |
| Precio por unidad de la gama | 1.767 | |
| Nivel por cadena y categoría | 516 de 2.840 | 0,66% en promedio; 9 filas aparecen o desaparecen |
| Factor del índice | 84 de 1.635 | Máximo 0,9% |
| Mediana por localidad | 10.541 de 78.752 | 5.465 más de 1%, 1.454 más de 5%; 370 filas aparecen o desaparecen |

Es menos de lo que ya cambiaba entre dos corridas iguales. Las 370 filas de
localidad y las 9 de nivel que aparecen o desaparecen son grupos en el límite de
10 muestras, que el recorte exacto deja de un lado o del otro.

**Los extremos son códigos con datos mezclados.** Los saltos grandes no son
errores del cálculo nuevo: son productos donde el aproximado elegía al azar entre
dos grupos de precios. Por ejemplo:
- 0010900419239 (Bazar): el precio mediano es $8.239 en los dos. El precio por
  unidad pasa de 307 a 7.400 porque unas sucursales lo declaran por ~27 unidades
  y otras por 1.
- 2800000181178 (Legumbres, 500 g): pasa de $1.199 a $2.999. Los códigos que
  empiezan con 2 son internos de cada súper, así que pueden ser productos
  distintos con el mismo código.

En el nivel pasa lo mismo en categorías por unidad y heterogéneas: Coto Textil
pasa de $3.236 a $9.081 y Coto Perfumería de $805 a $392. Ahora el valor es
estable. Que esos códigos mezclados entren a la gama es un problema aparte, que
queda anotado y sin arreglar acá.

**Costo.** Los bytes leídos no cambian (dry run antes y después: 4,57 GiB por
corrida de los cuatro modelos). La verificación facturó 8,54 GiB el 05-12: las
dos corridas, las comparaciones y la revisión de los extremos.

**No cambia.** `mart_promos_calibracion` sigue con `APPROX_QUANTILES`: no
depende de la gama y quedó fuera de este change. El histórico guarda solo el
factor de cada fecha, así que las fechas ya guardadas no se recalculan.

## Mis gastos compartido: cuenta, hogar y saldo

Openspec `gastos-compartidos` (2026-12-04/05). Una pareja que llevaba los gastos
en un Excel puede compartir Mis gastos entre dos teléfonos: quién pagó, el
reparto, el saldo con "Saldamos" y los gastos que no son del súper (alquiler,
servicios, salidas). Sin cuenta, Mis gastos sigue igual: solo en el teléfono.

**Cuenta y no el hogar cifrado.** La primera versión del diseño no tenía
cuentas: un link con la clave en el fragmento (`#`) y los gastos cifrados en el
teléfono, así el servidor no podía leerlos. Rodrigo lo cambió el 04-12, al
decidir que Changuito va a ser una app descargable y que la cuenta es la base de
Changuito Empresas. Con el hogar cifrado no se podía:
- recuperar los gastos si se pierde el teléfono (perder el link es perderlo todo);
- sacar a un miembro sin rotar la clave y volver a cifrar todo;
- sumar, con permiso, los gastos a los estudios agregados.

El precio es la promesa de privacidad: ya no es "ni nosotros los leemos" sino
"solo los ven los miembros del hogar, a través de la API". Por eso el registro de
la base ante la AAIP es requisito para abrirlo a todos.

**Firebase Authentication con Google, y Apple listo.** Es gratis para esos dos
proveedores, vive en el mismo proyecto de Google Cloud y sirve en la web y
después en Capacitor con el plugin nativo. Se descartaron Google Identity
Services y Apple por separado (dos integraciones y el token lo armaríamos
nosotros) y Auth0 o Clerk (sacan los datos de Google Cloud). No hay mail con
contraseña ni teléfono: los SMS cuestan. El botón de Apple está hecho y
escondido hasta pagar Apple Developer (USD 99 por año), que se paga recién al
publicar.

La API verifica el token con `google-auth`, que ya estaba instalada por
BigQuery; no hizo falta `firebase-admin`. El usuario de Firebase se borra con la
REST de Identity Toolkit, por el mismo motivo.

**Siempre con ventana emergente.** La redirección necesita el almacenamiento de
terceros de `firebaseapp.com`, que Safari y Chrome bloquean cuando el sitio está
en otro dominio: en el iPhone no terminaba de entrar. Si un navegador dentro de
otra app bloquea la ventana, Changuito pide abrirlo en Safari o Chrome.

**Firestore, y el navegador nunca le habla.** `(default)` nativo en
`us-central1`, con reglas que niegan todo. Todo pasa por la API, que valida la
membresía, los datos y los topes en un solo lugar. Se descartaron Cloud Storage
(pocas escrituras gratis, y dos teléfonos que escriben a la vez se pisan) y
BigQuery (prohibido para lo que depende del visitante). El cliente de Firestore
suma 4,7 MiB a la API y no se importa con las cuentas apagadas.

**Sin TTL: la API purga.** La primera idea era que la política TTL de Firestore
borrara lápidas e invitaciones viejas. Los borrados por TTL no entran en la capa
gratis (USD 0,01 cada 100.000). Es poco, pero rompe el costo cero, así que los
borra la API: la limpieza diaria se lleva las invitaciones vencidas, y la
primera subida del día de cada espacio borra sus lápidas vencidas (90 días),
en tandas de 100.

**Topes, en un solo diccionario (`TOPES` en `api/cuenta.py`).** 8 miembros;
3.000 gastos por espacio y 16 KB por gasto; 50 por tanda; 10 invitaciones por
cuenta por día; 600 pedidos por cuenta por hora; y 40.000 lecturas y 15.000
escrituras por día para todo el servicio, contadas en `uso/{fecha}` con la fecha
del Pacífico, que es cuando se reinicia la capa gratis (50.000 lecturas y 20.000
escrituras). El tope frena antes de pagar.

**Modo prueba.** `CUENTAS_ACTIVAS=prueba` deja entrar solo a los uids de
`CUENTAS_UIDS_PERMITIDOS`, y con la lista vacía no entra nadie: un olvido no la
abre a todos. La app ofrece la cuenta solo en el teléfono que abrió un link con
`#probar-cuentas`, para que los demás no vean botones que después los
rechazarían. `CUENTAS_ACTIVAS=1` la abre a todos.

**Probado (05-12).** En producción, con dos cuentas de Google en dos teléfonos:
crear el hogar, sumarse, cargar en uno y verlo en el otro, quién pagó y el
reparto, "Saldamos" y cargar sin conexión. Todo anduvo. Salieron dos arreglos
en el camino: la casilla de los estudios no avisaba que se había guardado (se
tocó 7 veces; ahora dice "✓ Activado el …") y un teléfono con el sitio abierto
desde antes de un deploy pedía archivos viejos (ahora recarga una vez).

**Medido (05-12, día de prueba hasta las 13:48).** El contador de la API:
138 lecturas y 53 escrituras. El monitoreo de Firestore: 169 y 63, que incluyen
las consultas de verificación hechas a mano. Es el 0,3% de la capa gratis, en un
día de prueba intensa. El costo lo manda tener la pantalla abierta: la app
sincroniza una vez por minuto mientras está visible, unas 2 lecturas, o sea
~120 lecturas por hora de pantalla abierta. Con el tope de 40.000 lecturas
alcanza para unas 330 horas de pantalla abierta por día entre todos. Un hogar
que la abre unos minutos por día queda muy por debajo. Si se acerca, se baja
la frecuencia o se sincroniza solo al volver a la app, antes que pagar.

**Reglas de las tiendas.** Las leyó un agente desde la página de Apple, que se
cortó, así que hay que confirmarlas antes de publicar:
- no se puede exigir cuenta para lo que no depende de una (5.1.1(v)): buscar
  precios, promos y la lista siguen sin cuenta;
- si se ofrece crear cuenta, hay que poder borrarla desde la app (5.1.1(v)):
  está hecho, con borrado real por tandas;
- si se usa Google, hay que ofrecer una alternativa equivalente, en la práctica
  Apple (4.8): por eso el botón de Apple ya está;
- compartir datos con terceros necesita permiso y tiene usos limitados (5.1.2):
  la casilla de los estudios es aparte, opcional y sin premarcar, registra fecha
  y versión del texto, y los estudios en sí quedan para otro change.

**Lo que falta para abrirlo a todos.** Registrar la base ante la AAIP,
configurar Apple al pagar Apple Developer, confirmar las reglas en la página
vigente de Apple y prender `CUENTAS_ACTIVAS=1` junto con la publicación de la
app. Vuelta atrás: apagar el interruptor; los teléfonos conservan sus copias
como gastos locales.

## Tarjeta de crédito: lo que viene, anotado a mano

Openspec `tarjeta-de-credito` (2026-12-05). Pedido de Rodrigo: una sección para
anotar los consumos con tarjeta y ver cuánto se paga cada mes, por las cuotas.

**Buscar pasa a "Más".** La barra del celular tiene cinco lugares y Rodrigo
eligió Tarjeta (💳) en el lugar de Buscar (Mismo producto), que queda primera en
la hoja "Más". La computadora suma Tarjeta al menú; Buscar sigue ahí.

**Sin PDF del resumen: se anota a mano.** Se diseñó leer el PDF en el teléfono,
y Rodrigo lo descartó el mismo día:
- un PDF mal leído deja consumos sin registrar, y nadie se entera;
- un consumo renombrado a mano vuelve como nuevo al cargar el resumen siguiente
  y se duplica;
- no son tantos movimientos, y una compra en 12 cuotas se anota una sola vez.
Para que anotar a mano no canse, el formulario recuerda la última tarjeta y
avisa si ya hay un consumo con la misma tarjeta, fecha y monto.

**El mes de la primera cuota se guarda y se puede corregir.** Se calcula con el
día de cierre (hasta el cierre inclusive entra en el resumen de ese mes; la
cuota 1 se paga el mes siguiente), pero el cierre real se mueve unos días de mes
a mes: si el resumen dice otra cosa, se corrige en el consumo. Cada cuota es el
total dividido por las cuotas, en centavos, con el resto en la primera. Los
dólares van aparte y nunca se convierten.

**Aparte de Mis gastos, con opción de pasar.** Los consumos no suman solos:
"Sumar a Mis gastos" anota un gasto a mano por el total, en la fecha de compra,
con `de_tarjeta` = id del consumo. Mientras ese gasto exista, el consumo dice "En
Mis gastos". Todo queda en el teléfono (`changuito.tarjeta.v1`, tope 2.000), con
o sin cuenta.

**Bug encontrado de paso.** La compra online confirmada desde Mi compra con una
cuenta se guardaba sin marcarse pendiente: no subía nunca y una sincronización
que reemplaza todo la sacaba del teléfono. Ahora Mi compra y Tarjeta usan
`sumarGastoDesdeAfuera`, que marca el pendiente y pone por defecto, en un hogar,
"pagó quien lo carga" en partes iguales, igual que Mis gastos.

## Gasto especial: un viaje con amigos, por link y sin cuenta

Openspec `gasto-especial` (2026-12-05). Pedido de Rodrigo: un grupo de gastos
aparte de los diarios (un viaje, una salida) que se comparte con un link y en el
que cada uno anota lo que pagó. No suma al mes de Mis gastos ni al hogar.

**Sin cuenta, con nombre.** Rodrigo eligió que los amigos no tengan que crear
una cuenta: al abrir el link, cada uno elige quién es de la lista o se suma con
su nombre, y el teléfono lo recuerda. El link es la llave: quien lo tiene ve y
edita, y la app lo avisa al crear y al compartir.

**La clave en el `#`.** El link es `/especial/<id>#<clave>` (132 bits). El
fragmento no viaja al pedir la página, así que no queda en los registros de
Cloud Run; la app la manda en `X-Clave-Especial` y la API guarda solo su sha256.
Clave equivocada o gasto especial inexistente dan el mismo 404.

**Un documento por gasto especial.** Participantes, gastos y pagos van en
`especiales/{id}`: abrirlo es una lectura de Firestore y cada cambio, una
transacción. Con un documento por gasto, como el hogar, abrir un viaje de 300
gastos costaría 300 lecturas. La app manda operaciones (anotar, editar,
borrar, saldar...) que la API aplica sobre la última versión: dos personas que
anotan a la vez no se pisan. Tope de 500 gastos (lejos del MiB de Firestore),
30 personas y 20 creaciones por conexión por día; comparte el tope diario de las
cuentas, así que en el peor caso se frena, nunca se cobra.

**Reparto "entre quiénes".** Cada gasto se reparte en partes iguales entre los
que se marcan (todos por defecto). El saldo reusa `saldoDelHogar`: misma regla
de centavos y la menor cantidad de pagos para quedar a mano.

**Se borra a los 180 días sin uso.** Abrirlo renueva el plazo solo si faltan
menos de 170 días, para que abrir no escriba cada vez.

**Para prenderlo.** Va apagado (`ESPECIALES_ACTIVOS`). Antes de prenderlo hay
que sumarlo al registro de la base ante la AAIP (nombres y gastos de personas).
Se prende con `--update-env-vars ESPECIALES_ACTIVOS=1`, nunca con
`--set-env-vars`, que pisa las variables de las cuentas.

## Tope restante y reintegros que te tienen que devolver

Openspec `tope-restante-y-reintegro-esperado` (2026-12-07). Sale del informe
"Qué valoran los usuarios y DeYappa": nadie lleva la cuenta de cuánto tope le
queda con cada banco o billetera, ni de si llegó el reintegro, y es el primer
motivo propio del usuario para anotar la compra sin que le paguen.

**Arregla un ahorro exagerado.** Hasta ahora cada gasto guardaba el ahorro del
banco con el tope entero: dos compras en la misma semana con tope semanal de
$ 10.000 podían sumar $ 20.000 en "Lo que ahorraste", y Mi compra prometía el
tope entero aunque ya se hubiera usado. Ahora el tope por día, semana o mes se
toma por lo que dejaron los gastos de ese período.

**El gasto guarda una foto de la promo.** Con el ahorro van `promo_id`, `tope`,
`tope_periodo` y, si es reintegro, entre qué fechas se espera. Así el tope y
el plazo se calculan con lo que valía el día de la compra: las promos vencen
cada mes. Un gasto viejo sin foto se empareja con una promo vigente solo si
hay exactamente una candidata; si no, no resta.

**El tope es de cada titular.** En un hogar solo cuenta lo que pagó la persona
(`pago_de`). La semana va de lunes a domingo, a confirmar en las bases del
curado de enero.

**Guardar recalcula el período.** Al guardar, editar o borrar, los gastos de la
misma persona, promo y período se recalculan en orden de fecha con el total y
el porcentaje guardados, nunca con la promo vigente. Los gastos viejos
emparejados restan con su ahorro y no se tocan.

**Plazo en un solo lugar.** El "10 a 30 días" que estaba escrito a mano en Mi
compra pasa a `PLAZO_REINTEGRO_GENERICO`, y cada promo puede traer su plazo
(`acreditacion_dias`) desde las bases.

## Dictar la lista

Openspec `dictar-la-lista` (2026-12-05). Rodrigo pidió poder decirle a
Changuito "fideos, leche, yerba", que quede anotado y ver cuánto sale en cada
súper antes de ir. Eligió sobre la maqueta que se anote directo, con
"Deshacer", y que por defecto vaya el producto más común.

**La voz la pone el navegador, gratis.** Se usa la Web Speech API
(`SpeechRecognition` o `webkitSpeechRecognition`, en `es-AR`).
- **Chrome en Android:** la tiene y pasa la voz a texto en servidores de Google.
- **Safari en iPhone:** la tiene desde iOS 14.5, con el dictado de Apple. Puede
  fallar dentro de una app instalada en la pantalla de inicio.
- **Firefox:** no la tiene.
- **Sin ella:** queda el campo para escribir, que acepta el micrófono del
  teclado.

Changuito recibe solo el texto. Se descartaron Gemini y Whisper en el
navegador: el primero cuesta y el segundo pesa decenas de MB.

**De la frase a los productos, con el mismo intérprete del pegado.** Chrome
casi no pone comas al dictar. Por eso el modo dictado:
- parte por "y", "e", "también", "después" y las comas que haya;
- corta cada tramo donde el buscador deja de encontrar productos con todas las
  palabras enteras.

Empieza un ítem nuevo cuando:
- aparece un número dicho;
- una palabra repite otra del ítem ("queso rallado queso cremoso");
- el ítem y la palabra nombran cada uno una categoría entera ("vinagre sal",
  aunque existan unas almendras sal y vinagre).

"Entera" importa: "café té" encontraba un filtro de café de tela. En los dos
modos, "dos leches" es 2 leches y "un paquete de fideos" es fideos. Todo pasa
sobre el índice en memoria.

**Medido sobre 30 frases dictadas típicas** contra el buscador real (en
memoria, sin consultas):
- **28 se parten bien.** Las dos que no:
  - "arvejas choclo" queda en un ítem, porque existe una lata de arvejas con
    choclo;
  - "comida para el perro" se parte en "comida" y "perro".
- Las dos se corrigen con "Cambiar" o sacando el ítem.

**Un error que había en el pegado.** "Leches" pasaba al singular como "lech",
así que "2 leches" no tomaba el básico Leche y traía la Protein. Ahora "-es"
sale entero solo después de consonante ("panes", "yogures"); en "leches" sale
solo la "s".

**Queda para después.** "Un pan" trae primero un jabón pan blanqueador. Es el
orden del buscador y pasa igual al buscar; falta ver por qué no gana la
categoría Pan.

## Carga rápida en Mis gastos

Openspec `carga-rapida-en-gastos` (2026-12-07). Sale del informe "Qué valoran
los usuarios y DeYappa" (punto 11): en las apps de gastos, cargar es la
primera causa de abandono. Antes, cada gasto a mano se cargaba desde cero.

**La memoria sale de los gastos.** "Edenor fue Servicios" no se guarda aparte:
se arma con los gastos guardados (el súper o el detalle, sin tildes ni
mayúsculas, y gana el último). No hay otra pieza que sincronizar ni borrar, y
en un hogar el otro teléfono aprende con los gastos que le llegan. El
formulario empieza por "¿Dónde o en qué?" para poder usarla. El monto de la
última vez se muestra de guía, sin completarlo: la luz cambia cada mes.

**Repetir completa, no guarda.** Los botones con lo último anotado a mano y
"Repetir hoy" llenan el formulario con la fecha de hoy y el monto se puede
corregir antes de guardar.

**Fijos con id determinista y meses salteados.** Un fijo es una plantilla
(rubro, detalle, monto, día) y cada mes se anota un gasto con id
`fijo-<id>-AAAA-MM`. Si dos teléfonos del hogar lo anotan, suben el mismo id y
queda uno solo. Un mes borrado va a `saltear`, que viaja con el fijo, y no
vuelve. Un puntero de "último mes anotado" se descartó: con dos teléfonos se
pisa y no distingue "lo borré" de "todavía no llegó". Al volver después de
mucho se anotan como mucho los últimos 12 meses. Los fijos son solo de gastos
que no son del súper, porque las promos y "Con qué pagaste" son del súper.

**En el hogar, como los rubros.** La lista viaja como un registro `fijos`;
quien crea el hogar sube los suyos y quien se suma recibe los del hogar. El
tope de 30 vive en `gastosFijos.ts` y la API lo repite con un test que
compara los dos. Si dos personas cambian la lista a la vez gana la última,
igual que con los rubros: un mes borrado podría volver una vez. "Borrar todos
mis gastos" sin hogar borra también los fijos; en un hogar solo saltea los
meses borrados.

## Resultado para compartir

Openspec `resultado-para-compartir` (2026-12-07). Lo que se comparte en un grupo
de la familia es el resultado ("sale $ 45.300 en Carrefour y $ 47.900 en Día"),
no una lista. El texto de "Compartir lista" decía una sola línea con la más
barata y no decía de qué día eran los precios.

**El mensaje es el resultado.** Con zona y al menos una cadena de la zona con
la lista completa, nombra hasta 3 cadenas de la más barata a la más cara, con
cuánto más sale cada una, y la línea "Precios oficiales (SEPA) del domingo 6
de diciembre" (o "de hoy" si el dato es de hoy). Después van los productos,
hasta 10. Sin zona no nombra ganadora, como la pantalla. Antes, con una zona
donde ninguna cadena cerca tenía precios, el texto nombraba a la más barata
del país con el nombre de la zona: ahora solo cuentan las cadenas de la zona.

**Sin promos en el mensaje.** Los totales son los de góndola. La promo
bancaria depende de las tarjetas de quien comparte y la de sucursal de dónde
vive: a quien lo recibe no le sirven, y la ganadora cambiaría según quién
comparte. Si la cifra de la pantalla es "con tu tarjeta", el mensaje nombra
igual a la más barata en góndola.

**Dos botones, un texto.** "Compartir lista" sigue arriba y la tarjeta de la
cifra suma "Mandar el resultado". Los dos usan la misma función
(`textoDelResultado`).

## Lista compartida en vivo

Openspec `lista-compartida-en-vivo` (2026-12-08). Para compartir la lista había
que mandar un link y cada uno se quedaba con su copia: en el súper, el otro no
se enteraba de lo ya comprado.

**Un registro por producto.** Un solo registro con la lista entera haría que
gane el último que la escribe: si dos tachan productos distintos a la vez, se
pierde uno. Con `item_lista` por producto, gana el último solo dentro del mismo
producto.

**Preguntar cada 10 s, no escuchar Firestore.** Las escuchas en vivo serían
instantáneas, pero abren Firestore al navegador con reglas que duplican la
membresía, suman el SDK a la app y sacan los topes del lugar único donde se
cuentan. Con `/lista` a la vista se pregunta cada 10 s, en el resto cada 60 s,
y en segundo plano no.

**Sin novedades, 1 lectura.** Si la versión del espacio no se movió, la API no
consulta los registros (antes eran 2 lecturas). Con el tope de 40.000 por día
de todo el servicio y 360 por hora y por teléfono, son unas 110 horas de lista
abierta por día.

**La primera vez en un espacio, se junta.** Entrar a un hogar, o iniciar sesión
en un teléfono que ya tenía lista, suma las dos sin borrar. Al volver de un
hogar a lo personal manda el teléfono.

**Medido** (local, dos teléfonos WebKit a 375 y 414 px): lo que tacha uno llega
al otro en unos 11 s (2 s para subir y hasta 10 s para traer), sin
desplazamiento horizontal; con `/lista` abierta, 12 pedidos en 2 minutos reales (360 por hora), y con el
reloj adelantado más de una hora seguida sin rechazos.
Falta probarlo entre dos teléfonos reales.

## Portada rápida en el celular

(openspec `portada-rapida-en-el-celular`, 2026-12-13)

- **La vidriera nacional y las promos de cada súper sin zona se calculan al
  arrancar** la instancia, en un hilo que no demora el arranque. Cuando cambia
  el día o vence el índice, se sirve la anterior y se rehace en segundo plano.
  Las dos se guardan junto con el índice del que salieron.
- **El ejemplo de la Coca Cola sube en el celular**, en un renglón, debajo de
  "¿Dónde te conviene tu compra?". Al final de la página casi nadie lo veía.
  La primera versión mostraba tres cadenas (194 px) y con zona dejaba "Las
  promos del día" a 842 px en una pantalla de 812, contra la spec `portada`.
  Se vio recién al archivar. Con un renglón (57 px) el título queda a 705 px.
- **Medición:** `node scripts/medir_portada.mjs` desde `frontend/`.

| Cuándo | Dónde | Primera visita | API caliente |
|---|---|---|---|
| 12-12, antes | producción, `/api/promos/vidriera` | 3,5 s | 0,23 s |
| 13-12, antes | producción, instancia fría, 375 px: promos listas | 29,9 s (la página sola, 14,6 s) | 1,5 s |
| 13-12, después | local, vidriera ya calculada | 0,02 s | 0,02 s |
| 13-12, después | local, vidriera con zona (-34.58, -58.43) | 0,10 s | 0,04 s |
| 13-12, después | producción (rev 00079), 375 px: promos listas | 15,0 s (la página sola, 1,0 s) | 1,55 s |

- **Las dos primeras visitas de producción no se comparan directo.** En la de
  "después" el contenedor ya había arrancado por el deploy (unos 10 s antes),
  así que la página no pagó los 14,6 s. Lo comparable: `/api/zonas` tardó 11,0 s
  antes y 10,6 s después, y la vidriera (que la portada pide recién cuando
  llegan las zonas) 4,2 s antes y 3,1 s después. **En una instancia recién
  levantada el precalentado ahorra cerca de 1 s**, porque el visitante llega
  mientras todavía se calcula. El beneficio entero es para la instancia que ya
  arrancó y todavía nadie visitó.

- El precalentado local tarda unos 9 s (índice 7,4 s, vidriera y súper 1,3 s):
  un pedido que llegue antes lo espera, como hasta ahora.
- **Pendiente:** el arranque en frío. Este cambio ahorra el cálculo de la
  vidriera, pero no los 14,6 s de levantar la instancia ni los ~25 s que
  tardaron los primeros pedidos a la API en la medición del 13-12
  (mismo producto, canasta, cadenas de otro día y estado de gastos: unos 26 s
  también después del deploy).

## El vigilante de promos no edita las promos (openspec vigilar-promos-bancarias)

Las promos bancarias se curan a mano y el 12-12 la revisión más vieja ya tenía
11 días sin que nadie se enterara. Ahora un script abre una vez por día las
páginas fuente y compara una huella del texto y las imágenes. No escribe el
archivo de promos ni despliega, por tres razones: extraer el contenido quedaría a
un paso de copiarlo (la curaduría pide hechos y palabras propias); un selector
roto o una página a medio cargar publicaría promos falsas, que se usan para decir
con qué pagar; y el archivo viaja dentro del contenedor, así que renovar fechas
exigiría un deploy automático.

Medido el 13-12: 12 de 13 páginas se leen y dos corridas seguidas dan la misma
huella. Coto responde error a un navegador automático y no se esquiva: se mira a
mano. El código está en `orquestacion/scripts/vigilar_promos.py` y sus tests en
`test_vigilar_promos.py`.

**Sin cartel de "revisadas hace N días".** Se publicó el 13-12 y se sacó el mismo
día: con un chequeo diario, el atraso es un pendiente de quien cura y no algo para
el usuario. Para que las fechas no envejezcan solas, el vigilante publica en
Firestore la fecha de cada fuente sin cambios (nunca el contenido), y la API la
toma sin deploy. Una fuente no se confirma sola hasta que una persona la marcó una
vez: la primera referencia no prueba que lo cargado coincida con la página. Lo que
no se puede leer lo pregunta una tarea diaria de Claude.

## Mismo producto rápido en frío (openspec mismo-producto-rapido-en-frio, 13-12)

Armar el índice de Mismo producto era sobre todo sacar tildes letra por letra:
saltearlo en textos ASCII lo bajó de 4,1 a 2,9 s. Además los índices de Mismo
producto y de sucursales se guardan ya armados (`marshal` + gzip, 9,8 y 3,1 MB)
y se usan solo si las tablas no cambiaron.

Medido en la PC, con el mapa ya cargado:

| Qué | Sin guardado | Con guardado |
|---|---|---|
| Mismo producto | 11,2 s | 1,5 s |
| Precios por sucursal | 6,1 s | 0,5 s |
| Memoria del proceso, pico | 471 MiB | 423 MiB |

En producción (revisión 00112, 15-12, desde cero tras 20 min sin pedidos, 375 px):

| Qué | Antes (00094, 14-12) | Con índices guardados | Umbral |
|---|---|---|---|
| Búsqueda de productos | 28,5 s | 21,8 s | 20 s |
| Canasta por cadena | 33,0 s | 22,4 s | 22 s |
| Página | 4,8 s | 4,4 s | 5 s |
| Promos del día | 6,4 s | 6,0 s | 10 s |

- Cargar los índices guardados llevó 1,7 s (Mismo producto) y 0,8 s (sucursales);
  armarlos llevaba ~25 s.
- **Los dos pedidos quedaron apenas por encima del umbral** (1,8 y 0,4 s). Ahora
  esperan al índice del mapa: imports 5,6 s, mapa 5,8 s y vidriera 2,4 s van antes.
- Memoria de la instancia con los índices cargados: sin medir.

## La portada del ahorro (openspec portada-del-ahorro, 19-12)

La portada abre con una sola cifra en pesos, "Hoy conviene" y el botón del
ticket. La regla de la cifra está en `utils/cifraDeAhorro.ts`.

- **Más barata contra más cara** de la zona (decisión de Rodrigo), no contra la
  siguiente como Mi compra.
- **La canasta es mensual:** se divide por 4,3. Solo entran las categorías que
  venden todas las cadenas, y la tarjeta dice cuántas.
- **La frase del ticket va completa** aunque la lectura de fotos esté apagada y
  los puntos no existan todavía (riesgo aceptado).

Medido el 19-12 con datos de producción, canasta de una semana:

| Zona | Ahorro | Más barata | Más cara |
|---|---|---|---|
| Palermo | $ 3.422 | Coto $ 39.764 | Disco $ 43.186 |
| Lomas de Zamora | $ 3.237 | Maxi $ 24.006 | Express $ 27.243 |
| Rosario | $ 1.544 | Coto $ 35.433 | La Anónima $ 36.977 |
| Córdoba | $ 4.572 | Maxi $ 26.169 | Jumbo $ 30.741 |
| Tandil | $ 4.447 | Maxi $ 45.972 | Carrefour $ 50.419 |

La diferencia va del 4 al 17 %: sin extremos raros. El total no se compara entre
zonas, porque en cada una entran distintas categorías.

## Tests

Además de los genéricos, hay tests singulares de dbt para lo que sólo se
detecta mirando el resultado agregado: que Carne vacuna y Pollo no mezclen otras
carnes, que la canasta económica no salga más cara que la gama media, que la
gama esté ordenada por precio por unidad, que el mapeo de unidades siga
cubriendo el catálogo, que la categorización no se degrade a "Otros", que los
históricos hayan capturado la última fecha, que ninguna cadena grande falte en
el último día, y que el crudo no se haya quedado atrás respecto del calendario.

Ese último se compara contra `CURRENT_DATE` y no contra otra tabla, a propósito:
un pipeline no puede notar su propio atraso midiéndose contra sí mismo.

Los tests sobre `stg_productos` miran sólo la última fecha: la transformación es
la misma para todas, así que cada fecha se validó el día en que fue la última.
No se resolvió con `where` en el YAML porque esa config se renderiza al parsear,
cuando la macro de fecha todavía no consultó nada: el test pasaría siempre sin
mirar un dato.

Los tests corren **después** de `dbt run` y no como `dbt build`, a propósito: si
un test falla a mitad del DAG, `build` saltea los modelos de abajo y ese día no
entra a los históricos. Como el crudo retiene 3 días, esa fecha se volvería
irrecuperable. Se prefiere capturar el dato y que la falla avise.

En el frontend, la regla de quién lidera Más barato se compara contra un oráculo
escrito aparte sobre 200 tablas generadas con semilla fija, con empates
forzados, que es donde una cuenta así se equivoca. Y los tests se validaron al
revés: se metieron 20 errores a propósito en el código y cada uno hizo fallar
al menos un test.

---

## Costo

Cada ahorro se midió con dry run o contra `INFORMATION_SCHEMA.JOBS`, no se
estimó.

- El crudo retiene **3 días** en régimen. No es sólo costo de consulta: pesa
  ~1,5 GB por día, así que una ventana de 4 días llevaría el almacenamiento a
  8,7 GB. La ingesta la abre sola cuando hay una fecha recuperada esperando a
  que dbt la capture, y la vuelve a cerrar en cuanto los históricos se ponen al
  día: una recuperación puntual no sube el piso.
- Los marts recalculan **sólo las fechas que faltan** en el histórico, no las
  tres de la ventana. Bajó la corrida diaria de 15,6 a 12,25 GB.
- El crudo se carga con un **load job directo a la partición del día**, que no
  consume cuota, en vez de reconstruir la tabla entera con `CREATE OR REPLACE`
  para sumar un día: 4,07 → 0 GiB. Antes de activarlo se cargó la misma fecha
  por los dos caminos y se comparó comercio por comercio: mismas filas y misma
  huella de todas las columnas.
- `stg_productos` es **incremental** y reemplaza particiones con copy jobs, que
  no consumen cuota: 2,14 → 0,85 GiB por corrida.
- La categorización y los tests de staging leen **sólo la última fecha**:
  2,23 → 0,86 GiB y ~2,1 → ~1,1 GiB. Leer una partición no cuesta un tercio de
  la tabla: `id_producto` de una fecha cuesta 0,30 GiB y de las tres, 0,60.
- El índice encadenado se calculó **dentro** de un modelo existente en vez de
  agregar uno nuevo: BigQuery cobra por bytes leídos, no por agregar, así que
  costó 0 GB extra frente a los +63 GB/mes de un modelo aparte.
- Cuando dos marts necesitan el mismo cálculo, se hace **una vez** en un modelo
  intermedio. El precio de cada producto en cada cadena lo usan "Supermercado
  más barato" y "El mismo producto": leerlo dos veces costaría dos veces los
  1,5 GiB que pesa escanear los precios por sucursal.
- **Buscar no consulta la base.** Cada texto tipeado en un buscador era una
  consulta nueva, porque cada búsqueda distinta es una entrada distinta de la
  caché. Las páginas que caben en memoria (las localidades, ~800 filas de quién
  gana, el catálogo de productos comparables) se traen una vez y filtran en el
  navegador.
- La API cachea 6 horas. El mapa de promos escanea 212 MB por request y se
  dispara en cada movimiento del mapa.
- Hay una **cuota dura** a nivel proyecto: es lo único que garantiza que un bot
  no genere un cargo. Se calcula como lo que queda del TiB gratuito dividido
  por los días que faltan del mes, y no mirando un día típico: todos los días
  pueden quedar bajo un techo razonable y el mes igual terminar pagando.
- La API corre en **512 MiB** en vez de 1 GiB. Con los dos índices en memoria
  el proceso llegaba a 726 MB, y no por los índices, que retienen 143 MB, sino
  por el pico al leerlos: `list_rows` sin `page_size` trae páginas enormes. Con
  páginas de 5.000 filas el pico al leer 200 mil baja de 508 a 57 MB, y el
  proceso completo queda en 347 MB.
- **La primera visita no espera un minuto.** Cloud Run apaga la instancia sin
  tráfico, y la siguiente visita a El mismo producto esperaba ~55 s mientras
  se leían 200 mil filas por `list_rows`. Ahora los marts se leen con la
  Storage Read API, en columnas (Arrow) y en paralelo: 3,6 s y menos memoria.
  Tampoco usa la cuota de consultas: se factura aparte, con 300 TiB gratis
  por mes, y cada carga lee unas decenas de MB. Si falla al arrancar, vuelve
  a `list_rows`.

## Arranque en frío (openspec arranque-en-frio-rapido)

La API deja en los logs una línea por etapa del arranque
(`arranque etapa=... segundos=... desde_inicio=...`) y
`node scripts/medir_portada.mjs --frio` mide la primera visita pedido por
pedido. En `leer_<tabla>` los segundos son solo de traer las filas; en
`indice_*` incluyen la lectura, que pasa mientras el índice se arma.

### Imports más caros (local, 13-12, `python -X importtime`)

`import main` tarda 2,8 s. Los tiempos son acumulados: un módulo incluye a los
que importa, así que las filas no se suman.

| Módulo | ms |
|---|---|
| `google.genai` | 1.235 |
| `google.genai.interactions` (dentro de genai) | 622 |
| `fastapi` | 546 |
| `google.cloud.bigquery` | 509 |
| `fastapi.routing` (dentro de fastapi) | 501 |
| `google.genai.types` (dentro de genai) | 487 |
| `google.cloud._helpers` (dentro de bigquery) | 249 |
| `google.auth.transport.requests` | 240 |
| `google.api_core.exceptions` | 155 |
| `cuenta` | 109 |

### Qué pide la portada en frío

Ningún pedido usa `cliente_bq.query`: la primera visita no consume cuota.

| Pedido | De dónde sale |
|---|---|
| `/api/zonas`, `/api/promos/vidriera`, `/api/cadenas/origen` | índice del mapa (`leer_tabla`) |
| `/api/mismo-producto/buscar`, `/api/mismo-producto/{id}`, `/api/gastos/estado`, `/api/datos/cadenas-de-otro-dia` | índice de Mismo producto (`leer_tabla`) |
| `/api/canasta-personalizada/por-cadena` | índice de precios por sucursal y el de Mismo producto (`leer_tabla`) |
| `/api/canasta/composicion` | `list_rows` de una seed chica |
| `/api/promos-bancarias`, `/api/senales/estado` | archivo y variable de entorno |

### Medición local (PC, 13-12, solo referencia)

La portada carga los tres índices a la vez: mapa listo a los 10 s, sucursales
(499 mil filas) y Mismo producto (255 mil) a los 19 s desde que arranca el
proceso. Promos del día a los 8,3 s de pedida la página; los pedidos de Mismo
producto y de la canasta, a los 16 s. La línea de base que vale es la de
producción.

### Línea de base en producción (13-12, revisión 00081, solo instrumentación)

Medida unos 18 s después de que arrancó la instancia del deploy, así que no es
un arranque desde cero pedido por una visita: el HTML salió en 0,36 s porque el
servidor ya estaba arriba. Las promos del día tardaron 20,6 s (umbral 10 s).

| Etapa | Segundos | Lista a los (desde que se importa `main`) | Local |
|---|---|---|---|
| instancia nueva → empieza el import | ~1,3 | | |
| imports | 5,99 | 6,0 | 2,3 |
| cliente de Storage | 6,70 | 14,3 | 0,02 |
| leer mapa_sucursales | 12,09 | 18,3 | 2,6 |
| índice del mapa | 23,05 | 29,2 | 7,1 |
| zonas | 3,47 | 32,8 | 0,25 |
| vidriera nacional | 7,83 | 37,1 | 1,4 |
| índice de sucursales | 28,17 | 46,6 | 13,4 |
| índice de Mismo producto | 27,23 | 48,4 | 12,8 |

| Pedido de la portada | Tardó |
|---|---|
| `/api/zonas` | 15,3 s |
| `/api/promos/vidriera` (empieza cuando llegan las zonas) | 4,2 s |
| Mismo producto, canasta, estado de gastos | 31 a 32 s |

- **La CPU recortada fuera de los pedidos se confirma:** entre que el servidor
  quedó listo y la primera visita (10 s sin pedidos) el precalentado solo creó
  el cliente de Storage, que en local tarda 0,02 s.
- **El piso de la plataforma (~1,3 s) está lejos de los umbrales** (5 s / 10 s),
  así que no se cambian (tarea 1.6). El peso está en importar (6 s) y en armar
  tres índices a la vez en una vCPU.

#### Desde cero (13-12, misma revisión, tras 20 minutos sin tráfico)

La primera visita levanta la instancia. Es la línea de base que vale.

| Qué | Tardó |
|---|---|
| HTML (umbral 5 s) | 7,5 s (4,4 s en el servidor) |
| Promos del día (umbral 10 s) | 23,3 s |
| `/api/zonas` | 12,3 s |
| Mismo producto, canasta, estado de gastos | 26 a 27 s |
| imports | 3,2 s |
| plataforma hasta que empieza el import | ~1,4 s |

Las etapas van más rápido que en el arranque del deploy (cliente de Storage
0,13 s contra 6,70), porque acá siempre hubo un pedido esperando y la CPU no se
recortó. El servicio **ya tiene `startup-cpu-boost`** activado: el paso D5 /
tarea 6.1 del change no tiene nada que sumar.

### Cambios (13-12)

- **`google.genai` se importa recién al usar Gemini.** `import main` bajó de
  2,8 s a 1,7 s en la PC. El resto de los imports caros los usa la portada o
  pesa menos de 0,2 s.
- **Los índices se cargan de a uno y en orden** (mapa, zonas, vidriera, Mismo
  producto, sucursales). Un pedido que llega antes espera su turno en vez de
  empezar otra carga. La página y sus archivos ya no usan los hilos donde
  esperan esos pedidos.
- **La vidriera no espera a `/api/zonas`** cuando ya se sabe qué pedir. El
  navegador guarda también las coordenadas de la zona; quien tenía una guardada
  de antes espera una sola vez.
- **Memoria:** con todo precargado y los cálculos derivados, pico de 425 MiB
  en local (límite 1 GiB).

En local, en frío: promos del día de 8,3 s a 7,0 s. **A cambio, los precios
tardan más en la PC:** Mismo producto de 16 a 18 s y la canasta por cadena de 16
a 23 s, porque en una PC con varios núcleos cargar en paralelo terminaba antes.
En Cloud Run hay una sola vCPU; falta medirlo ahí.

### Antes y después en producción (13-12)

Las dos son primeras visitas a una instancia levantada por el propio pedido, a
375 px. "Antes" es la revisión 00081 (solo medición); "después", la 00084 (con
estos cambios).

| Qué | Antes | Después | Umbral |
|---|---|---|---|
| HTML | 7,5 s | 8,3 s | 5 s |
| Promos del día | 23,3 s | 14,8 s | 10 s |
| `/api/zonas` | 12,3 s | 4,3 s | |
| Mismo producto y estado de gastos | 26 a 27 s | 17 s | |
| Canasta por cadena | 26 s | 21 s | |
| Con la API caliente, promos (00082) | | 1,2 s | 2,5 s |

- **Los dos umbrales de la primera visita siguen sin cumplirse.**
- **Cargar de a uno es mejor en Cloud Run** (al revés que en la PC): el índice de
  Mismo producto pasó de 27 s a 10 s y el de sucursales de 28 s a 4 s.
- **El HTML depende de importar el código**, que en producción varió entre 1,5 y
  6 s según el arranque (4,2 s en la medición "después"). Diferir Gemini ayuda,
  pero esa variación lo tapa. A eso se suma ~1,1 s de la plataforma.
- Memoria: máximo 48 % de 1 GiB (métrica de Cloud Run, revisión 00082).

## Arranque en frío, segunda vuelta (openspec arranque-en-frio-segunda-vuelta)

Probado en local y desplegado el 13-12 (revisión 00090):

- `api/entrada.py` abre el puerto y sirve la página mientras importa `main`;
  `/` contestó antes de que terminara el import. Los pedidos a `/api` esperan.
- Las dos tablas del mapa se leen a la vez (solo se adelanta el primer lote de
  promos, para no juntarlas en memoria).
- En frío, promos del día en 6,4 s (antes 7,0 s en la PC); pico de memoria
  424 MiB.
- El HTML en local no sirve de comparación: la medición empieza con el puerto
  ya abierto. El número que importa es el de producción.

### Producción, desde cero (13-12)

Una visita de cada lado, a 375 px, con la instancia levantada por esa visita.

| Qué | 00081 (solo medición) | 00084 (primera vuelta) | 00090 (segunda) | Umbral |
|---|---|---|---|---|
| HTML | 7,5 s | 8,3 s | 4,5 s (1,4 s en el servidor) | 5 s |
| Promos del día | 23,3 s | 14,8 s | 14,6 s | 10 s |
| `/api/zonas` | 12,3 s | 4,3 s | 6,2 s | |
| Mismo producto y estado de gastos | 26 a 27 s | 17 s | 24 a 25 s | |
| Canasta por cadena | 26 s | 21 s | 29 s | |
| Con la API caliente, promos | | 1,2 s | 1,2 s | 2,5 s |

- **El HTML cumple; las promos no.** Las promos esperan los imports (2,1 s), el
  índice del mapa (4,4 s) y la vidriera (3,0 s), más ~1,5 s de la plataforma.
- **Los precios tardaron más que en la 00084.** Armar Mismo producto llevó
  13,5 s contra 9,6. Con una sola muestra por revisión no se puede separar si es
  por el cambio o por la variación entre arranques.
- **Parte del tiempo que ve la medición es de la PC que mide:** con la API
  caliente, la primera visita dio 2,6 s de HTML con 0,2 s de espera; la segunda,
  0,24 s.
- En el arranque de un deploy (sin pedidos) los imports tardaron 13,8 s: como
  el puerto abre enseguida, el impulso de CPU termina y la carga de fondo queda
  con la CPU recortada.

### Lo que queda para las promos (tarea 4.5)

Se eligió la primera opción, guardar la vidriera (ver "La vidriera sin zona
guardada"). Las opciones que se presentaron:

- **Guardar en Cloud Storage la vidriera sin zona** (un JSON chico) y servirla
  desde `entrada.py` sin esperar la API: la visita sin zona quedaría cerca de
  6 s (estimado). Necesita un bucket y permiso para la cuenta de servicio.
- **Guardar el índice del mapa armado:** sirve también con zona, pero ahorra
  ~3 s y dejaría las promos alrededor de 11 s (estimado).
- **Subir el umbral a 15 s** y no sumar infraestructura.

## Recorridos completos (openspec recorrido-completo-probado)

`npm run e2e` recorre el ciclo de compra entero como una persona, en iPhone y
Android, y falla ante errores de consola, respuestas 4xx/5xx, elementos más
anchos que la pantalla, controles de menos de 24 px y violaciones graves de axe.

Dos cosas que no salieron como decía el diseño:

- **La API local sí podía gastar BigQuery:** varios endpoints consultan. La
  suite levanta `api/servidor_e2e.py`, que es `main.app` con las consultas
  bloqueadas: si una pantalla llega a consultar, falla en vez de gastar.
- **La lectura falsa de tickets** está en `api/fixtures/ticket_leido.json`
  (junto a los otros tickets de prueba) y sus tests son de `unittest`, como el
  resto de la API.

### Primera corrida (13-12-2026)

Los pasos funcionales andan en los dos dispositivos: los 8 del ciclo, el ticket
(los 3 productos reconocidos) y el saldo del hogar. La suite queda **en rojo**
por esto, que es real:

| Pantalla | Regla | Qué pasa | Captura |
|---|---|---|---|
| Mi compra, Mis tarjetas (375 px) | más ancho que la pantalla | la fila de cada producto llega a 376 px y el precio queda cortado; el campo "Escribí lo que falta" llega a 379 px | [fila](recorridos-2026-12-13/fila-mas-ancha-375.png) |
| Todas | control de menos de 24 px | 20 controles distintos: los links del pie (17 px), "Ver todas →" (20), "vaciar" (16), "Cambiar" del presupuesto (16), "Marcá tus tarjetas" (20), el nombre del producto en la lista (20) | [portada](recorridos-2026-12-13/portada-controles-y-gris-375.png) |
| Lista del hogar | en menos de 5 s | la app sincroniza cada 10 s (`CADA_EN_LA_LISTA_MS`) más 2 s de espera después de un cambio | |

Exceptuado en `frontend/e2e/excepciones-axe.ts`, con fecha, por ser anterior a
la suite: el contraste del gris suave sobre fondos claros (casi todas las
pantallas), la etiqueta azul de promos, el verde sobre lila y los botones $ y
US$ de Tarjeta. La excepción es por par de colores: un color nuevo con poco
contraste hace fallar.

Se vio de paso, sin que la suite lo marque: quien se suma a un hogar sin gastos
propios ve el mes de ejemplo hasta que llega la primera sincronización.

### Arreglos (13-12-2026)

Las tres filas de la tabla quedaron resueltas, sin excepciones nuevas. En Mi
compra, cuando "Cambiar" y el precio no entran al lado de la cantidad (375 px),
bajan de renglón. Los controles chicos ganaron relleno hasta los 24 px.

Para la lista del hogar, el change pasó a pedir 15 s en vez de 5: la app
sincroniza cada 10 s y hacerlo más seguido sumaba lecturas de Firestore. Con eso
la suite completa queda en verde (18 de 18).

## La vidriera sin zona guardada (openspec vidriera-guardada, 13-12)

Se eligió guardarla en Cloud Storage en vez de subir el umbral. Desplegada en la
revisión 00092; la medición en frío tocó la 00094 (desplegada después desde otra
sesión, con este cambio adentro).

| En frío, 375 px, sin zona | 00090 | 00094 | Umbral |
|---|---|---|---|
| Promos del día | 14,6 s | 7,5 s | 10 s |
| `/api/promos/vidriera` (desde que se pide) | 9,1 s | 0,25 s | |
| HTML | 4,5 s | 6,3 s (3,3 s en el servidor) | 5 s |

- **Las promos cumplen.** La guardada salió antes de que terminaran los imports.
- **El HTML no cumplió en esta medición.** Este cambio no toca cómo se sirve la
  página; el puerto abrió a los 1,2 s (antes 0,3). Es una sola muestra: queda por
  repetir.
- Con zona, y en el resto de los pedidos, nada cambia: Mismo producto sigue en
  ~26 s y la canasta por cadena en ~30 s.
- Con la API caliente, promos en 1,2 a 2,1 s (00092).

### Segunda medición en frío (13-12, misma revisión 00094)

Tras 20 minutos sin pedidos: **HTML en 4,4 s** (2,1 s de espera) y **promos en
5,5 s**, las dos dentro del umbral. El puerto abrió a los 0,4 s. Lo que no usa
la vidriera sigue lento: Mismo producto en ~31 s y la canasta por cadena en 36 s.


## 2026-12-14 — El panel oscuro de las pantallas personales

openspec `gastos-y-tarjeta-con-otra-cara`. Mis gastos y Tarjeta abren con un
panel oscuro (`@utility panel-oscuro` en `frontend/src/index.css`): es un acento,
no un modo oscuro de la app.

| Token | Valor | Contraste en la parte más clara (brillo / baldosa) |
|---|---|---|
| `--color-panel` (fondo) | `#14123a` | |
| blanco | `#ffffff` | 11,6 / 9,4 |
| `--color-panel-suave` | `#c5c8f0` | 7,1 / 5,8 |
| `--color-sobre-oscuro-barato` | `#8ff5d6` | 9,0 / 7,2 |
| `--color-sobre-oscuro-caro` | `#ffd0dc` | 8,5 / 6,8 |
| `--color-sobre-oscuro-aviso` | `#ffe08a` | 9,0 / 7,3 |

Todos pasan AA (4,5:1). Lo comprueba `components/paneles/contraste.test.ts`
leyendo los colores de `index.css`. Las animaciones son CSS y
`requestAnimationFrame`, sin bibliotecas, y se apagan con "Reducir movimiento".

### Peso y revisión en el celular (14-12)

| Bundle principal, comprimido | Antes (`ea7f757`) | Después |
|---|---|---|
| JS | 158,75 KB | 161,71 KB |
| CSS | 9,83 KB | 10,51 KB |

Crece 3,6 KB; el tope del change era 15 KB. Sin bibliotecas nuevas.

Mis gastos (ejemplo y gastos cargados), Tarjeta y "Ticket leído" se recorrieron
en WebKit a 375 y 414 px: nada se sale del ancho, ningún control mide menos de
24 px y las animaciones terminan.

## 2026-12-14 — Grupos de compra (openspec grupos-tematicos)

Cuatro grupos definidos en `api/datos/grupos.json`: categorías de SEPA más
palabras que excluyen. Sumar uno es editar ese archivo y correr
`api/test_grupos.py`. La clasificación sale del índice de Mismo producto, en
memoria, sin consultas a BigQuery.

Medido el 14-12 sobre el índice del 13-12 (51.619 productos, leído con la
Storage Read API):

| Grupo | Productos | Afuera de sus categorías por exclusión |
|---|---|---|
| Perro | 316 | 176 |
| Pañales | 210 | 0 |
| Cerveza | 306 | 0 |
| Vino | 1.770 | 520 |

Excluir solo "gato" y "felino" no alcanzaba: entraban Whiskas, Cat Chow, Felix,
las piedras sanitarias y hasta fideos mal categorizados. En Vino entraban
whisky abreviado ("W.JAMESON"), sidra, vermut y aperitivos. La lista creció con
lo visto en el índice; cada caso quedó en los tests. Una exclusión puede chocar
con la forma fonética de otra palabra ("fizz" y "fish" se leen igual), así que
conviene mirar qué saca antes de sumar una.

Queda ruido conocido: algunas marcas de mascotas cuyo nombre no dice si es de
perro o de gato. Se acepta porque el grupo no afirma nada sobre el producto.

No hay grupos de salud ni de dieta (Sin TACC, celíacos, vegetariano, vegano,
proteico). Dos motivos: las palabras de una descripción no alcanzan para decir
que algo es apto, y saber que alguien compra para una condición de salud es un
dato sensible (ley 25.326). Sumarlos pide un change propio, con una fuente
oficial y consentimiento explícito.

## 2026-12-14 — Abreviaturas de SEPA (openspec abreviaturas-de-sepa)

Buscar "hamburguesa" en Promos no traía las que figuran como "HAMB". Ahora hay
un diccionario revisado (`api/datos/abreviaturas.json`), que propone
`scripts/candidatos_abreviaturas.py` y acepta una persona. Promos busca con las
mismas reglas que Mismo producto (palabras, no pedazos), suma lo que dicen las
otras cadenas (`textos_busqueda` en `mart_mapa_promos`) y la API manda `nombre`
con las abreviaturas seguras desplegadas. Se retiró `/api/promos`, que
consultaba BigQuery en cada pedido.

El script dio 403 candidatos con los datos del día (el 14-12 a la mañana se
habían estimado 363). No propone los plurales, que el buscador ya resuelve.

Medido en la PC con los marts del día y el diccionario propuesto (**si cambia al
revisarlo, estos números cambian**):

| Se busca | Promos antes | Promos ahora | Descripciones antes | Descripciones ahora |
|---|---|---|---|---|
| hamburguesa | 71 | 509 | 23 | 65 |
| galletitas | 481 | 3.544 | 150 | 543 |
| mermelada | 66 | 498 | 37 | 105 |
| acondicionador | 106 | 1.172 | 55 | 357 |
| fideos | 144 | 1.794 | 70 | 233 |

- Búsqueda de promos (límite 500, todo el país): 12 a 32 ms.
- Índice del mapa: armado 2,4 → 3,7 s, retenido 29 → 37 MiB, pico 47 → 59 MiB.
- Índice de Mismo producto: memoria sin cambios (176 → 174 MiB); armado en CPU,
  alrededor de 1 s más sobre 4 (lo absorbe el índice guardado).
- `mart_mapa_promos`, dry-run: 355,6 → 395,1 MiB por corrida. La columna nueva
  no puede cambiar la cantidad de filas (cruce contra una fila por producto);
  queda por mirar después de la primera corrida.

Cosas que se aceptan: "hamburguesa" trae también pan para hamburguesa, y el
nombre desplegado respeta lo que escribió la cadena ("HAMB CLASICO" se lee
"Hamburguesa clásico"). Los tickets de Mis gastos quedan como estaban.

## 2026-12-14 — Tickets de otros comercios (openspec tickets-de-otros-comercios)

La foto sirve para cualquier comercio. El paso de lectura dice si es un súper o
no; si no lo es, salen solo tipo de comercio, nombre, fecha, total, comprobante
y un rubro sugerido.

- **Un pedido a Gemini en vez de dos.** Sin líneas no hay nada que vincular: no
  se llama al paso "elegir" ni se carga el índice de Mismo producto. El tope por
  IP y por día es el mismo. No toca BigQuery.
- **El CUIT manda.** Si el CUIT es de una cadena de SEPA, o el nombre ES el de
  una cadena, es súper aunque el modelo diga comercio. Para esto no se usa la
  búsqueda por pedazos de `cadenas_del_ticket`: "Panadería La Media Luna" tiene
  "dia" adentro.
- **De un comprobante de pago no se transcribe** el nombre, CVU, CBU, alias,
  número de cuenta ni número de operación de quien paga. La respuesta se arma
  con una lista blanca, así que un dato de más del modelo no sale. El nombre de
  quien cobra sí, aunque sea una persona: queda en el teléfono o en el hogar.
- **Carnicería y Verdulería** son rubros propios que en "En qué gastaste" suman
  en "Carnes" y "Verdulería y frutas". No son gastos del súper: así no entran en
  la cadena más barata ni en la vinculación.
- **Comparar nombres** saca también el sufijo societario (SRL, SA, SAS).
- **Se puede editar después de guardar**, como uno anotado a mano: no tiene
  líneas que contradigan el total. Los del súper con foto siguen sin editarse.


### Auditoría de coherencia del mismo día (INFORME_2026-12-14)

- **Ocho abreviaturas se despliegan según la categoría** (`solo_en`): "GALL" es
  galletitas en una góndola y gallina en un caldo. No mostrarlas nunca era más
  simple, pero perdía la lectura en cientos de productos bien leídos.
- **La marca se compara sin tildes**: al poner "serenísima" se repetía la marca.
- **El mapa y la página de categoría descartan vencidas siempre**, con zona o sin
  ella. Sin zona mostraban hasta 19.095 de 79.379 promos de la semana anterior.
- **La página de una categoría no cuenta mayoristas**, igual que su fila.
- **Ni la marca ni un pedazo de palabra se despliegan**: "Nat" de marca Nat, o
  "ITOS" de "KRACH-ITOS".

## 2026-12-15 — Precio y nutrición (openspec nutricion-por-peso)

Cuánto cuesta cada nutriente y la tabla nutricional de cada producto, sin
consultas a BigQuery.

- **Fuente: Open Food Facts, licencia ODbL.** Se cita en la sección, en el
  detalle y en Cómo se calcula, y `api/datos/nutricion.json` queda en el repo
  público, abierto como pide la licencia.
- **Se baja la exportación CSV completa** (1,57 GB) con
  `orquestacion/scripts/bajar_nutricion.py`, a mano, una vez por mes, y se
  filtra Argentina al vuelo. La búsqueda de la API, que era el plan, sin cuenta
  corta en la página 10 con un 401 (probado el 15-12). La descarga queda en
  `orquestacion/scripts/openfoodfacts/`, fuera de git.
- **El sodio se guarda en miligramos**: en gramos y con un decimal, 40 mg
  quedaba en cero.
- **La validación está en la API** (`api/nutricion.py`), no en el script: si
  cambia una regla no hay que volver a bajar. Se descarta la tabla sin calorías
  o proteínas, con un nutriente negativo o de más de 100 g, con proteínas +
  hidratos + grasas de más de 105 g, o con calorías a más de un 20% y de 15 kcal
  de 4p + 4h + 9g.
- **Cruce por código de barras sin ceros a la izquierda**, en los dos lados.
- **Precio por nutriente**: el `precio_mediano` creíble más bajo entre las
  cadenas de súper (las de la zona si hay), sin mayoristas ni farmacias, la
  misma regla de Mismo producto. Es el precio de la cadena en todo el país.
- **Cobertura medida el 14-12** sobre 236 alimentos populares del buscador: 61%
  con tabla completa, 28% en la base con la tabla incompleta, 11% ausentes.
  Pollo, carne y huevos sin marca no figuran.

## 2026-12-15 — Mis comidas (openspec registro-de-comidas)

Anotar lo que se comió con los gramos, gratis y sin cuenta.

- **Fuente de los cortes: USDA FoodData Central, SR Legacy.** Es de dominio
  público (CC0 1.0) y se cita igual. `api/datos/cortes.json` trae 27 cortes (11
  de pollo, 16 de vaca), crudos y casi todos cocidos, con el `fdc` de cada
  valor; se rearma con `orquestacion/scripts/armar_cortes.py`. En la vaca se usó
  "select, sin grasa de afuera (0")", lo más parecido al novillito.
- **Control contra ARGENFOODS (UNLu), crudo cada 100 g.** La proteína coincide
  dentro de 2 g en todos los cortes. Peceto, bola de lomo, colita y paleta
  coinciden también en calorías, dentro del 10%. Lomo y nalga del USDA dan 15% a
  20% más. El vacío y el bife angosto de la UNLu tienen bastante más grasa (11 a
  12 g contra 6 a 7 g) porque se analizaron con su grasa: llevan la nota "sin la
  grasa de afuera". El asado del USDA tiene más grasa que el de la UNLu y va
  como aproximado.
- **No se usa ARGENFOODS** porque su licencia solo permite usos sin fines
  comerciales. Si la UNLu da permiso, se cambia el archivo.
- **La validación es la de Open Food Facts** (`nutricion.tabla_valida`). La
  página la repite en `utils/comidas.ts` con los umbrales que manda la API, y
  los dos lados corren los mismos casos
  (`api/fixtures/validacion_tablas.json`).
- **El registro vive en el teléfono.** Cada anotación copia los valores cada
  100 g que usó, así el día no cambia si después cambia la base.
- **Tablas compartidas, apagadas** (`TABLAS_DE_USUARIOS_ACTIVAS`). Para
  prenderlas hacen falta las cuentas y sumar el aviso en Privacidad. Dos tablas
  coinciden con calorías a 10% o menos y macros a 1 g o 10% o menos; Open Food
  Facts gana siempre. Las lecturas sin sesión tienen un tope propio de 5.000 por
  día e instancia, para que no se coman las de la sincronización.
- **Medido el 15-12 con el archivo real**: 6.974 productos (0,85 MB), 6.705 con
  tabla que cierra. Cruzan 2.530 de los 51.619 productos de Mismo producto, y
  562 de los 2.847 que están en 12 cadenas o más (incluye bazar y limpieza, que
  no tienen tabla).
- **Ajustes tras mirar los primeros 20 en Palermo y Tandil**: la fibra de más
  de 50 g, o que no entra en los 105 g, se saca sola (un poroto decía 82 g);
  un arroz (37 g de proteína) y un azúcar (43 g) se descartan por código,
  porque la regla por categoría se llevaba atunes, maní y quesos rallados; y un
  precio por kilo menor al 10% de la mediana de la categoría no cotiza (fideos
  de 6 kg a $1.070, mayonesa a $220: 10 productos).
- **Queda como está**: harinas, arroz y aceite encabezan proteína y calorías.
  No es un error, es lo más barato por gramo.

## Frutas y verduras (15-12, openspec frutas-y-verduras)

- **Fuente**: USDA FoodData Central, SR Legacy (dominio público), 48 alimentos
  (`api/datos/frutas_y_verduras.json`, lo arma
  `orquestacion/scripts/armar_frutas_y_verduras.py`). Las unidades son los
  "portions" del USDA y miden la porción comestible: una banana mediana son
  118 g sin cáscara. El desperdicio sale del campo `Refuse` de SR28.
- **Hidratos disponibles** (totales menos fibra), como en los rótulos
  argentinos y en Open Food Facts Argentina.
- **Control contra ARGENFOODS (UNLu)** en kcal cada 100 g: papa hervida 87/88,
  tomate 18/20, batata 86/84, zapallito 17/13, banana 89/99 coinciden dentro del
  15%. Manzana (52/64) y pera (57/70) dan 19% a 23% más en la UNLu, que mide la
  pulpa sin cáscara. El zapallo de acá coincide con "pumpkin" (26/27) y no con
  el anco (45), así que van los dos. La palta de la UNLu tiene 26 g de grasa
  contra 15 g: depende de la variedad. No se usa ARGENFOODS por su licencia.
- **La fibra cuenta en la validación, como rango**: `nutricion.tabla_valida`
  acepta que la fibra aporte entre 0 y 2 kcal por gramo
  (`KCAL_POR_GRAMO_DE_FIBRA` es el máximo). Una tabla cierra si sus kcal caen
  entre la cuenta sin fibra y la cuenta con fibra, o cerca de la más cercana.
  Sin contar la fibra, las arvejas (5,7 g) daban 60 kcal esperadas contra 81. Con
  2 kcal exactas se perdían 42 de las 6.974 tablas de Open Food Facts (las que
  ponen la fibra dentro de los hidratos o la cuentan a 0, como en EE.UU.) y
  fallaba el salvado del USDA (216 kcal). Con el rango no se pierde ninguna y
  entran 11 más; un test recorre `nutricion.json` y lo verifica. Vale igual para
  cortes, productos propios y la página (`utils/comidas.ts`); los casos
  compartidos están en `api/fixtures/validacion_tablas.json`.
- **Sin precios (15-12)**: una primera versión leía el precio por kilo de las
  tiendas online de Carrefour, Día, Jumbo, Vea, Disco y ChangoMás (SKUs elegidos a
  mano, caché de 6 horas, interruptor apagado) y funcionaba. Se sacó después de
  leer sus términos de uso: Jumbo, Vea y Disco permiten el contenido "con fines
  privados y no comerciales", Carrefour y Día piden autorización escrita para
  reproducirlo, y el de ChangoMás es una imagen que no se pudo leer. Ninguno
  nombra el scraping y ningún robots.txt bloquea el catálogo, pero una app
  pública que redistribuye sus datos no es uso personal. Si una cadena autoriza
  por escrito, se retoma como otro change. El código de esa versión no quedó en
  el repo.
- **Desperdicio**: cada alimento trae el porcentaje que se tira (USDA SR28,
  `Refuse`) y la página dice cuánto pesa una unidad con eso: la banana mediana
  son 118 g que se comen y unos 184 g con cáscara.

## 2026-12-15 — Proteína que rinde (openspec proteina-que-rinde)

- **Problema.** El ranking de proteína del 15-12 lo encabezaban arroz, fideos,
  harinas y galletitas (Chocolinas, Maná): por peso es correcto, pero el 88% de
  sus calorías no es proteína. Y el primero era un arroz Lucchetti de 500 g a
  $ 190 en California contra $ 1.320 en La Agrícola Regional.
- **Ranking.** La proteína entra solo si aporta al menos el 20% de las
  calorías (4 × proteínas ÷ kcal). En `nutricion.json`, de 4.316 tablas con 5 g
  o más: 1.733 pasan el 15%, 1.311 el 20% y 1.091 el 25%. El 20% deja huevo,
  lentejas, quesos y leche en polvo; deja afuera maní (18%), avena (13%) y pan.
- **Medición previa (15-12, índice en memoria, 51.688 productos).** Con
  exactamente dos empresas y el precio creíble más bajo debajo de la mitad del
  otro: **314 productos**; 313 con brecha mayor al 100%, y en los 314 el "más
  barato" sale justo de ese precio. Por razón: 107 por debajo de 0,20, 32 entre
  0,20 y 0,35, y 175 entre 0,35 y 0,50. Por cadena del precio bajo: California
  102, Unicoop 46, Mariano Max 38, Carrefour 23, Cooperativa Obrera 22. Solo 27
  tienen tabla nutricional; 6 estaban en el top 20 de proteína (el arroz, un
  fideo y cuatro galletitas).
- **Veinte a mano.** Los de razón baja son errores claros (pañal Huggies a
  $ 299 contra $ 16.779, detergente de 3 l a $ 387 contra $ 11.600, capuccino a
  $ 236 contra $ 5.000, casi todos de California). Los de 0,35 a 0,50 son
  dudosos: un gin a $ 5.289 contra $ 11.150 o una taza a $ 999 contra $ 2.200
  pueden ser reales. Se aplica el piso que ya existe (0,5) y no un umbral
  nuevo; el precio queda marcado "sin verificar", no se borra.
- **Regla en el mart.** Con exactamente dos empresas, el precio más bajo no es
  creíble si es menor que `mismo_producto_piso_creible` × el precio más alto.
  Con tres o más sigue la mediana; con una sola, creíble.
- **Se quedan en el mart (15-12).** El mart descarta los productos con menos de
  dos precios creíbles, y con esta regla los 314 quedaban con uno: salían del
  buscador, del detalle y de Mis comidas. Se hizo una excepción para
  exactamente dos empresas: el producto queda con el precio creíble de la otra,
  brecha 0 y el precio bajo marcado "sin verificar". Con tres o más empresas el
  descarte por una sola cadena creíble sigue igual. Lo que pide 3 empresas
  (destacados) o 2 (ahorro por categoría) no los ve.

## 2026-12-15 — Mis comidas en la cuenta (openspec comidas-en-la-cuenta)

- **Qué.** Con sesión iniciada, Mis comidas se copia al espacio personal de la
  cuenta y baja a cualquier teléfono donde se inicie esa sesión. Sin sesión
  sigue solo en el teléfono. Sin BigQuery: Firestore dentro de la cuota gratis.
- **Un registro por día.** Cuatro tipos: `comidas_dia` (`cd-AAAA-MM-DD`, con
  sus anotaciones), `comidas_metas` (`cm`), `producto_propio` (`pp-{id}`) y
  `comida_guardada` (`cg-{id}`). Editar un día reescribe un registro, no uno
  por anotación (15 veces menos escrituras y lecturas en un teléfono nuevo). Un
  día vacío se sube como borrado y deja lápida.
- **Solo en el espacio personal.** La API rechaza estos tipos en un hogar
  (`dato_invalido`) y el teléfono sincroniza las comidas siempre contra
  `p_{uid}`, aunque el espacio actual sea un hogar. Son dos protecciones
  independientes: si una falla, la otra ataja. La cola de pendientes y la
  versión guardada son propias (`changuito.comidas.pendientes.v1` y
  `changuito.comidas.version.v1`), así que el ciclo de gastos no las toca.
- **Validación.** Fecha real y no más de un día en el futuro, hasta 60
  anotaciones por día, gramos entre 1 y 5.000, momento conocido y cada tabla por
  100 g con `nutricion.tabla_valida` (la misma regla que la pantalla). Lo que no
  pasa se rechaza con su id y el teléfono lo deja solo en el teléfono sin frenar
  al resto de la tanda.
- **Tope.** `registros_comidas_por_espacio` = 1.500 (un año de uso diario son
  unos 370). Sobre el tope la API no tira toda la tanda: devuelve lo que no
  entró en `rechazados` con el mensaje, y se puede seguir editando o borrando lo
  que ya está. Un usuario activo hace unas 20 escrituras por día; con los topes
  de siempre (15.000 por día) alcanza para cientos de usuarios.
- **Conflictos: se baja antes de subir.** Gana el servidor, salvo en un día que
  el teléfono tiene pendiente: ahí se juntan las anotaciones por `id` (nunca se
  pierde una) y el día unido vuelve a subir. La primera versión subía antes de
  bajar y el segundo teléfono le pisaba al primero sus anotaciones; el test de
  dos teléfonos lo mostró. Costo: una anotación borrada en un teléfono puede
  reaparecer si otro teléfono todavía tenía el día con ella. Para que el eco de
  la propia subida no la resucite, se compara con lo último subido.
- **Borrar todo.** Con sesión marca como borrado todo lo que el teléfono conoce
  y deja un indicador: la próxima vuelta trae el espacio completo y borra
  también lo que solo estaba en otro teléfono.
- **Reloj.** La vuelta de comidas corre al abrir, al volver a la app y 2 s
  después de un cambio. En el reloj de cada minuto solo si hay algo para subir
  o se está mirando /comidas: leer cuesta lecturas de la cuota.
- **Cerrar sesión** deja las comidas en el teléfono y olvida lo pendiente y la
  versión. Al iniciar sesión en un teléfono por primera vez (o con otra cuenta)
  lo que hay se junta con lo de la cuenta. Un teléfono compartido con otra
  cuenta sumaría lo que ya tenía; es el mismo caso que los gastos sin pregunta
  y queda anotado.
- **Pendiente.** Probar entre dos teléfonos reales con cuentas en modo prueba.

## 2026-12-15 — Foto del plato (openspec foto-del-plato)

- **El modelo elige y, si no hay, estima.** Gemini recibe la foto y un catálogo
  cerrado (cortes, frutas y verduras y platos, ~175 claves con tipo: `corte:`,
  `fresco:`, `plato:`) y devuelve partes con clave, crudo o cocido, gramos y
  confianza. Para una clave del catálogo la página calcula con sus bases y
  ignora cualquier valor del modelo. Para lo que no está, el modelo estima
  `por100` (kcal, proteínas, hidratos, grasas cada 100 g): decisión de Rodrigo
  del 15-12, para que la foto siempre registre algo. Pasa solo si
  `nutricion.tabla_valida` lo acepta; si no, la parte queda "sin valores". Se
  marca con origen `estimado`, aviso a la vista y valores editables, y la fuente
  dice "estimado por una IA", no "valor de referencia". `limpiar_plato` deja
  pasar solo esos campos, limita los gramos a 5–1.000 y las partes a 8.
- **Mismo camino que tickets y tablas.** `_recibir_foto` en `main.py` junta
  interruptor (`FOTOS_DE_TICKETS`), tamaño, base64 y topes (20 por hora por IP,
  2.000 por día): el costo de Gemini es uno solo. La lectura de la tabla del
  envase pasó a usar el mismo ayudante, con sus mismos mensajes y tests.
- **Base de platos: 85 platos del USDA** (SR Legacy 2018 y FNDDS 2024, CSV de
  FoodData Central, dominio público), armados por
  `orquestacion/scripts/armar_platos.py` con los valores embebidos y cada
  `fdc`. Los hidratos van disponibles (totales menos fibra), como en el resto.
  Todos pasan `tabla_valida` y la cuenta de kcal. Cada plato dice en una nota en
  qué se aleja del argentino (la milanesa es ternera empanada y frita; la
  empanada, la del USDA; la medialuna, un croissant; la pizza, de pizzería).
  Quedaron afuera por no existir en el USDA: milanesa al horno, tarta de
  verdura, tortilla de papas, choripán, canelones y guiso de lentejas; si salen
  en una foto, la IA los estima aparte. Se sumaron guisos, carnes, pescados,
  sopas, sándwiches, lácteos, postres, cereales y frutos secos.
- **Un plato no es crudo ni cocido.** Viaja en `crudo` (misma forma que las
  frutas y verduras, así sirven el buscador y las unidades) y la pantalla lo
  trata por su grupo "Platos": no pregunta el estado y la anotación no lo lleva.
- **Respaldo en la cuenta.** `espacio.py` valida las anotaciones con una lista
  cerrada de campos y de orígenes: `desde` (solo `"foto"`) y el origen
  `estimado` hubo que sumarlos, si no las
  anotaciones de la foto se habrían quedado solo en el teléfono.
- **Aviso de privacidad.** El texto dice que la foto del plato y la de la tabla
  se mandan a Google Gemini y no se guardan. A diferencia del ticket, estas dos
  fotos no piden el "Acepto y saco la foto" (decisión de Rodrigo, abajo). La
  pantalla lo avisa en una línea arriba del botón.
- **Control contra ARGENFOODS (UNLu), kcal cada 100 g, 15-12.** Se leyeron las
  tablas por grupo (cereales, carnes, huevos, vegetales, pescados; las de
  lácteos, legumbres, azucarados y panificados no están en el sitio) y solo se
  comparó, sin copiar. La UNLu mide casi todo crudo, así que 14 platos tienen
  par cocido:
  - Coinciden dentro del 10%: pan francés (272 contra 268), huevo frito
    (192/196), huevo duro (143/152, contra el poché), hamburguesa de carne sola
    (272/248) y galletitas saltine (418/410).
  - Difieren por el agua de cocción, con nota en cada plato: arroz blanco (130
    contra 82, la UNLu lo hierve con 79% de agua), garbanzos (163/125), avena
    (64/86) y polenta (58/68).
  - Difieren por la grasa, con nota: papas fritas (198/162), jamón cocido
    (167/211, la UNLu tiene 14 g de grasa contra 8) y pollo al horno con piel
    (192/162).
  - Cambiados por no coincidir: las galletitas "de agua" eran un cracker de
    manteca (510 kcal, 26 g de grasa) y pasaron al saltine; la salchicha era la
    de carne vacuna común (310) y pasó a la de bajo contenido graso (216), que
    se parece a la viena de la UNLu (209).
  - Sin par: milanesas, guisos, empanadas, pizza, pescados cocidos y
    langostinos (la UNLu los tiene crudos), lácteos, postres y sándwiches.
- **Consentimiento.** Rodrigo decidió el 15-12 que la foto del plato no pide
  "Acepto y saco la foto": alcanza con que los términos que se aceptan al
  entrar a la app lo digan. Todavía no hay términos y condiciones en la app; la
  Privacidad ya dice que la foto se manda a Google y no se guarda.
- **Pendiente (no se hizo):**
  - Medir con 10 fotos reales con la comida pesada: cuántas partes reconoce y
    el error de gramos. Probado solo con lecturas falsas (`PLATO_FALSO`).
    Si reconoce mal, proponer a Rodrigo un modelo más grande con su precio.
  - El cambio de alimento busca entre cortes, frutas, verduras, platos y
    productos propios, no entre los productos del súper (no se agregó una
    consulta de red por parte).

## 2026-12-15 — Cuánto te cuesta comer (openspec cuanto-te-cuesta-comer)

- **El costo se guarda al anotar.** La anotación lleva `costo: { precio_kg,
  fuente: "sepa" | "tuyo", cadena? }` y `producto` (el id de SEPA), igual que
  `por100`: el día pasado no cambia si cambia un precio. El costo en pesos no se
  guarda: se calcula con los gramos de la anotación, así que editar los gramos
  lo actualiza. Repetir y copiar copian el costo tal cual.
- **De dónde sale el precio.** Producto del súper: `precio_por_kilo` y `cadena`
  de `/nutricion/producto/{id}` (la regla `nutricion.precio_base`), sin pedidos
  nuevos: sale del mismo pedido que ya hace "Anotar" para la tabla. Corte,
  fruta, verdura y producto propio: "Tu precio" (de $ 100 a $ 200.000 el kilo),
  en `changuito.comidas.tu-precio.v1`, por la misma clave que los recientes.
  Un producto sin precio por kilo (huevos por docena) queda sin costo.
- **Cocido a crudo por la proteína.** El precio es del kilo crudo, así que un
  corte anotado cocido se paga como `gramos × prot_cocida / prot_cruda`. La
  proteína no se pierde al cocinar; la merma (25% a 35% en la carne) sí. Es
  aproximado, pero mejor que ignorarla: 150 g de suprema al horno son 207 g
  crudos. Si falta alguna de las dos proteínas, los gramos tal cual. Las
  frutas y verduras usan el desperdicio del USDA (118 g de banana → 184 g).
  Ambos datos se guardan en la anotación (`rinde`) para no depender de la base.
- **Frase del día.** Costo, anotaciones con precio, costo de 10 g de proteína
  (solo sobre las que tienen precio) y la que más costó. Con menos de la mitad
  con precio (`UMBRAL_DE_PARCIAL`) dice "total parcial". Sin ninguna, nada.
- **Pendiente (no se hizo):** "Tu precio" no se respalda en la cuenta
  (comidas-en-la-cuenta): hace falta un tipo más en la sincronización y en la
  API. Queda solo en el teléfono.

## Foto del plato precisa (16-12-2026, openspec foto-del-plato-precisa)

- **Texto, preguntas y corrección.** Se puede contar el plato con palabras (con
  foto o solo texto), la lectura puede traer hasta 3 preguntas con efectos
  cerrados (estado, factor de gramos, sumar una parte) que se aplican en el
  teléfono, y `POST /nutricion/corregir-plato` recalcula con una frase sin
  foto. Tus porciones (`changuito.comidas.porciones.v1`, tipo `comidas_porciones`
  en la cuenta): mediana de las últimas 10 razones confirmados/estimados, con
  3 como mínimo y tope de 0,5 a 2.
- **Prueba con Gemini real, solo texto (sin fotos todavía, 3 lecturas y 1
  corrección con gemini-3.5-flash-lite, ~15.800 tokens de entrada y 750 de
  salida en total).** Parte bien el texto y la corrección ("comí la mitad"
  divide los gramos). Dos hallazgos: la primera unidad del USDA no siempre es
  una porción (una "cabeza" de lechuga son 360 g: ahora una unidad de fresco
  mayor a 250 g no se usa de ancla) y la empanada de carne ancla en 35 g,
  chica para una empanada argentina (dato del USDA, sin corregir).
- **Línea de base con comida pesada: pendiente.** Falta armar los 30 platos en
  `datos_privados/platos/` (`foto.jpg` + `pesado.json`) y correr
  `orquestacion/scripts/medir_fotos_del_plato.py`.

## Del ticket al plato (18-12-2026, openspec del-ticket-al-plato)

- **Se sacó la foto del plato.** Fitness es gratis y la foto era el único costo
  que crecía con cada comida. Queda contar con palabras
  (`POST /nutricion/leer-plato` solo acepta `texto`; con imagen da 422). Las
  anotaciones viejas con `desde: "foto"` siguen valiendo.
- **"Lo que compraste"** sale de los gastos del teléfono (14 días) y de
  `POST /nutricion/productos` (hasta 60 ids, índice en memoria, sin BigQuery).
  Un producto sin tabla solo vuelve si es comida (por rubro), así la lavandina
  no aparece.
- El precio de la anotación es el del ticket (importe ÷ cantidad) y viaja con la
  cuenta. El de las demás anotaciones sigue sin viajar, como antes.
- **Medido con 19 tickets reales (18-12):** llegan a "Lo que compraste" 30 de
  54 renglones de comida.
  - DIA (12 tickets): 30 de 44, 22 de ellos con tabla. En los últimos 14 días,
    15 de 21. De los 14 que faltan, 11 son marca propia de DIA (código 848…,
    no está en el índice; 5 son agua) y 1 es una crema de leche que nuestra
    categorización puso en Perfumería. Hay 56 alimentos así (45 helados en
    Otros, entre ellos): la corrección está en
    `orquestacion/scripts/corregir_categorias.py`, cargada en BigQuery el 18-12
    (se ve después de la corrida siguiente del pipeline). Con ella DIA pasa a
    31 de 44.
  - Verdulería, fiambrería y kioscos: 0 de 10, porque de un comercio se guarda
    solo el total. Las 3 facturas de farmacia no tenían comida.
  - Sin ticket de Coto. Los renglones se transcribieron a mano de las fotos y se
    vincularon por código, sin Gemini: no mide la calidad de la lectura.

## Qué modelo lee los tickets (18-12-2026)

- **Gemini 3.5 Flash-Lite se eligió sin comparar.** Por precio de lista, leer un
  ticket cuesta ~USD 0,004 con Gemini 3.5 Flash-Lite (USD 0,30 / 2,50 por millón
  de tokens), ~USD 0,015 con Gemini 3.5 Flash (1,50 / 9,00) y ~USD 0,0012 con
  Claude Haiku 5.5 (0,10 / 0,50). Los OCR de tickets (Textract, Azure: ~USD 0,01;
  Document AI: ~USD 0,10) no conocen las abreviaturas argentinas ni unen con SEPA.
  Precios de ai.google.dev/pricing y claude.com/pricing al 18-12; revisarlos.
- **Lo que decide es la calidad, no el centavo:** un renglón mal leído es un
  producto que no se une con SEPA. Hay que medirlo con tickets reales.
- **Cómo medir:** `orquestacion/scripts/comparar_lectores_de_tickets.py` lee las
  mismas fotos con cada modelo, con el mismo pedido y la misma limpieza que la
  API, y compara renglones, si la suma cierra con el total, códigos válidos,
  renglones bien contra `<nombre>.verdad.json` (opcional), costo y segundos. Sin
  `--de-verdad` no gasta. Fotos en `datos_privados/tickets/` (ignorada por git).
- **Resultado con 19 tickets reales de Rodrigo (18-12; 12 DIA, 3 farmacia, 2
  kiosco, 1 fiambrería, 1 verdulería; Claude sin medir, falta cuenta en la
  consola):** se queda **Gemini 3.5 Flash-Lite**.
  - Renglones bien: Flash-Lite 89,8 %, Flash 98,0 %. Casi toda la diferencia es
    un solo ticket (DIA 30-11): Flash-Lite corrió los nombres un renglón (tomó
    el descuento "25% CREMA LA SERENIS" como producto) y la suma igual cerraba,
    así que la cascada "releer si la suma no cierra" no lo hubiera detectado.
  - Total correcto: 18/18 en los dos.
  - Costo por ticket: Flash-Lite USD 0,0017; Flash USD 0,025 (14 veces más, por
    el razonamiento). Tiempo: Flash-Lite 3 s; Flash 129 s de mediana, inusable
    con el usuario esperando.
  - Google contestó 503 ("demanda alta") en 5 de 38 lecturas: el script ahora
    reintenta 3 veces; la API de la app no reintenta.
  - **Error grave encontrado: la fecha.** Flash-Lite invirtió día y mes en 6 de
    19 tickets (09-12-2026 leído como 12 de septiembre) y Flash puso el año 2024
    en 6 (toma "Fecha inicio act." u otra). El pedido no dice que en Argentina se
    escribe día/mes/año. Un gasto podía caer en otro mes.
  - **Arreglo (18-12):** aclarar día/mes/año en el pedido bajó los errores pero
    variaba mucho entre corridas (las 3 farmacias "10/12/2026" salieron 12 de
    octubre en una). Ahora el modelo **copia la fecha como está impresa** y
    `tickets._fecha` la convierte siempre como día/mes/año; una fecha futura se
    da vuelta si así es creíble, y una de hace más de 400 días queda vacía (la
    app usa la de hoy). Con Flash-Lite: 19/19 fechas bien en dos corridas.
  - También se aclaró que los resúmenes al pie ("AHORRO CLUBDIA", "TOT AHORRO")
    no son descuentos: una corrida los sumó dos veces.

## El hueso se paga (openspec descontar-el-hueso, 19-12)

El precio del kilo de una presa es con hueso. `cortes.json` trae `hueso` (USDA
SR28, `FOOD_DES.txt`, solo hueso, sin piel ni grasa): pata 33, pata muslo 27,
alitas 38, pollo entero 32, osobuco 34, asado de tira 27 (de la costilla con
hueso, NDB 13147). El muslo queda sin dato (SR28 da 0) y la pechuga con piel no
se toca. La pantalla y el ayudante usan la misma cuenta (`gramosComprados`). Lo
ya anotado no se recalcula solo; las copias y los precios cargados después sí.

## Confirmar la lectura del ticket (openspec confirmar-lectura-del-ticket, 19-12)

- El 18-12 Flash-Lite corrió los nombres un renglón y la suma igual cerraba.
  Ningún control automático lo ve: la revisión muestra el **texto leído** (no el
  nombre del catálogo) con su importe, en el orden del papel, y la foto al lado.
- Se confirma en un toque. Se corrige solo el renglón que está mal, o se suben o
  bajan los nombres desde un renglón sin mover los importes.
- Un nombre corregido a mano queda **sin producto**: mejor que uno equivocado.
  Volver a vincular con SEPA queda para otro cambio.
- **No ataja** a quien confirma sin mirar. No se agregó fricción para forzarlo y
  no se mide cuántos corrigen (señales anónimas apagadas).
- Solo frontend: sin consultas a BigQuery ni llamadas nuevas a Gemini. La foto
  sigue sin guardarse.

## 2026-12-19 — Ahorro por ticket: contra la cadena más cara de la zona (openspec ahorro-por-ticket)

El ahorro de cada ticket es la diferencia contra la cadena más cara de la zona que tiene todos sus productos (precio de lista contra lo que figura en el ticket), más descuentos y banco. No tiene tope propio.

Medido con los 12 tickets de DIA de `datos_privados/tickets/` (productos por código de barras, sin el vínculo por nombre de la app), en Palermo, Caballito, La Plata, Lomas de Zamora y Tandil:

- Se comparan 6 de 12. Los demás quedan afuera por cobertura menor a 60 % o por no haber 2 cadenas con todo.
- Diferencia contra la más cara: mediana 27 % (Tandil 20 %), de 4 % a 53 %. La más cara suele ser Express (Carrefour), Cooperativa Obrera o Disco.
- Contra la más barata, la mediana es −3 % a −9 %: lo que figura en el ticket de DIA suele estar **por debajo** del precio de lista que DIA informa a SEPA (por ejemplo, un snack a $ 4.095 en el ticket y $ 5.850 de lista).
- Todos los valores salen de precios publicados; no apareció ninguno por error de unidades. La cifra es grande y en parte refleja esa distancia entre lo cobrado y la lista, no solo la elección de súper.

## 2026-12-20 — La foto de la tabla la sigue leyendo Gemini, también en la app (openspec app-nativa)

Se probó leer la tabla en el teléfono (OCR de ML Kit y reglas propias) con 10 envases. Criterio: 7 con los cuatro obligatorios bien y ningún número equivocado.

| Fotos | Envases completos | Valores leídos |
|---|---|---|
| WhatsApp (960×1280) | 3 de 10 | 42 de 77 |
| Originales (3024×4032) | 3 de 10 | 37 de 77 |

Fallan los envases curvos o torcidos, donde no se logra juntar cada nombre con su número. Las reglas se ajustaron mirando esos mismos envases, así que la cifra es optimista. Se descarta el lector (copia en `datos_privados/lector_descartado/`) y la app suma solo el escáner de códigos. La medición del OCR de tickets sigue pendiente.

## 2026-12-21 — Compartir mi ahorro (openspec compartir-mi-ahorro)

La imagen de ahorro para WhatsApp pasa a decir "Ahorré $ X en <mes>" y se ofrece en dos momentos, siempre como una línea y un botón (nunca una ventana): después de un ticket cuyo ahorro llega a $ 5.000 (muestra el total del mes con ese ticket) y del día 1 al 5 del mes siguiente, arriba de Tu mes. Ambas tienen "Ahora no", que se recuerda en el teléfono.

- **Un solo mínimo:** `AHORRO_MINIMO_PARA_COMPARTIR` ($ 5.000) en `utils/tuMes.ts`, para ticket y cierre. Es un supuesto de arranque; mirarlo tras unas semanas de uso real.
- **Una sola cifra:** `ahorroDeUnMes` la leen la tarjeta del ticket, el cierre y la imagen.
- **La imagen no lleva datos personales:** solo Changuito, frase, cifra, mes y enlace; un test fija la lista. Texto al compartir: solo el enlace.
- **Costo cero:** todo se calcula en el teléfono; sin consultas a BigQuery ni pedidos nuevos a la API.
- Sin rachas, niveles, insignias ni confeti.

## 2026-12-21 — Puntos Changuito (openspec puntos-changuito)

Saldo de puntos por persona con cuenta, **apagado** (`PUNTOS_ACTIVOS`) hasta que un abogado revise los términos.

- **Qué suma:** solo tickets de súper confirmados, 1 punto por cada $ 1.000 en una marca (`PESOS_POR_PUNTO`). Los pesos que no llegan a $ 1.000 quedan acumulados por marca. Quien invita suma 20 (`PUNTOS_INVITADA`) cuando la invitada confirma su primer ticket y su cuenta nació después de la invitación. Los socios fundadores suman el doble antes de `FECHA_CIERRE_FUNDADORES` (hoy sin fecha; un test compara la de la API con la del frontend).
- **Por marca y por producto:** se guarda por marca cuántos pesos aportó cada producto y en cuántos tickets, sin el comercio. La marca sale del índice de Mismo producto en el servidor. Se normaliza sin tildes ni puntuación y se corta la razón social (S.A., S.R.L., S.A.C.I.F.I.A., LTDA...) desde donde aparezca, no solo al final: "MOLINO CAÑUELAS S.A.C.I.F.I.A. ACEITES" y "MOLINO CAÑUELAS S.A.C.I.F.I.A." son la misma marca. Medido con las 3.889 marcas del índice del 21-12: cambian 24 y no queda ninguna sin nombre.
- **Sin tope diario**, decisión de Rodrigo: una compra grande suma completa. Antigüedad máxima de un ticket: 30 días. Sin cuenta no suma.
- **Antifraude:** CUIT + comprobante cuentan una vez en toda la app (resumen irreversible), CAE de 14 dígitos no repetido y con vencimiento no anterior a la compra. Además: CUIT con dígito verificador, total mayor que cero y hasta `MAXIMO_TOTAL_TICKET` ($ 5.000.000; no es un tope diario), y los importes de las líneas (antes de descuentos) no pueden pasar del total más los descuentos más un 5 %. El doble de fundador lo decide el servidor con la fecha de alta de la cuenta, no con un registro del teléfono; el día del cierre ya no suma doble. El CAE no se valida contra ARCA: frena repetidos y datos absurdos, no un ticket falso bien armado. Revisar antes de que haya canje.
- **Pendiente legal:** vencimiento de los puntos, cierre de la app, intransferibilidad. La app no muestra vencimiento ni canje. Nombre final de los puntos: una sola constante (`NOMBRE_PUNTOS` en `api/puntos.py`).
- **Medir antes de encender:** que el lector devuelva bien el CAE con tickets reales de varias cadenas (hoy cubierto solo con tests).
- **Lo corregido a mano no infla los puntos:** la pantalla de revisión deja cambiar total y fecha. Para los puntos vale lo que leyó el ticket: el total puede bajar pero no subir, los descuentos son los leídos y entre dos fechas vale la más vieja; sin total leído no suma. Es un freno en la pantalla, no en el servidor: quien llame a la API a mano puede mandar otra cosa.

## 2026-12-22 — El resultado del ticket a pantalla completa (openspec resultado-del-ticket)

Al guardar un ticket de súper con foto, el resultado tapa la pantalla y se cierra con "Listo" o Escape.

- **Lectura de 2 segundos como máximo** (antes casi 5), con 14 líneas animadas como tope. La comparación con la zona se espera 3 segundos más; si llega después, la cifra se actualiza sin repetir el brillo.
- **Una sola celebración**, la del ahorro. Los puntos, con los puntos prendidos, se muestran con el número fijo, sin contar hacia arriba: su spec prohíbe celebrarlos.
- **Sin "Compartir mi ahorro"** en el ticket (nada de compartir sin premio). Queda en el cierre de mes de Tu mes.
- **Cada mensaje de puntos se ve en un solo lugar:** en el resultado de su gasto o, si se cerró antes de la respuesta, junto al botón de la foto.
- **Medido** (build de producción, Chrome con la CPU 6 veces más lenta): el resultado no tiene cuadros de más de 50 ms; la lectura tiene algunos de 67 a 117 ms, y el toque en "guardar" tarda unos 250 ms, igual que antes de este cambio. Falta probar en un Android de gama baja.
- **Desde el 2026-12-26, con el estilo nuevo (openspec ticket-con-estilo-nuevo):** la referencia visual es `docs/maquetas/estilo/index.html#ticket` y reemplaza en lo visual a `docs/maquetas/resultado-del-ticket.html`. Hay un solo papel para las tres etapas, que al terminar la lectura baja y queda como la parte de abajo; el papel es blanco también en modo oscuro. El súper, el total y los productos reconocidos pasaron a la fila del gasto, que se ve apenas termina la lectura; los puntos siguen saliendo solo con el resultado. Sin Motion: CSS y `element.animate`.
- **Medido el 26-12** (build de producción, Chromium con CPU 6 veces más lenta, con la placa de video y sin ella): **no cumple** el tope de 50 ms. El primer cuadro del resultado tarda de 200 a 600 ms en la pantalla anterior y de 280 a 1100 ms en la nueva, con mucha variación entre corridas. Falta medirlo en un Android de gama baja antes de decidir si se simplifica.

## 2026-12-22 — Estilo nuevo e Inicio (openspec estilo-nuevo-e-inicio)

La maqueta de referencia es `docs/maquetas/estilo/index.html`.

- **Iconos:** Lucide en vez de emojis, con un solo grosor (`Icono.tsx`). `emojis.test.ts` falla si vuelve un emoji en los archivos ya limpios; la lista de pendientes solo se achica.
- **Letra de las cifras:** Sofia Sans Extra Condensed 800, pedida solo con los caracteres que usan los precios (3,5 kB).
- **Color:** violeta pleno en vez del degradé, y lima solo para el ahorro y el descuento. Al quitar el degradé, axe pudo medir el contraste y aparecieron textos blancos ilegibles: `fondo-marca` usa el violeta de `campo` (más oscuro en modo oscuro) y los recuadros encima oscurecen en vez de aclarar.
- **Barra del celular:** Inicio, Gastos, Escanear, Fitness y Mi compra (o Comunidad, si está visible). Tarjeta pasa a Más.
- **Ficha de una promo:** crece desde la tarjeta. No compara con farmacias ni con precios no creíbles. La evidencia del descuento se ve en la ficha y ya no en la tarjeta.
- **Motion se carga aparte,** con la ficha (38,8 kB comprimido). El inicial pasó de 680,07 a 694,14 kB (198,48 a 204,17 kB comprimido).
- **Fotos que faltan:** un 404 de `/api/fotos/` es esperado (se ve un icono) y las reglas estrictas de e2e lo dejan pasar.
- **Medido** (build de producción, Chromium sin pantalla, CPU 6 veces más lenta): abrir y cerrar la ficha tiene cuadros de más de 50 ms, con y sin animación (sin animación, de 100 a 380 ms). Rodrigo decidió que siga creciendo desde la tarjeta en vez de pasar a fundido. Falta probarlo en un teléfono.
- **Fallo anterior a este cambio:** el paso 4 de `ciclo.spec.ts` no encuentra la entidad del banco en la lista, también sin este cambio.
- **Qué promos abren Inicio:** cada súper manda `destacadas`, aparte de las filas de Ofertas. Antes se ordenaban por cantidad de sucursales y Palermo abría con facturas al 25%, una valija y una impresora. Ahora va primero la compra semanal con respaldo, de a una y sin horario, por descuento, una por categoría y hasta dos por rubro. Sale del índice en memoria: sin consultas a BigQuery.
- **"Solo por la tarde":** la leyenda "PANIF X TARDE" de Día es la única condición de horario que trae SEPA (medido en seis cadenas). La API la manda como `condicion` y se ve en la tarjeta y en la ficha.

## 2026-12-22 — Gastos y Tarjetas con el estilo nuevo (openspec gastos-y-tarjetas-con-estilo-nuevo)

La maqueta de referencia es `docs/maquetas/gastos-estilo/index.html`.

- **La pila:** los rubros del mes son láminas del mismo alto que solo se corren con `transform`; la altura de la página cambia una vez por toque. Hasta 8 láminas, el súper siempre violeta y el lima reservado para el ahorro.
- **Regla de solo súper:** si el único rubro del mes es el súper, la pila se abre por categorías. Sin eso, el caso más común sería un rectángulo violeta.
- **La rueda:** tarjetas sobre un cilindro en CSS 3D. El resorte es propio (`requestAnimationFrame`) y no de Motion como decía el diseño: es un solo número el que se anima y no hacía falta bajar la librería. Con dos tarjetas se repiten, y las copias no existen para el lector de pantalla.
- **Banco de la tarjeta:** `entidad`, opcional. Se propone por el nombre y solo cuenta si se guarda. Sirve para mostrar una promo de crédito; no se mezcla con "Mis tarjetas" de las promos.
- **Pestañas:** Gastos y Tarjetas son dos direcciones (`/gastos`, `/tarjeta`). En la barra del celular, las dos marcan Gastos.
- **Emojis:** iconos Lucide por rubro. El que la persona eligió para un rubro propio se guarda como antes y se ve en "Tus rubros".
- **Accesibilidad:** el nombre de cada mes empieza por lo que se ve ("feb · febrero 2027: ...").
- **Medido** (build de producción, Chromium sin pantalla, CPU 6 veces más lenta, dos vueltas): el movimiento corre, pero hay un cuadro lento al tocar. Abrir una lámina, de 67 a 217 ms; girar la rueda, de 50 a 133 ms; cambiar de mes, hasta 50 ms. No cumple el tope de 50 ms y no se aplicó la salida del diseño (sacar el movimiento) porque la demora está en el toque y no en la animación. Falta probar en un Android barato.
- **Fallo anterior a este cambio:** el paso 4 de `ciclo.spec.ts` (Mi compra no nombra la entidad) sigue igual.

## 2026-12-22 — Fitness con el estilo nuevo (openspec fitness-con-estilo-nuevo)

La maqueta de referencia es `docs/maquetas/fitness-estilo/`.

- **La barra es el gráfico:** un disco por comida, más grande con más calorías. La última comida anotada da el color del fondo. Sin mascota queda la barra sola.
- **Ayudantes:** marioneta 2D en WebGL 2 (`marioneta.js` y sus piezas, copiados tal cual de la maqueta). Se bajan solo las del ayudante elegido; mientras tanto, sin WebGL 2 o con error, se ve el dibujo de siempre.
- **3D descartado:** se usa la marioneta sobre las ilustraciones que ya existen, así el personaje no cambia y no hace falta un motor 3D.
- **"Código" en vez de "Escanear":** adentro de Fitness, para no confundirlo con Escanear de la barra de abajo, que lee tickets.
- **Anotar se abre desde un disco** y va en una hoja común (`Hoja.tsx`), igual que el detalle de una comida y la ficha de un alimento.
- **Contraste:** el violeta de la Cena es `#7055f5`, apenas más oscuro que el de la maqueta, para que el blanco encima llegue a 4,5.
- **Sin medir:** la fluidez con la CPU frenada y en un teléfono.
- **Lo que sigue:** `fitness-progreso-y-cuidado` reemplaza el Progreso de acá y saca "Te quedan" y "Te pasaste".

## 2026-12-22 — Las calorías y el peso son datos, y Progreso nuevo (openspec fitness-progreso-y-cuidado)

- **Regla de textos:** nunca se dice cuántas calorías faltan, sobran o se pasaron, ni hay porcentaje, color o festejo por llegar a la meta. La meta se ve como dato ("2.200, tu meta"). La proteína sí puede decir "Te faltan 30 g". `frontend/src/textosDeFitness.test.ts` falla si vuelve un texto así.
- Se sacaron el consejo "Un día alto", "Te quedan…" de "¿Qué ceno?", "al revés de tu objetivo" y `frasesDeMeta`.
- **Progreso** abre con el foco de la semana, sigue con la semana (una pila por día, un disco por comida) o el mes, lo más comido, la racha y el costo. Sin línea de meta.
- **El peso está cerrado** hasta que se toca "Tu peso": cerrado no hay ningún número, ni para el lector de pantalla. El aviso de ajuste de meta va adentro.
- Quedan los gramos que sobran de hidratos, proteínas y grasas en Nutrientes ("+23 g"): la regla es sobre calorías y peso.
- Sin medir: fluidez con la CPU frenada y en un teléfono.

## 2026-12-22 — Inicio con promos destacadas (openspec inicio-con-promos-destacadas)

La maqueta de referencia es `docs/maquetas/inicio-estilo/index.html`.

- **El efecto va en pocas promos:** hasta 6 destacadas del súper elegido caen y rebotan. Las tarjetas de abajo y "Ver todo lo de…" no se mueven solas.
- **El ahorro pasa a una fila** debajo del buscador; la primera pantalla es la de la promo.
- **El recorte se hace en el teléfono** (`utils/recorte.ts`, en un Web Worker). Ante la duda, la foto va entera sobre una tarjeta blanca. En una muestra de 53 destacadas de seis zonas: 29 recortadas, sin cortes ni huecos a la vista, y 24 con tarjeta blanca, la mayoría por un cartel que llega a una esquina.
- **La bienvenida es el comienzo de la página** (`Apertura.tsx`): se retira cuando la promo quedó en su lugar, sin que la página salte.
- **"Ver todo lo de…" se abre sin transición de pantalla:** con ella, WebKit cerraba la página al entrar a las tarjetas en dos columnas.
- **Medido** con la CPU frenada 6 veces y el build de producción: bienvenida y pasar promos, sin cuadros de más de 50 ms; cambiar de súper, hasta 100 ms; abrir la ficha, hasta 133 ms. Que caigan dos en vez de tres no lo mejoró, así que caen tres.
- **Peso:** la descarga inicial creció unos 6,4 KB comprimidos, arriba de los 5 KB que pedía el cambio.
- **Sin medir:** un teléfono real y la inercia de iPhone.
- **Repaso del 29-12-2026:** en 72 destacadas de doce zonas, tres envases blancos salían mordidos y un dibujo de cámara de Jumbo y Vea pasaba por foto. Ahora un envase al que se le entró el fondo va con tarjeta blanca (`MORDIDA_MAXIMA` en `recorte.ts`), y la API saltea ese dibujo (`FOTOS_DE_RELLENO` en `fotos.py`). Lo de abajo de Inicio se pinta después de responder al toque: cambiar de súper bajó de 117 a 67 ms en el peor cuadro. Rodrigo aceptó ese número y los 6,4 KB de más peso inicial.

## 2026-12-22 — Mi compra con la búsqueda adentro (openspec mi-compra-con-buscar)

La maqueta de referencia es `docs/maquetas/compra-estilo/index.html`.

**Dónde conviene.** La regla vive en `utils/listaEnZona.ts` y la usan Inicio, Mi compra y el texto para compartir (`utils/reglasDeMiCompra.test.ts`).

- A la cadena que le falta algo se le suma lo que cuesta conseguirlo al precio más bajo de otra cadena de la zona, así faltar no abarata. El total que se muestra es solo lo que esa cadena tiene.
- Con más de 1 faltante, o más del 10 % en listas de más de 10, va después de las demás.
- Lo que no vende ninguna cadena de la zona no cuenta.
- La diferencia se mide contra la siguiente más barata con los mismos productos; con menos de 5 % se dice "casi lo mismo".

**Lo que se sacó:** armar la compra con los básicos o describiendo el hogar, la canasta básica y la canasta guardada (la del teléfono se borra sin aviso), la compra de ejemplo, "Dónde comprarla cerca" con su mapa, "Cuánto conviene comparar" y la búsqueda de Mismo producto, que quedó solo con el detalle. Las direcciones viejas sin producto llevan a `/lista?buscar=`.

**Medido y sin medir.** Con la CPU frenada 6 veces, en un navegador sin pantalla y con el build de producción, hubo cuadros de hasta 133 ms al abrir y al sumar 9, 67 ms al entrar al súper y ninguno de más de 50 al tachar. Los valores cambiaron mucho entre corridas, así que no alcanza para afirmar que no hay cuadros largos: falta un Android barato y un iPhone.

## 2026-12-23 — En la computadora, los mismos botones que en el celular

El menú de arriba mostraba siete secciones, algunas ya juntas en el celular. Ahora sale de la misma lista que la barra de abajo (`barraCelular` en `utils/secciones.ts`), con Escanear en el medio si la lectura de fotos está prendida y el resto en "Más", que en la computadora abre un panel debajo del botón. Se sacó el acceso aparte a la lista. Queda por reconciliar la spec `navegacion`, que todavía habla del menú de la computadora con todas las secciones.

## 2026-12-22 — Comunidad como red social (openspec comunidad-como-red-social)

La maqueta de referencia es `docs/maquetas/comunidad-estilo/index.html`. Sigue oculta en producción y todo es inventado, con la etiqueta "Ejemplo".

- **Red social sin comentarios ni videos propios:** el video y la conversación quedan en Instagram y TikTok. Alojarlos exige moderación y un abogado.
- **Tres solapas:** "Para vos" (solo lo que sube la gente), "Desafíos" y "Siguiendo".
- **Se sigue solo a marcas,** no a personas: el aviso útil es que hay un premio nuevo.
- **El servidor queda para después:** sin una marca no hay desafíos reales. Todo entra por `ProveedorComunidad`, en memoria; con la primera marca lo llena la API.
- **Los avisos se ven dentro de la app:** no hay notificaciones con la app cerrada y los textos no las prometen.
- **Distinto de la maqueta:** sin "Poner mi foto" (subir fotos quedó afuera) y las ofertas de una marca no dicen "cerca tuyo" (el precio es por cadena).
- **Miniaturas, caras y premios quietos son imágenes** y no SVG en la página: abrir una pantalla pasaba los 100 ms. El premio que se arma al abrir el desafío queda en la página.
- **Medido** (build de producción, Chrome en una PC con la CPU 6 veces más lenta, dos vueltas): la pared y el desplazamiento, sin cuadros de más de 33 ms. Cambiar de solapa, hasta 83 ms la primera vez. Abrir video o perfil, hasta 67 ms; abrir un desafío, 150 ms la primera vez y 67 la segunda; volver, hasta 117 ms. No cumple del todo el tope de 50 ms en listas ni el de 100 ms al abrir. Falta un teléfono real y Safari en un iPhone.

## 2026-12-24 — Las marcas de Comunidad (openspec comunidad-con-marcas-reales)

La regla de marca está en `api/marcas.py` y la usan Comunidad y los puntos. La clave es la marca normalizada sin espacios ("LAY S" y "LAYS" son la misma). Lo que la regla no puede saber está a mano en `api/datos/marcas.json`: lo que no es marca, uniones, líneas de cadena (Carrefour con Bulnez, Changomás, y Jumbo con Cuisine & Co y las "MP"), nombres que son de dos empresas y se separan por código de barras (Sancor y su fórmula infantil, Chacabuco y su vino, Top Line chicles y pinturas), excepciones, nombres y el producto principal de algunas. No se une por parecido de texto. Cuando exista el panel de marcas, cada empresa corrige lo suyo (nombre, foto, productos) por encima de esta lista.

Se muestran las marcas con al menos 2 productos y alguno en 3 cadenas. Sobre los datos del 2026-12-23: 51.440 productos, 3.832 marcas escritas distinto y **2.359 marcas** en la lista, con 38.050 productos. 1.894 tienen rubro; las otras 465 ("No alimentario" y "Otros") solo se encuentran buscando. SEPA no tiene una categoría de congelados: ese rubro va a mano (6 marcas).

No se puede pedir un desafío si la cuarta parte o más de los productos de la marca son cerveza, vino y licores o alimentos para bebé, ni a las que están en `sin_pedido`.

El pedido de desafío va aparte de las señales: es un botón que la persona toca para que se cuente, sin identificador que la siga, y tiene su propio interruptor (`PEDIDOS_ACTIVOS`). Medido con esos datos: el listado pesa 40 KB comprimido, las ofertas de todas las marcas en Almagro tardan 150 ms (492 marcas con ofertas) y la memoria sube unos 12 MB con las 64 zonas llenas.

Pantallas (mismo change). La demostración con datos inventados quedó aparte, en `/comunidad/demo`, con su propio interruptor (`COMUNIDAD_DEMO`) que la imagen de producción no prende y que no se compila. Las fotos se recortan en el teléfono; si un recorte no es confiable (un envase blanco sobre blanco), va la foto entera. La primera descarga no creció (214,6 KB comprimidos contra 216,9 KB antes).

Tono (25-12): Rodrigo pidió Comunidad menos animada que Fitness (un 5 de 10 contra un 10). Colores de envase apagados, sin reflector, rebotes, fotos inclinadas ni borde de calcomanía. La maqueta `marcas.html` quedó más viva que la app.

Medido y pendiente: al bajar 240 marcas no hay cuadros de más de 50 ms sin frenar la CPU; frenada 4 o 6 veces en el Chromium sin pantalla sí los hay, con mediciones que varían mucho entre corridas y el tiempo en el dibujado, no en JavaScript. Falta medirlo en un teléfono de gama baja antes de prender (tarea 5.2).

## 2026-12-25 — Terminar la compra (openspec terminar-la-compra)

La maqueta de referencia es `docs/maquetas/compra-estilo/index.html`.

**La barra nueva.** Inicio, Gastos, Mi compra, Fitness y Comunidad (o Escanear, o Tarjetas, según lo que esté prendido). Mi compra va en el medio porque es lo que se usa: estando ahí, el botón dicta, y mantenerlo apretado dicta desde cualquier pantalla. Con la lista armada hay un solo botón, "Terminar la compra", con tres salidas: "La retiro", "Me la traen" y "Voy yo". Contado en el recorrido automático: 3 toques hasta la web del súper y 1 para dejar la compra guardada.

**El retiro se confirma simulando, no se supone.** La web del súper solo dice que hay retiro si se simula con la dirección del punto. Se prueban hasta 8 puntos, de cerca a lejos y a no más de 10 km: en Almagro, Día recién lo confirma en el quinto. El precio es la suma por producto (así cobra Día) más la franja más barata (así cobran Carrefour y ChangoMás). Si no contesta en 6 s, esa salida no se ofrece y el carrito se arma igual. Probado el 25-12 contra las webs, entre 0,5 y 3,5 s:

| Zona | Súper | Envío | Retiro |
|---|---|---|---|
| Almagro | Día | $4.999 | $799, a 0,5 km |
| Almagro | ChangoMás | $3.999 | $1.000, a 8,9 km |
| Almagro | Carrefour | $3.990 | no |
| Mar del Plata | Carrefour | $3.990 | $0 |
| Mar del Plata | Día | no | $799 |
| Jujuy | Comodín | $6.000 | $0 |
| Tres Isletas (Chaco) | ninguno | no | no |

**El total es estimado y lo dice.** La app no ve el pago: pregunta "¿Ya pagaste?", guarda el gasto con la marca "estimado" y deja corregirlo. Si después se carga el ticket de esa compra, pregunta si es la misma para no contarla dos veces.

**Qué es "parecido" para bajar el total.** `api/parecidos.py`: misma categoría y unidad, tamaño a no más de 10 %, el mismo tipo de producto y las mismas palabras que lo cambian (light, sin TACC, sabor, talle). Si no se puede saber qué es, no se propone nada: prefiere callarse. Se propone desde $200 y 5 % de ahorro, hasta 5 cambios, y lo que se destilda no se vuelve a proponer. Sale del índice en memoria, sin consultas. Revisado a mano en tandas de 100 con datos reales, alrededor de 97 quedaban bien; las últimas palabras agregadas no se volvieron a muestrear.

**Sin probar:** en un teléfono real (en Safari, dictar desde "mantener apretado" puede pedir un toque) y el carrito en Carrefour con una sesión ya iniciada.

## 2026-12-26 — Ofertas en una pantalla, por sucursal (openspec ofertas-en-una-pantalla)

La maqueta de referencia es `docs/maquetas/ofertas-estilo/index.html`. Manda en el aspecto; en los datos, la especificación.

**Las ofertas son de una sucursal, no de "lo que hay cerca".** La página de un súper juntaba las sucursales a 3 km y le asignaba cada promo a una sola bandera, la más cercana: se mostraban cientos de ofertas que en el local de la esquina podían no estar. Ahora se elige el súper y se ve lo de su sucursal más cercana, con la dirección al lado y el mapa para cambiarla. Las cantidades bajan (en Almagro, el Express más cercano tenía 71) y son las que hay. "Todos" es la sucursal más cercana de cada súper que no es mayorista, con cada producto una sola vez al menor precio.

**Un pedido aparte, `POST /api/promos/sucursales`.** Va por POST para que los productos de la persona no viajen en la dirección. Sale del índice en memoria, sin consultas. Medido el 26-12 con datos reales: Almagro 12,7 KB comprimidos y 120-145 ms; Mar del Plata 4,2 KB y 25 ms; Tandil 4,2 KB y 35 ms. Los códigos de sucursal suman 166 KB de memoria. Los pedidos de antes siguen, para la computadora y las versiones ya abiertas.

**La letra de cartel ahora trae mayúsculas** (`index.html`): antes solo tenía cifras, y los títulos de góndola y los productos sin foto salían mezclados con otra letra.

**Sin fundido entre pantallas al entrar o salir de Ofertas.** En el WebKit de las pruebas (Playwright en Windows), el fundido (View Transitions) con los estantes en pantalla cerraba la página: 6 de 6 veces al entrar desde Inicio y al volver con "atrás" desde Gastos. No se llegó a un estilo culpable: solo dejaba de pasar sin la cabecera entera o sin las góndolas. Queda sin probar en un iPhone real. El mismo WebKit también se cierra pasando de Inicio a Gastos por la barra, y eso ya pasaba antes de este change.

**Fluidez.** Medido el 26-12 con el build de producción y la CPU frenada 6 veces: bajar va a 17 ms de mediana y 28-30 de p95 (una lista lisa, 17 y 19-21); cambiar de súper tarda 300-360 ms y abrir el mapa 725-840 ms. Falta un Android barato de verdad.

## 2026-12-26 — El detalle de un producto (openspec detalle-de-producto)

- **La oferta pasó a ser el precio grande.** Antes el titular seguía diciendo el precio de lista y la oferta iba en una línea aparte: en la misma pantalla había dos "más barato". Vale solo la que ya ganaba ahí (vigente, cerca, de un súper y sin llevar más de una); al lado van el de lista tachado, la sucursal, la distancia y hasta cuándo. Las demás, también las de compra múltiple y las de mayoristas, quedan plegadas.
- **Las cadenas se agrupan por precio, sin importar la empresa.** "Disco y Jumbo $ 4.500" no oculta nada porque cobran lo mismo. Sigue sin juntarse un precio creíble con uno que no lo es, fechas distintas, ni un súper con una farmacia o una tienda online.
- **Una sola comparación.** La tira de puntos, las cuatro cifras y el rango del país se reemplazan por una lista donde la barra es cuánto más se paga contra el precio de arriba; la barra más larga vale al menos el 35% de ese precio, para que un 2% se vea como un 2%.
- **Medido** (build local, Chromium a 390 px con la CPU frenada 6 veces): el precio se ve a los 0,85–1,35 s de abrir; "Sumar a mi compra" responde en 52 ms y el vuelo no tiene cuadros largos (p95 17 ms). La portada ya no descarga la pantalla: se carga al abrirla (26 kB, 9,5 kB comprimidos).
- **Nombres de SEPA.** En 20 productos de rubros distintos y tres zonas nada se corta. Se leen mal por la fuente, no por la pantalla: "Pañal xxg ultrasoft hiper, babysec, 30 cu", "Vino Callia esperado syrah malb", "Shampoo Dove ritual de reparac", "Helado Exquisita chocolate x55g sob-550-gr.". La foto de ese vino no es la botella sino un logo de Open Food Facts o del catálogo.

## 2026-12-26 — Cuentas compartidas con el estilo nuevo (openspec cuentas-compartidas-con-estilo-nuevo)

- **Un gasto especial se crea con una persona: quien lo crea.** Pedir los nombres de todos antes de tener el link frenaba justo en el paso que hay que hacer rápido, y esos nombres los escribe mejor cada uno. Con una sola persona no hay saldos ni columnas: hay dos botones, anotar y mandar el link.
- **Quien llega tarde elige cómo entra.** Si ya hay gastos repartidos entre todos, se le dice cuántos son y cuánto le toca, y elige "Entrar en los gastos que ya hay" o "Solo en los que vengan". Nunca se lo suma a un gasto partido entre algunos, ni a nada de un gasto especial terminado.
- **Turquesa y celeste se ven distintos sobre el cielo.** El fondo de la respuesta es celeste y esos dos tonos de persona se perdían: ahí el celeste pasa a azul noche y el turquesa a verde oscuro.
- **Medido** (29-12, Chromium de Android emulado con la CPU frenada 6 veces, dos corridas): al tocar "Ya pagué" las columnas van a 17 ms de mediana y 17-33 de p95, con un cuadro peor de 83-150 ms; al tocar "Sumarme" la ventana va a 17 ms de mediana y 17-50 de p95, con un cuadro peor de 33-100 ms. Los números cambian con lo que esté haciendo la PC; falta un Android barato de verdad.

## 2026-12-28 — Tu mes con un solo calendario (openspec tu-mes-con-calendario)

**El ahorro va primero.** Antes la pantalla abría con lo que te quedaba del presupuesto y el ahorro venía después. Lo que solo Changuito puede decir es cuánto te ahorraste; lo que gastaste lo sabe cualquier app de gastos. Por eso la cifra grande es el ahorro del mes, con lo que sale de la góndola, del banco y de la zona, y el presupuesto queda debajo, en una frase.

**Se sacó el gráfico acumulado.** La curva de gasto del mes contra el presupuesto decía lo mismo que "te quedan $X" y la barra, y pedía leer dos líneas para saberlo. En su lugar hay un solo calendario: cuánto se compró cada día y qué pasa ese día (promos del banco, cierre y vencimiento de la tarjeta, gastos fijos, reintegros). Con él se fueron las frases del mes y "lo que más comprás".

**El cálculo del ahorro no cambió.**

**Medido** (build local, Chromium a 390 px con la CPU frenada 6 veces, cinco corridas): abrir el menú "Más" tarda 0,20-0,30 s y entrar a Tu mes 0,36-0,43 s. La portada no descarga Tu mes; su archivo principal creció 1,5 kB (0,5 kB comprimidos).

## 2026-12-29 — Sumar desde la búsqueda, sin trabarse (openspec mi-compra-con-buscar, tarea 6.3)

Con la búsqueda abierta, el changuito de atrás seguía armando y animando cada producto sumado, sin que nadie lo viera. Ahora espera: lo nuevo cae al volver. Además los tamaños y la fecha de hoy armaban su formateador en cada llamada; ahora se arman una vez.

**Medido** (390 px, CPU frenada 6 veces, ocho corridas intercaladas con la versión anterior en esta PC): al sumar 9 productos la mediana de cuadros de más de 50 ms baja de 5,5 a 2, con picos de unos 100 ms. No llega a cero: la tarea queda sin tildar. Las medidas cambian mucho con lo que esté haciendo la PC; falta un Android barato de verdad.

**Para medir:** los toques se hacen dentro de la página. Buscando los botones con Playwright durante la medición, el propio buscador aparecía como cuadros largos.

## 2026-12-29 — Fluidez de Mi compra y de Comunidad (openspec mi-compra-con-buscar 6.3 y comunidad-con-marcas-reales 5.2)

- **Las marcas entran de a 8, no de a 40** (`TANDA` en `orden.ts`), y se piden con más anticipación. Cuarenta tarjetas juntas trababan el dibujo.
- **Lo que no es respuesta directa al dedo va en `startTransition`:** los precios que llegan, los productos que se suman juntos, abrir "Terminar la compra" y entrar al súper. En la hoja, el dibujo y el foco caían en el mismo cuadro. El súper sube arriba antes de dibujarse (`useLayoutEffect`); si no, se veía un instante a la altura de la lista.
- **Medido** (375 px, CPU frenada 6 veces, dos corridas por versión, con placa de video; peor cuadro antes → después): bajar 160-200 marcas, 383 → 100 ms; sumar 9 juntos, 167 → 100; abrir "Terminar la compra", 183 → menos de 50; entrar al súper, 100 → 67; tachar y volver a la lista, sin cuadros de más de 50. Sumar 9 de a uno, ya con el arreglo: 67-100. Abrir la pantalla con 9 productos: 266 → 167, durante la carga.
- **El límite de 50 ms no se cumple del todo:** quedan cuadros sueltos de 67 a 100. Rodrigo aceptó ese límite el 29-12. Falta un Android barato de verdad.

## 2026-12-29 — Envío y retiro contra los sitios, y nombres (openspec terminar-la-compra 1.2 y abreviaturas-de-sepa 5.1)

Con leche, fideos, yerba y aceite en carritos anónimos. "Sitio" es el total que calcula el carrito del súper con esa entrega elegida.

| Zona | Súper | Envío app | Envío sitio | Retiro app |
|---|---|---|---|---|
| Almagro | Día | $4.999 | $4.999 | $799, a 0,1 km |
| Almagro | ChangoMás | $3.999 | $3.999 | $1.000, a 8,9 km |
| Almagro | Carrefour | $3.990 | $3.990 | no |
| Mar del Plata | Día | no | no | $799 |
| Mar del Plata | Carrefour | $3.990 | $3.990 | $0 |
| Mar del Plata | ChangoMás | no | no | no |
| Jujuy | Carrefour | no | no | $0, a 1,5 km |
| Jujuy | Día | no | no | no |

- **Sin confirmar:** el total del retiro en el carrito. Los sitios contestaron "acceso bloqueado" (CHK003) y no se insistió.
- **Carrefour sí ofrece retiro en Almagro** (Market Soler, 2,3 km, gratis), y la app dice que no: prueba los 8 puntos más cercanos, los más cercanos son Express sin retiro y cada local viene repetido. Ese era el 74 de la lista.
- **El link de Carrefour ahora rebota a la portada y pide iniciar sesión.** El carrito anónimo queda cargado (4 productos).
- **Un solo producto sin entrega saca la salida entera:** en Jujuy, ChangoMás y Comodín entregan algunos de los cuatro y no los otros. Es la regla actual.
- **Toledo** tenía su tienda online caída.
- **Nombres:** en Inicio, Ofertas, la página de cada súper, la búsqueda y el detalle, 1.976 descripciones y ninguna con dos nombres. "Avisame" desde Ofertas guarda la descripción cruda: 48 de 144 ofertas con código se ven abreviadas en los avisos ("JAB LIQ CONC FRESCUR").

**Arreglado el mismo día:** se piden 100 puntos en lugar de 30, cada lugar se prueba una vez y los Express van al final (Almagro ahora da Market Soler, 2,3 km, $0, en 2,8 s); la pantalla avisa que Carrefour pide iniciar sesión; "Avisame" y los productos de un ticket nuevo guardan el nombre desplegado. Lo guardado antes en el teléfono conserva el nombre viejo.

## 2026-12-29 — El ícono del iPhone ofrece la cuenta de prueba

El ícono de la pantalla de inicio guarda aparte de Safari, así que arrancaba vacío y sin saber que ese teléfono prueba las cuentas. Con la prueba prendida, la página enlaza `manifest-prueba.webmanifest`, que abre con `#probar-cuentas`. A los demás no les cambia nada.

- **Probado con el motor de Safari y una cuenta en memoria:** gastos, lista, comidas y peso pasan de Safari al ícono al entrar.
- **No viajan:** los consumos y las tarjetas de crédito (decisión de tarjeta-de-credito), ni la zona.
- **Sin confirmar:** que Google deje entrar desde el ícono en un iPhone real. Si no, la salida es servir la entrada desde nuestro dominio y usar redirección.
- **La cuenta solo anda en `precios-sepa-api-803135877045.us-central1.run.app`**, el dominio autorizado en Firebase. La otra dirección de Cloud Run guarda aparte.

## 2026-12-29 — Cambiar un producto es lo primero de su ficha

Uso real: "fideos" anota una marca cualquiera, y "sprite" se entendió "spray". Corregirlo es
de todos los días, y "Cambiar por otro" quedaba debajo de todos los precios y abría otra hoja.
Ahora la ficha de lo que está en la lista empieza por un campo que busca mientras se escribe
(o se dicta) y otras marcas con foto; tocar una reemplaza, cierra y ofrece "Deshacer". Los
precios por súper quedan debajo.

- Las opciones salen de lo pedido y no de la categoría: la de "spray" es "Higiene personal" y
  ofrecía acondicionadores y protectores diarios. La categoría queda para lo que se sumó sin pedirlo.
- Si se buscó y lo elegido es de otra categoría, lo pedido pasa a ser lo buscado: si no, la
  Sprite quedaba bajo el rótulo "Spray".

## 2027-01-01 — El buscador entiende cómo busca la gente, y Coto se ve aunque no publique

Uso real, parado en un Coto: "tapas de empanada la salteña" daba cero y el súper no estaba en
ninguna fila.

- El buscador exigía cada palabra, hasta el "de" que la etiqueta no dice. Ahora las que solo unen
  no se exigen, una letra de más o de menos se perdona, "cocacola" se separa y "dentífrico" es
  crema dental. Si hay pocos, al final van los que tienen casi todas las palabras, con título propio.
- La pantalla pedía 20 y cortaba ahí. Ahora pide hasta 150 y muestra de a 30, que es también de a
  cuánto cotiza. El resto de los usos sigue con 20.
- Dictar y pegar una lista NO usan parecidos ni correcciones: ahí se elige solo, y es mejor decir
  "no encontramos" que anotar otra cosa. "Medio kilo de queso" dictado ya no se parte en dos.
- Los productos por defecto del dictado se compararon antes y después sobre los precios del 30/12:
  cambia uno de la lista (jabón en polvo).
- Un súper de la zona que dejó de publicar aparece igual, al final de las filas y en "¿Dónde la
  comprás?", diciendo desde cuándo. No se muestran sus precios viejos: el tope sigue en 7 días.

## 2027-01-01 — 55 días, mayores de 18 y repetir la compra sin ticket

- La web decía que Google conserva la foto "un tiempo limitado" y la ficha de Play, que "no se
  guarda". Son hasta 55 días (página de abuso de la API de Gemini), y se dice igual en los dos lados.
- Los términos de la API (23/3/2026) piden que la app no esté dirigida a menores de 18 ni sea
  probable que la usen. Se confirma en el mismo botón que manda la foto o el texto, una vez por
  teléfono, sin pantalla aparte. En Play el público va en 18 o más.
- "Repetir la última compra" salía solo de Gastos: terminar sin guardar o ir a escanear el ticket
  no dejaba nada que repetir. Ahora la app recuerda lo tachado en la última, en el teléfono. De un
  ticket leído se siguen pidiendo 5 reconocidos; de una terminada desde la app alcanza con 2.

## 2027-01-01 — La barra con Ticket al medio

Pedido de Rodrigo, que la usa a diario en el iPhone. La barra pasa a Inicio, Mi compra, Ticket, Gastos y Fitness.

- **Tarjetas** estaba tres veces: pestaña de Gastos, barra y Más. Queda solo la pestaña. Su próximo cierre se sigue viendo en Tu mes.
- **Ticket** está aunque la lectura de fotos siga apagada (decisión de Rodrigo: se prende esta semana). Hasta entonces abre la carga a mano, que dice que la foto llega pronto.
- **Dictar** sigue en el centro al estar en Mi compra. Desde otra pantalla, se mantiene apretado "Mi compra".
- **Comunidad**, cuando se prenda, se abre desde Más, con su punto de novedades también en ese botón.
- **Inicio y Mi compra** no se juntan: una contesta qué conviene hoy y la otra es la lista que se usa en el súper.
- **La prueba de cuentas desde el ícono:** el ícono del iPhone guarda aparte de Safari, y agregarlo de nuevo perdía lo cargado. Cinco toques en "Tu cuenta y tu hogar", en Privacidad, la ofrecen ahí mismo. Entrar sigue limitado en la API a las cuentas permitidas.

## 2027-01-01 — Los últimos precios de un súper que falta

Coto dejó de venir en SEPA el 20/12. Con el tope de 7 días salía del sitio entero; decir solo "no
publica" no le sirve a quien está parado en un Coto. Reemplaza el "no se muestran sus precios
viejos" de la entrada "El buscador entiende cómo busca la gente" (openspec
ultimo-precio-de-un-super-ausente).

- Sus últimos precios se ven hasta 60 días (`dias_maximos_aviso_ausente`, antes 30), siempre con la
  fecha, solo si tiene sucursal en la zona, y se van solos cuando vuelve.
- Un precio viejo no compite. Por eso no entra al índice de Mismo producto: vive aparte
  (`api/precios_viejos.py`), así nada de lo que compara puede leerlo, ni por error. El diseño
  proponía una clave dentro de cada producto; se cambió por esto.
- El origen es el ZIP de respaldo: la ingesta sube una sola vez las filas de quien falta a
  `sepa.productos_de_ausentes` (trabajo de carga, sin cuota) y dos modelos incrementales las
  calculan con las reglas de siempre (macros compartidas).
- De sus ofertas solo se muestran las que traen en la leyenda una fecha de fin que no pasó.
- Costo en la API, medido el 01/01 con Coto (14.799 productos, 1.063 ofertas): 22 MB de memoria,
  36 MB de pico y 1,1 s de armado, en el primer pedido que los necesita y solo mientras alguien
  falta. El arranque sin ausentes no cambia. Ninguna visita consulta BigQuery. La medición arma los
  datos en memoria desde el ZIP. Leer las dos tablas suma unos 5 s en ese primer pedido (Storage, sin
  cuota).
- Cargado el 01/01: 1.083.620 filas, 14.799 productos de 120 sucursales; precios mínimo, mediano y
  máximo iguales al ZIP en los 14.799. Quedan 745 ofertas (314 no vencidas, en 30 sucursales).
- Los modelos son `merge` sin clave (solo inserta): BigQuery no admite `append` y las pruebas
  unitarias no lo detectan. Cada corrida de dbt vuelve a leer la tabla de origen, unos 0,17 GiB,
  aunque no haya nada nuevo.

## 2027-01-01 — Fotos sin manos: ceros del código y fuera Open Food Facts

Las fotos con la mano de alguien eran un error nuestro: SEPA rellena con ceros los códigos de 8
dígitos y los catálogos los publican sin ellos, así que caíamos en Open Food Facts (openspec
fotos-sin-fallas).

- El código se busca sin los ceros y, si no está, como vino; se compara sin contarlos. Sirve para
  las fotos y para el carrito. La forma de 12 dígitos no encontró ninguno de 54 y no se usa.
- Open Food Facts deja de dar fotos (sigue en nutrición) y Vea, que repetía las de Jumbo.
- `FOTOS_APAGADAS` apaga las fotos de una cadena sin tocar el código.
- Medido con 330 productos reales: 17 se pesan (sin foto hasta las genéricas); de 313 envasados,
  307 con foto de catálogo (98 %) y 6 con ícono. De 11 que usaban Open Food Facts, 10 tienen ahora
  la de catálogo. En las 307 no hay manos ni mesas.
- El permiso de las fotos de catálogo sigue pendiente, con el abogado.

## 2027-01-01 — Aviso de promo bancaria: pywebpush y memoria

- El envío usa `pywebpush==2.5.0` (cifrado y firma de Web Push). Se importa recién al mandar: el
  arranque de la API no lo carga.
- Medido en la notebook (Windows, memoria en uso del proceso, 200 envíos simulados): unos 92 MB
  antes del primer envío y 106 MB después, 14 MB más. Falta medirlo en Cloud Run con la función
  prendida, antes de abrirla a todos.

## 2027-01-01 — Entrar desde el ícono del iPhone: redirección

Desde el ícono, "Continuar con Google" quedaba en gris para siempre: Firebase abre la ventana con un
enlace y la promesa nunca termina. Reemplaza el "Siempre con ventana emergente" de las cuentas.

- Solo en iOS con la app abierta desde el ícono (`navigator.standalone`) se entra con
  `signInWithRedirect`. En el resto sigue la ventana.
- Ahí `authDomain` es nuestro dominio, y la API reenvía `/__/auth/*` y `/__/firebase/init.json` al
  `firebaseapp.com` del proyecto (opción 3 de la guía de Firebase). Destino fijo, sin cookies ni
  `Authorization`, con límite de tamaño y de tiempo.
- Cada dominio del sitio tiene que figurar en el cliente OAuth web como URI de redireccionamiento:
  `https://<dominio>/__/auth/handler`. Sin eso Google responde `redirect_uri_mismatch`.
- `init.json` hoy da 404 en el origen (el proyecto no publicó nada en Firebase Hosting); la ventana
  emergente anda igual así.

## 2027-01-01 — Aviso de promo bancaria: la regla y la prueba en el iPhone

- **Qué se avisa:** entre las promos de los próximos 7 días de los bancos y súper marcados, la de mayor
  porcentaje; a igual porcentaje, la de mayor tope (sin tope informado cuenta como el mayor) y después
  la que llega antes. Quedan afuera las que valen solo online, solo en algunos rubros o para un
  segmento que no se marcó.
- **Como mucho uno cada 6 días**, y el día de la promo a las 9 (hora argentina), con otra pasada a las 9:30.
- **31 días:** una promo revisada hace más que eso no se avisa.
- **Publicado en modo prueba** (`AVISOS_PROMOS=prueba`, rev 00204-huv). La tarea de Cloud Scheduler
  nació pausada; pausada no se puede disparar a mano.
- **Prueba en el iPhone (iOS, desde el ícono):** un envío a mano llegó y al tocarlo abrió la promo.
- **Memoria en Cloud Run:** 563 MB de 1 GiB (55 %) antes y después de ese envío, sin avisos de
  "Memory limit". Es un solo envío: mirarla de nuevo antes de abrirlo a todos.

## Fotos genéricas de lo que se vende suelto (01-01-2027, openspec fotos-sin-fallas)

- **62 imágenes propias** (Google Flow, aprobadas por Rodrigo), en `api/datos/fotos_genericas/` a 160 y
  480 px. Las prepara `scripts/preparar_fotos_genericas.cjs`, que recorta el margen blanco.
- **Las reglas** están en `api/datos/fotos_genericas.json`. No se compara con la versión fonética del
  buscador: dejaba afuera zanahoria y cebolla. Se compara la palabra entera del nombre que se muestra.
- **Ante la duda, ícono:** uva negra, cebolla morada, manzana verde, tomate cherry y perita, lechuga
  francesa o capuchina, bifes, lomo, peceto y los demás cortes sin imagen propia.
- **Cobertura:** revisados a mano los nombres que devuelve el buscador para cada alimento; de 1.028
  productos que se pesan, 468 reciben foto. Son nombres de Mismo producto, no de todo el índice: lo que
  solo está en las promos no se revisó.

## 2027-01-01 — La pantalla del súper que falta: sucursal sin ofertas y qué se ve primero

- En Palermo la Coto más cercana no informó ofertas y la de al lado tenía 130. Se sigue abriendo la más
  cercana; en lugar de "0 ofertas" se dice y se ofrece la más cercana que sí tiene.
- "A precio de lista" empezaba por algodón y desmaquillante. Ahora van primero los básicos de Mi compra
  (leche, yerba, aceite, fideos, arroz, azúcar y pan adelante), uno por cada uno.
- La búsqueda dentro de ese súper ordenaba por cantidad de súper y nombre: "leche" mostraba dulce de
  leche primero. Ahora va primero lo que es lo buscado (la categoría empieza con la palabra), las
  ofertas adelantan dentro de cada grupo y el resto sigue el orden del buscador del sitio.

## 2027-01-02 — El botón del medio es siempre Ticket

Reemplaza a "El botón central dice Anotar mientras no se lean fotos" (`arreglos-del-consejo`).

- **En todas las pantallas**, también en Mi compra, el botón del medio dice "Ticket" y abre la carga
  del ticket, en el celular y en la computadora.
- **El dictado de Mi compra** pasa a un micrófono en la fila de "¿Qué más falta?", al lado del de
  escanear. Si el teléfono no puede dictar, no se muestra.
- **Mantener apretado "Mi compra"** en la barra sigue dictando desde cualquier pantalla.

## 2027-01-02 — El buscador de Inicio abre la búsqueda, no es un campo

- En el teléfono el campo de Inicio no mostraba nada hasta apretar "buscar" en el teclado y parecía roto,
  al lado del de cada súper, que filtra mientras se escribe.
- Ahora es un botón que abre la búsqueda de Mi compra. `flushSync` para que el campo tome el foco en el
  mismo toque (en iPhone es lo que abre el teclado); requiere `RouterProvider` de `react-router/dom`.
