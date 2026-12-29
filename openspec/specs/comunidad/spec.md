# comunidad Specification

## Purpose

Comunidad es la red social de Changuito: la gente muestra videos de lo que compró, las marcas ponen desafíos con premio y eligen a quienes ganan. Los videos viven en Instagram y TikTok.

## Requirements

### Requirement: Oculta mientras sea un ejemplo
La pared de elegidos, "Para vos", los desafíos con premio, los videos y los perfiles son una demostración con datos inventados. SHALL vivir en `/comunidad/demo`, SHALL NOT existir en producción ni en la app de Android, y SHALL NOT enlazarse desde la Comunidad real. SHALL decir "Ejemplo" a la vista en la pantalla principal y en cada desafío. Lo que se toca SHALL durar solo la visita y SHALL NOT mandarse al servidor.

#### Scenario: Producción
- **WHEN** alguien abre `/comunidad/demo` en producción
- **THEN** no ve la demostración ni ningún dato inventado

#### Scenario: Demostración
- **GIVEN** la demostración está prendida para mostrarla
- **WHEN** la persona entra o abre un desafío
- **THEN** lee "Ejemplo" sin tener que desplazarse

#### Scenario: Recargar
- **GIVEN** la persona siguió a una marca y sumó un video
- **WHEN** recarga la página
- **THEN** todo vuelve a los datos de ejemplo

### Requirement: La pared de elegidos
Arriba de Comunidad SHALL verse a las personas que eligieron las marcas, con nombre y figura, en dos filas que pasan solas en sentidos contrarios, nítidas en el centro y curvadas y borrosas a los costados. La pared SHALL NOT deslizarse con el dedo: arrastrar hacia arriba o abajo mueve la página. Tocar a una persona SHALL abrir su perfil.

#### Scenario: Tocar a alguien
- **WHEN** la persona toca a Juli en la pared
- **THEN** se abre el perfil de Juli

#### Scenario: Arrastrar de costado
- **WHEN** la persona arrastra el dedo hacia el costado sobre la pared
- **THEN** las filas siguen a su ritmo y no se abre ningún perfil

### Requirement: La pared se puede frenar y leer
SHALL haber un botón para frenar la pared y volver a moverla, y SHALL dejar de moverse cuando no se ve. Quien usa lector de pantalla o teclado SHALL encontrar una lista con las mismas personas.

#### Scenario: Frenar
- **WHEN** la persona toca "Frenar la pared"
- **THEN** las filas quedan quietas y el botón pasa a "Mover la pared"

#### Scenario: El teléfono no puede dibujar la curva
- **GIVEN** el navegador no permite gráficos acelerados
- **WHEN** la persona entra a Comunidad
- **THEN** ve las dos filas planas y nítidas, y tocar a alguien abre su perfil

### Requirement: Tres solapas
Debajo de la pared SHALL haber tres solapas: "Para vos", "Desafíos" y "Siguiendo". SHALL quedar a la vista al bajar. Cada una SHALL tener su dirección, para que "atrás" y los enlaces funcionen. Cambiar de solapa SHALL NOT mover el contenido de costado.

#### Scenario: Volver atrás
- **GIVEN** la persona pasó de "Para vos" a "Desafíos" y abrió un desafío
- **WHEN** toca "atrás" en el teléfono
- **THEN** vuelve a "Desafíos", a la misma altura en la que estaba

#### Scenario: Cambiar de solapa lejos del comienzo
- **GIVEN** la persona bajó varias pantallas en "Para vos"
- **WHEN** toca "Siguiendo"
- **THEN** ve el comienzo de "Siguiendo", sin que las solapas tapen el primer renglón

### Requirement: Para vos muestra lo que sube la gente
"Para vos" SHALL mostrar solo publicaciones de personas, en dos columnas: la miniatura, el título, el nombre y la ciudad. SHALL NOT mezclar desafíos ni avisos de marcas. Las que ganaron SHALL decir "Ganó el premio". SHALL incluir "Sumá tu video", salvo que la persona ya haya sumado el suyo.

#### Scenario: Abrir una publicación
- **WHEN** la persona toca "Mate en la sierra"
- **THEN** la miniatura crece y se ve el título, quién lo hizo, "Ver en TikTok", me gusta, la compra comprobada y el desafío

#### Scenario: Me gusta
- **GIVEN** la publicación tiene 212 me gusta
- **WHEN** la persona toca el corazón dos veces
- **THEN** pasa a 213 y vuelve a 212

#### Scenario: La publicación es de un desafío cerrado
- **WHEN** la persona abre una publicación de un desafío que ya cerró
- **THEN** ve el premio y "Cerrado", sin invitación a participar

### Requirement: Los videos quedan en la red de cada persona
Changuito SHALL NOT alojar ni reproducir videos. "Ver en Instagram" o "Ver en TikTok" SHALL abrir el link de la persona. En los datos de ejemplo, donde no hay video, SHALL decir que es un ejemplo.

#### Scenario: Ver el video de un ejemplo
- **WHEN** la persona toca "Ver en TikTok" en una publicación de ejemplo
- **THEN** lee que es un ejemplo y no sale de la app

### Requirement: Nombre y figura mientras no haya foto
Cada persona SHALL verse con su nombre y una figura de color en el lugar de la foto. Una publicación sin miniatura SHALL verse con un dibujo. Las figuras SHALL NOT usar fotos de personas ni de productos que no sean de quien publica.

#### Scenario: Persona sin foto
- **WHEN** alguien abre el perfil de Juli, que no tiene foto
- **THEN** ve una figura con el color de Juli, el mismo de la pared y de sus publicaciones

### Requirement: Los desafíos
"Desafíos" SHALL mostrar una tarjeta por desafío abierto, con la marca, el premio, a cuántas personas eligen y en cuántos días cierra. Las tarjetas SHALL apilarse al bajar, sin tapar el botón de la que se está leyendo. Tocar cualquier parte de la tarjeta SHALL abrir el desafío. Los desafíos en los que ya participa SHALL decir "Participás".

#### Scenario: Abrir un desafío
- **WHEN** la persona toca "Un año de yerba"
- **THEN** ve en qué consiste, qué se gana, a cuántos eligen, cuándo cierra, los pasos y los videos de quienes participan

#### Scenario: Cierra hoy
- **GIVEN** el desafío cierra hoy
- **WHEN** la persona mira la tarjeta
- **THEN** lee "Cierra hoy"

#### Scenario: Sin desafíos abiertos
- **WHEN** ninguna marca tiene un desafío abierto
- **THEN** la solapa lo dice e invita a seguir marcas para enterarse

#### Scenario: Desafío sin videos
- **WHEN** la persona abre un desafío que recién empieza
- **THEN** lee que todavía no hay videos

### Requirement: Cómo se participa
Un desafío abierto SHALL mostrar tres pasos: comprar el producto, publicar el video y sumarlo, y que la marca elija. SHALL marcar los hechos y ofrecer solo la acción del que sigue. SHALL decir que el video se marca como publicidad, que el premio es entero para la persona y que se suman puntos la elijan o no. SHALL NOT decir cuánto valen los puntos ni prometer un canje.

#### Scenario: No compró el producto
- **WHEN** la persona abre el desafío de la yerba sin haberla comprado
- **THEN** el primer paso ofrece "Escanear el ticket" y no puede sumar un video

#### Scenario: Ya lo compró
- **GIVEN** su ticket tiene el producto
- **WHEN** abre el desafío
- **THEN** el primer paso está hecho, dice de qué ticket sale, y el segundo ofrece "Sumar mi video"

#### Scenario: Ya sumó su video
- **WHEN** abre el desafío después de sumar su video
- **THEN** los dos primeros pasos están hechos y lee qué día elige la marca

#### Scenario: Desafío cerrado
- **WHEN** abre un desafío cerrado desde un enlace
- **THEN** lee que cerró y a quiénes eligieron, sin pasos ni botones para participar

### Requirement: Sumar un video
Sumar un video SHALL pedir el link y un título de hasta 28 letras. SHALL aceptar solo links de una publicación de Instagram o TikTok, y con otro SHALL decir qué falta sin borrar lo escrito. El título SHALL mostrarse como texto, sin interpretar código. Al publicar, SHALL quedar primero en "Para vos", con una confirmación.

#### Scenario: Link de otro sitio
- **WHEN** la persona pega `https://google.com`
- **THEN** lee "Tiene que ser el link de un video de Instagram o TikTok" y el campo recibe el foco

#### Scenario: Link que imita a Instagram
- **WHEN** pega `https://instagram.com.otrositio.com/reel/1`
- **THEN** no se acepta

#### Scenario: Publicar
- **WHEN** publica un link válido con el título "Mate en la plaza"
- **THEN** vuelve a "Para vos" y su video es el primero

#### Scenario: Sin título
- **WHEN** publica sin poner título
- **THEN** se publica como "Mi video"

### Requirement: Siguiendo son marcas
"Siguiendo" SHALL mostrar las marcas que la persona sigue, primero las que tienen un desafío abierto, y debajo otras para seguir. SHALL NOT haber forma de seguir a personas. Un desafío que la persona no abrió SHALL decir "Nuevo", y la solapa SHALL tener una marca mientras quede alguno. Seguir y dejar de seguir SHALL poder hacerse desde acá y desde la página de la marca.

#### Scenario: Seguir
- **WHEN** la persona toca "Seguir" en Yerba Ejemplo
- **THEN** la marca pasa a la lista de seguidas y lee que le van a avisar

#### Scenario: No sigue a ninguna
- **WHEN** la persona no sigue a ninguna marca
- **THEN** la solapa explica para qué sirve seguir y muestra las marcas

#### Scenario: Ver lo nuevo
- **GIVEN** Café Ejemplo, que la persona sigue, tiene un desafío sin abrir
- **WHEN** la persona lo abre y vuelve
- **THEN** ya no dice "Nuevo"

### Requirement: Aviso cuando una marca carga un desafío
Cuando una marca seguida carga un desafío, la persona SHALL ver un aviso con la marca y el premio, y tocarlo SHALL abrir el desafío. SHALL poder apagar los avisos de una marca o todos. Mientras no existan notificaciones con la app cerrada, los textos SHALL NOT prometer que llegan al teléfono.

#### Scenario: Marca seguida
- **GIVEN** la persona sigue a Lácteos Ejemplo, con avisos prendidos
- **WHEN** la marca carga "Desayunos por un mes"
- **THEN** aparece el aviso, y al tocarlo se abre el desafío

#### Scenario: Marca que no sigue
- **WHEN** carga un desafío una marca que la persona no sigue
- **THEN** no aparece ningún aviso y el desafío está en "Desafíos"

#### Scenario: Avisos apagados
- **GIVEN** la persona sigue a la marca con la campanita apagada
- **WHEN** la marca carga un desafío
- **THEN** no aparece el aviso y "Siguiendo" lo muestra como "Nuevo"

### Requirement: Perfil de una persona
El perfil SHALL mostrar nombre, ciudad, puntos, el premio que ganó, sus videos y, solo si la persona lo permitió, lo que más compra. En el perfil propio, ese permiso SHALL venir apagado y decir quién lo ve. Los puntos SHALL verse como un saldo, sin niveles, insignias, rachas ni posiciones, y con los puntos de Changuito apagados SHALL NOT mostrarse.

#### Scenario: No dio permiso
- **WHEN** alguien abre el perfil de una persona que no permitió mostrar sus compras
- **THEN** no ve el bloque ni un aviso de que falta

#### Scenario: Perfil propio
- **WHEN** la persona abre su perfil por primera vez
- **THEN** "Lo que más comprás" dice que no se lo muestra a nadie, con la llave apagada

#### Scenario: Puntos apagados
- **GIVEN** los puntos de Changuito están apagados
- **WHEN** alguien abre un perfil o un desafío
- **THEN** no se nombran los puntos

### Requirement: Página de una marca
La página de una marca SHALL mostrar su desafío abierto, si tiene, sus productos en oferta y a quiénes eligió, y permitir seguirla.

#### Scenario: Marca sin desafío
- **WHEN** la persona abre una marca sin desafío abierto
- **THEN** ve sus ofertas y el botón "Seguir", y no hay un bloque de desafío vacío

### Requirement: Abrir y volver
Publicaciones y desafíos SHALL crecer desde la tarjeta tocada, y perfiles y marcas SHALL entrar como una pantalla. Cada uno SHALL tener su dirección. Al volver, el foco SHALL quedar en lo que se había tocado. Una dirección que no existe SHALL llevar a Comunidad.

#### Scenario: Enlace directo
- **WHEN** la persona abre el enlace de un desafío
- **THEN** lo ve completo, y "Volver" la lleva a "Desafíos"

#### Scenario: Ir de una pantalla a otra
- **GIVEN** la persona abrió un video, de ahí a Juli y de ahí a la marca
- **WHEN** vuelve tres veces
- **THEN** pasa por Juli y por el video, y termina en "Para vos"

#### Scenario: No existe
- **WHEN** abre `/comunidad/desafio/nada`
- **THEN** ve Comunidad

### Requirement: La Comunidad real
`/comunidad` SHALL tener tres solapas: "Marcas", "Desafíos" y "Siguiendo", cada una con su dirección, a la vista al bajar. SHALL mostrar solo datos reales: los requisitos sobre elegidos, "Para vos", premios, videos y perfiles valen para la demostración. "Atrás" SHALL volver a la misma solapa y altura, con el foco en lo que se había tocado.

#### Scenario: Volver de una marca
- **GIVEN** la persona bajó varias pantallas en Marcas y abrió Skip
- **WHEN** toca "atrás"
- **THEN** ve Marcas a la misma altura

#### Scenario: Enlace directo
- **WHEN** abre el enlace de una marca
- **THEN** la ve completa, y "Volver" la lleva a Marcas

### Requirement: Comunidad se prende aparte
Comunidad SHALL poder prenderse y apagarse en producción sin cambiar código. Apagada, SHALL NOT aparecer en la barra, ni en "Más", ni por enlace directo, y SHALL NOT pesar en la primera descarga. Prendida, Mi compra SHALL seguir en la barra.

#### Scenario: Apagada
- **WHEN** alguien abre `/comunidad` con la sección apagada
- **THEN** ve la página de "no encontrada"

#### Scenario: Prendida
- **WHEN** la sección está prendida y la persona mira la barra
- **THEN** ve Mi compra y Comunidad
