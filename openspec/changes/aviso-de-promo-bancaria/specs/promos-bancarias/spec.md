## MODIFIED Requirements

### Requirement: Mis tarjetas en el teléfono
El usuario SHALL poder marcar los bancos y billeteras que tiene, entre las entidades que aparecen en las promos vigentes. Lo marcado SHALL guardarse solo en el teléfono, salvo que active el aviso de promo bancaria: ahí SHALL guardarse también en el servidor y Mis tarjetas SHALL decirlo. Con tarjetas marcadas, la portada y "Con qué pagar" SHALL mostrar primero, o solo, las promos que puede usar, con una opción para ver todas.

#### Scenario: Marcar MODO y Banco Nación
- **GIVEN** el usuario marca MODO y Banco Nación en Mis tarjetas
- **WHEN** abre la portada
- **THEN** ve solo las promos de hoy de MODO y Banco Nación en su zona, y un enlace para ver todas

#### Scenario: Sin tarjetas marcadas
- **WHEN** el usuario no marcó ninguna
- **THEN** ve todas las promos e invita a marcar sus tarjetas

#### Scenario: Con el aviso activo
- **GIVEN** el usuario activó el aviso de promo bancaria
- **WHEN** abre Mis tarjetas
- **THEN** lee que lo marcado también se guarda en Changuito para avisarle, y no que queda solo en el teléfono

#### Scenario: Sin el aviso
- **GIVEN** el usuario no activó el aviso
- **WHEN** marca un banco
- **THEN** lee que queda guardado solo en ese teléfono y nada viaja al servidor
