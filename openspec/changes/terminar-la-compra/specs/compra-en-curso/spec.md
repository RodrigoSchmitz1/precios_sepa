# Spec Delta

## Purpose

Que en una casa todos sepan si alguien ya está haciendo la compra y qué hay para retirar, para no comprar dos veces ni olvidar un pedido.

## ADDED Requirements

### Requirement: Alguien ya la está haciendo
Cuando una persona del hogar toca "Pagar en {súper}" o "Voy yo", las demás SHALL ver en Mi compra quién la está haciendo y en qué súper, dentro de los tiempos de sincronización de la lista. "¿Cómo la terminás?" SHALL repetirlo antes de elegir. SHALL NOT impedir que otra persona la termine igual.

#### Scenario: Sofía la está pidiendo
- **GIVEN** Rodrigo tiene Mi compra abierta
- **WHEN** Sofía toca "Pagar en Día"
- **THEN** Rodrigo lee "Sofía la está pidiendo en Día"

#### Scenario: En persona
- **WHEN** Sofía elige "Voy yo" a Maxi
- **THEN** Rodrigo lee "Sofía está comprando en Maxi"

#### Scenario: Terminarla igual
- **GIVEN** Sofía la está pidiendo en Día
- **WHEN** Rodrigo toca "Terminar la compra"
- **THEN** lee que Sofía ya la está pidiendo y puede seguir

### Requirement: Cuándo deja de verse
El aviso de que alguien la está haciendo SHALL irse cuando esa persona paga, dice "Todavía no" o termina en el súper, y como mucho a las 2 horas. Una compra pagada y sin recibir SHALL irse como mucho a los 7 días.

#### Scenario: Se arrepintió
- **WHEN** Sofía vuelve y toca "Todavía no"
- **THEN** Rodrigo deja de ver que la está pidiendo

#### Scenario: Cerró la app
- **GIVEN** Sofía tocó "Pagar en Día" y no volvió a abrir la app
- **WHEN** pasan 2 horas
- **THEN** Rodrigo deja de ver el aviso, aunque Sofía no tenga conexión

### Requirement: Para retirar o por llegar
Una compra pagada SHALL verse arriba de la lista: "Para retirar en {súper}" o "La trae {súper}", en todos los teléfonos del hogar. Cualquiera SHALL poder tocar "Ya la tengo", que la saca para todos y se puede deshacer. Puede haber más de una. Sin cuenta SHALL andar igual, solo en ese teléfono.

#### Scenario: Retira otra persona
- **GIVEN** Sofía pagó un retiro en Día
- **WHEN** Rodrigo la busca y toca "Ya la tengo"
- **THEN** Sofía deja de verla para retirar

#### Scenario: Una por retirar y otra nueva
- **GIVEN** hay una compra para retirar en Día
- **WHEN** Rodrigo paga otra con envío en Carrefour
- **THEN** ven las dos

#### Scenario: Sin cuenta
- **GIVEN** la persona no tiene cuenta
- **WHEN** paga un retiro en Día
- **THEN** ve "Retirás en Día" en su teléfono y no se manda nada al servidor

### Requirement: Qué se comparte de la compra
Con cuenta, SHALL guardarse en el espacio solo el súper, si se retira, se envía o es en persona, si está pagada, quién la hace y desde cuándo. SHALL NOT incluir la sucursal, el horario, el comprobante ni datos de pago. Solo los miembros SHALL poder leerla o cambiarla. SHALL haber hasta 10 por espacio, y SHALL NOT consultarse BigQuery.

#### Scenario: Alguien que no es miembro
- **WHEN** una cuenta que no está en el hogar pide sus cambios
- **THEN** no recibe ninguna compra

#### Scenario: Sin conexión
- **GIVEN** Rodrigo toca "Ya la tengo" sin señal
- **WHEN** vuelve la conexión
- **THEN** se cierra también para Sofía, sin que Rodrigo haga nada
