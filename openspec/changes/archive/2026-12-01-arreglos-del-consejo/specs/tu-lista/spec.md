## ADDED Requirements

### Requirement: Sin zona, Mi compra no nombra una cadena ganadora
Sin zona elegida, la cifra de arriba de Mi compra SHALL NOT nombrar la cadena más barata del país. En su lugar SHALL invitar a elegir la zona (ubicación del teléfono o barrio o localidad), con el total de productos de la lista. El total de la lista en cada cadena del país SHALL seguir disponible plegado en "Todas las cadenas". Vale igual para la lista propia y para la lista de ejemplo.

#### Scenario: Ejemplo sin zona
- **GIVEN** el usuario no eligió zona y tocó "Ver un ejemplo"
- **WHEN** abre Mi compra
- **THEN** arriba lee que eligiendo su zona le dice en qué súper cerca le conviene, sin el nombre de Maxi ni de otra cadena, y puede desplegar "Todas las cadenas" para ver los totales del país

#### Scenario: Después de elegir la zona
- **GIVEN** el usuario está en Mi compra sin zona
- **WHEN** elige Palermo
- **THEN** ve arriba la cifra de la cadena más barata cerca de Palermo
