# Spec Delta

## MODIFIED Requirements

### Requirement: Con qué pagaste
Al cargar un gasto, el usuario SHALL poder elegir, si quiere, con qué banco o billetera pagó, entre sus tarjetas marcadas. Si ese día había una promo de esa entidad en esa cadena, SHALL calcularse y guardarse con el gasto el ahorro del banco, con el tope restante de ese período aplicado (los gastos anteriores del mismo período que usaron la misma promo ya consumieron parte del tope). Con el ahorro SHALL guardarse qué promo se usó, su tipo y, si es reintegro, la fecha esperada de acreditación. Al editar o borrar un gasto, el tope de su período SHALL volver a calcularse para los gastos posteriores de ese período. Los gastos guardados antes de este cambio SHALL seguir valiendo, sin esos datos.

#### Scenario: Pagó con la Cuenta Digital un viernes
- **GIVEN** el usuario carga un gasto de $ 15.902 en Carrefour un viernes y elige Cuenta Digital
- **WHEN** lo guarda
- **THEN** el gasto queda con $ 2.385 de ahorro del banco (15 %) y el movimiento lo muestra

#### Scenario: Segunda compra de la semana con tope semanal
- **GIVEN** una promo de 20 % con tope de $ 10.000 por semana y un gasto del lunes que guardó $ 8.000 de ahorro con esa promo
- **WHEN** el jueves el usuario guarda otro gasto de $ 30.000 pagado con la misma entidad en la misma cadena
- **THEN** el gasto del jueves queda con $ 2.000 de ahorro, no $ 6.000

#### Scenario: Borrar el gasto que usó el tope
- **GIVEN** los dos gastos del escenario anterior
- **WHEN** el usuario borra el del lunes
- **THEN** el del jueves pasa a $ 6.000 de ahorro

## ADDED Requirements

### Requirement: Reintegros que te tienen que devolver
Mis gastos SHALL mostrar, en el mes elegido, los gastos con reintegro bancario: la compra (súper y fecha), el monto a devolver, la entidad y para cuándo se espera. El usuario SHALL poder marcar cada uno como "ya me llegó" o "no me llegó"; la marca SHALL guardarse con el gasto y viajar con él si tiene cuenta. Un reintegro sin marcar que pasó el máximo de su plazo SHALL señalarse como "¿te llegó? Si no, reclamalo", con la fuente de la promo para reclamar. SHALL mostrar el total pendiente del mes. Los descuentos en caja SHALL no aparecer: ya se cobraron.

#### Scenario: Dos reintegros, uno vencido
- **GIVEN** el 03-11 un gasto en Día con $ 4.000 de reintegro de MODO (plazo 10 a 30 días) y el 28-11 uno en Carrefour con $ 2.500 de Cuenta DNI, ninguno marcado, y hoy es 07-12
- **WHEN** el usuario abre noviembre en Mis gastos
- **THEN** ve "Te tienen que devolver $ 6.500"; el de Carrefour dice "Llega entre el 8/12 y el 28/12" y el de Día dice "Debería haber llegado el 3/12: ¿te llegó? Si no, reclamalo"

#### Scenario: Marcar que llegó
- **WHEN** el usuario toca "ya me llegó" en el reintegro de Día
- **THEN** sale del pendiente, el total baja a $ 2.500 y el gasto queda marcado

#### Scenario: Sin reintegros en el mes
- **GIVEN** ningún gasto del mes tiene reintegro
- **WHEN** el usuario abre el mes
- **THEN** la tarjeta no aparece
