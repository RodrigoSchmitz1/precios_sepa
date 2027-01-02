# datos-del-dia Specification

## Purpose

Que el sitio no publique un mercado incompleto como si estuviera completo:
cuando la fuente llega sin una cadena, se usa su último precio reciente, se dice
de qué fecha es y no se toca la historia.

## Requirements

### Requirement: La historia guarda lo que publicó SEPA
Los históricos (`historico_quien_gana`, `historico_precios_cadena_categoria`) y
el índice de inflación SHALL NOT incluir precios arrastrados.

#### Scenario: Histórico del 11-11
- **GIVEN** Cencosud falta el 2026-11-11 y su precio se arrastra en Mismo producto
- **WHEN** se lee `historico_quien_gana` del 2026-11-11
- **THEN** tiene 11 cadenas, sin Jumbo, Disco ni Vea

### Requirement: Se guarda una copia del ZIP de SEPA de cada día
La ingesta SHALL guardar el ZIP de SEPA que descarga cada día en una carpeta de respaldo de la PC de ingesta, fuera del repositorio, con la fecha de los datos en el nombre. SHALL conservar los últimos 60 días (el ZIP pesa unos 305 MB) y borrar solo los más viejos. Si en el disco quedan menos de 10 GB libres, SHALL avisarlo en el registro de la ingesta y SHALL NOT guardar la copia de ese día, sin cortar la carga de datos. Una falla al copiar SHALL NOT cortar la carga.

#### Scenario: Un día normal
- **GIVEN** la ingesta descarga el ZIP del 2026-12-02
- **WHEN** termina de extraer los comercios
- **THEN** en la carpeta de respaldo queda `sepa_2026-12-02.zip` y se borran solo las copias de más de 60 días

#### Scenario: Disco casi lleno
- **GIVEN** quedan 8 GB libres en el disco
- **WHEN** la ingesta termina de extraer los comercios
- **THEN** el registro avisa que no se guardó la copia por falta de espacio y la carga del día sigue

#### Scenario: Recuperar un día perdido
- **GIVEN** BigQuery perdió el crudo del 2026-12-02 y SEPA ya no lo publica
- **WHEN** se busca en la carpeta de respaldo
- **THEN** está `sepa_2026-12-02.zip`, con los mismos archivos que publicó SEPA ese día

### Requirement: Una cadena que falta sigue con su último precio hasta el tope
Si una cadena que tenía precios en alguno de los 7 días anteriores falta en el último día, los precios del último día SHALL incluir sus precios de la fecha más reciente en que los tuvo, cada uno con esa fecha como `fecha_precio`. El tope de días SHALL vivir en un solo lugar, que leen dbt, la API y los textos.

#### Scenario: Cencosud falta el 11-11
- **GIVEN** Jumbo, Disco y Vea tienen precios el 2026-11-10 y no el 2026-11-11
- **WHEN** se arman los precios del 2026-11-11
- **THEN** Jumbo, Disco y Vea aparecen con sus precios del 2026-11-10 y `fecha_precio` 2026-11-10, y las demás cadenas con `fecha_precio` 2026-11-11

#### Scenario: Cuatro días sin la cadena
- **GIVEN** Coto tuvo precios por última vez el 2026-12-19
- **WHEN** se arman los precios del 2026-12-23
- **THEN** Coto aparece con `fecha_precio` 2026-12-19

#### Scenario: Más de 7 días sin la cadena
- **GIVEN** una cadena tuvo precios por última vez el 2026-11-03
- **WHEN** se arman los precios del 2026-11-11
- **THEN** esa cadena no aparece

### Requirement: El sitio avisa las cadenas que quedaron fuera
Cuando una cadena pasó el tope de días, Mismo producto, Más barato y la portada SHALL mostrar un aviso que la nombra, dice que no está en la comparación y da la fecha de su último precio en formato argentino, sin mostrar ese precio. Mientras las cadenas que faltan estén dentro del tope, SHALL NOT mostrarse un aviso general.

#### Scenario: Cadena arrastrada dentro del tope
- **GIVEN** Coto se muestra con precios de 4 días antes
- **WHEN** el usuario abre la portada o Más barato
- **THEN** no ve un aviso, y en el detalle de un producto la fila de Coto dice "precio del 19/12"

#### Scenario: Coto pasó el tope
- **GIVEN** el último día es el 2026-12-27 y Coto tuvo precios por última vez el 2026-12-19
- **WHEN** el usuario abre la portada
- **THEN** lee "Sin Coto en la comparación: su último precio en SEPA es del 19/12."

#### Scenario: Día completo
- **GIVEN** todas las cadenas tienen precios del último día
- **WHEN** el usuario abre cualquier página
- **THEN** no ve ningún aviso de cadenas faltantes

### Requirement: Un precio más viejo que el tope rompe el pipeline
El pipeline SHALL fallar si algún precio publicado como del último día tiene un `fecha_precio` más viejo que el tope.

#### Scenario: Arrastre de 8 días
- **GIVEN** el mart tiene una fila con `fecha_precio` 8 días antes que `fecha_datos`
- **WHEN** corre `dbt test`
- **THEN** el test falla y el workflow queda en rojo

### Requirement: Las cadenas que pasaron el tope quedan registradas
El pipeline SHALL registrar cada cadena de SEPA, de supermercado o farmacia, cuyo último precio es más viejo que el tope respecto del último día, con la fecha de ese precio y la fecha en que se detectó. La fecha de detección SHALL NOT cambiar mientras dure la misma ausencia. Los mayoristas y las tiendas online SHALL NOT registrarse. Una cadena sin precios hace más de 30 días SHALL dejar de anunciarse.

#### Scenario: Primera detección
- **GIVEN** Coto tuvo precios por última vez el 2026-12-19
- **WHEN** corre el pipeline con el 2026-12-27 como último día
- **THEN** Coto queda registrada con último precio 2026-12-19 y detectada el 2026-12-27

#### Scenario: Sigue ausente
- **GIVEN** esa ausencia ya está registrada
- **WHEN** corre el pipeline con el 2026-12-28
- **THEN** Coto sigue como ausente y detectada el 2026-12-27

#### Scenario: Vuelve
- **WHEN** Coto vuelve a tener precios el último día
- **THEN** el sitio deja de anunciarla

#### Scenario: Falta hace más de 30 días
- **GIVEN** una cadena tuvo precios por última vez 31 días antes del último día
- **WHEN** el usuario abre cualquier página
- **THEN** el aviso no la nombra

### Requirement: Una ausencia rompe el pipeline una sola vez al pasar el tope
`dbt test` SHALL fallar cuando se detecta por primera vez que una cadena de informe diario pasó el tope, aunque haya faltado varias fechas seguidas. Con fechas posteriores, SHALL NOT volver a fallar por la misma ausencia.

#### Scenario: Varias fechas procesadas juntas
- **GIVEN** el pipeline procesa juntos varios días y Coto pasa el tope en el medio
- **WHEN** corre `dbt test`
- **THEN** falla nombrando a Coto

#### Scenario: Al día siguiente
- **GIVEN** la ausencia de Coto se detectó con un día anterior
- **WHEN** corre `dbt test` con un día nuevo sin Coto
- **THEN** este control pasa

#### Scenario: Comercio intermitente
- **GIVEN** La Agricola Regional pasa el tope
- **WHEN** corre `dbt test`
- **THEN** el control pasa, y el sitio la anuncia como ausente
