# Respaldo del ZIP de SEPA

SEPA publica un archivo por día de la semana y lo pisa a la semana siguiente:
solo quedan los últimos 7 días. El crudo en BigQuery dura 3 días. Si la
ingesta se cae una semana, ese día se pierde para siempre.

Por eso `descargar_sepa.py` guarda una copia del ZIP de cada día (openspec
`arreglos-del-consejo`):

- **Dónde:** en `SEPA_RESPALDO` si esa variable de entorno existe; si no, en
  `%USERPROFILE%\respaldo_sepa`. El archivo se llama `sepa_AAAA-MM-DD.zip`, con la
  fecha de los datos.
- **Cuánto tiempo:** 60 días. El ZIP pesa unos 305 MB (medido el 01-12-2026), así
  que la carpeta ronda los 19 GB.
- **Si el disco se llena:** con menos de 10 GB libres no copia y lo avisa en el log
  de la ingesta (`orquestacion/scripts/logs/`). La carga del día sigue igual.
- **Modo prueba:** con `--dia` no se respalda, porque no se sabe la fecha de los datos.

## Copiarlo a otro disco

La copia vive en la misma PC de ingesta: si esa PC se rompe, se pierde. De vez
en cuando, copiá la carpeta a otro disco (externo, otra PC):

```powershell
robocopy "$env:USERPROFILE\respaldo_sepa" "E:\respaldo_sepa" sepa_*.zip mayorista_*.zip /XO
```

`/XO` saltea lo que ya está copiado. Las copias del disco externo no se borran
solas: ahí podés guardar más de 60 días.

## Recuperar un día

1. Buscá `sepa_AAAA-MM-DD.zip` en la carpeta de respaldo.
2. Descomprimilo en `orquestacion/scripts/_temp_descarga/` con el nombre
   `sepa_dia.zip` y seguí el camino de `--fecha` de `descargar_sepa.py`, o
   extraé los comercios a mano con `extraer_comercios_objetivo()`.
3. Cargalo con `cargar_datos.py` para esa fecha.
