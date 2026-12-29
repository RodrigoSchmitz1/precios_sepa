## 0. Tope de 7 días

- [x] 0.1 `dias_maximos_arrastre` y `dias_maximos_arrastre_mayorista` en 7 en `dbt_project.yml`, con su comentario
- [x] 0.2 Retención 14 en `int_precio_producto_cadena.sql` y en `ingesta_backfill.py`; actualizar `test_ingesta_backfill.py`
- [x] 0.3 Actualizar los unit tests de `_mismo_producto_unit_tests.yml` y los comentarios que dicen 2 o 5 días

## 1. Registro y control (dbt)

- [x] 1.1 Agregar `dias_maximos_aviso_ausente: 30` en `dbt_project.yml`
- [x] 1.2 Crear `models/historicos/historico_cadenas_ausentes.sql` y documentarlo en `_historicos.yml`
- [x] 1.3 Unit tests en `_historicos_unit_tests.yml`: primera detección, sigue ausente, dentro del tope, mayorista, más de 30 días
- [x] 1.4 Crear `tests/cadena_paso_el_tope.sql`
- [x] 1.5 Verificar con `dbt parse`

## 2. API

- [x] 2.1 Leer `historico_cadenas_ausentes` con `leer_tabla` y sumar `ausentes` en `cadenas_de_otro_dia` y su endpoint
- [x] 2.2 Tests en `api/test_cadenas_de_otro_dia.py`: con ausentes, de otra fecha, sin tabla

## 3. Frontend

- [x] 3.1 Sumar `ausentes` al tipo y al texto en `utils/cadenasDeOtroDia.ts`, sin fallar si el campo no viene
- [x] 3.2 Tests del texto: una ausente, varias con distinta fecha, solo arrastradas (sin aviso), ninguna
- [x] 3.3 Sumar el aviso a `PortadaCelular`
- [x] 3.4 Mirar el aviso a 375 px en la portada y Más barato

## 4. Cierre

- [x] 4.1 Correr los tests de API y frontend
- [x] 4.2 Anotar la decisión en `docs/DECISIONES.md`
- [x] 4.3 Con OK y con datos nuevos ya cargados: commit y push, y mirar la primera corrida (una falla por Coto si sigue ausente). Antes, bajar el cambio en la PC de ingesta (29-12: subido en 18385b4, la corrida falló una vez por Coto, como se esperaba)
- [ ] 4.4 Con OK: deploy y probar en el teléfono (29-12: publicado en la revisión 00177 y visto en iPhone y Android emulados; falta el teléfono real)
