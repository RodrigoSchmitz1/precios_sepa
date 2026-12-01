## ADDED Requirements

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
