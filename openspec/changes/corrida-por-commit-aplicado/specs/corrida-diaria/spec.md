# Spec Delta

## Purpose

Decidir cuándo corre la transformación diaria de dbt, para no gastar cuota cuando
no hay nada nuevo sin dejar nunca un dato o un cambio de código sin aplicar.

## ADDED Requirements

### Requirement: Un cambio de código mergeado llega a los marts
La corrida programada SHALL transformar cuando el código de dbt de `main` difiere
del último código que aplicó un `dbt run` exitoso en producción, sin importar la
fecha de los commits ni cuándo se mergearon.

#### Scenario: Commit escrito antes de una corrida y mergeado después
- **GIVEN** un commit de modelos escrito a las 12:29, una corrida que reconstruyó los marts a las 12:35 sin ese commit, y el merge del commit a `main` después de esa corrida
- **WHEN** corre la corrida programada siguiente, sin fechas nuevas en el crudo
- **THEN** transforma, porque el código de `main` no es el aplicado

#### Scenario: Cambios fuera de dbt
- **GIVEN** commits nuevos en `main` que solo tocan el frontend o la API
- **WHEN** corre la corrida programada sin fechas nuevas en el crudo
- **THEN** se saltea

### Requirement: Ante la duda, la corrida corre
Si no se puede saber qué código está aplicado (no hay registro, o el commit
registrado no está en la historia de `main`), la corrida programada SHALL
transformar.

#### Scenario: Sin registro del código aplicado
- **GIVEN** que nunca se registró qué commit aplicó la última corrida
- **WHEN** corre la corrida programada
- **THEN** transforma

#### Scenario: Commit registrado que ya no existe
- **GIVEN** que el commit registrado desapareció de la historia por un rebase
- **WHEN** corre la corrida programada
- **THEN** transforma

### Requirement: Solo una corrida exitosa registra el código aplicado
El registro del código aplicado SHALL actualizarse únicamente cuando `dbt run`
termina bien, y SHALL NOT gastar cuota de BigQuery.

#### Scenario: dbt run falla
- **GIVEN** un `dbt run` que falla a mitad
- **WHEN** termina la corrida
- **THEN** el registro sigue con el commit anterior y la corrida siguiente vuelve a transformar
