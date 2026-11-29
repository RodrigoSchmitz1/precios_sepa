# Tasks

## 1. Fuentes de fotos en la API

- [x] 1.1 En `api/fotos.py`, pasar Open Food Facts a una función fuente `buscar(codigo, leer)` y sumar la fuente de catálogo VTEX, parametrizada por host:
  - pide `/api/catalog_system/pub/products/search?fq=alternateIds_Ean:{codigo}`;
  - toma el item cuyo `ean` es igual al pedido;
  - arma la miniatura `-160-160`, solo desde hosts `*.vteximg.com.br` o `*.vtexassets.com` con https;
  - si la URL no tiene el formato esperado, cuenta como "no tiene".
- [x] 1.2 Cascada en `foto()`:
  - el orden es Carrefour, Jumbo, Vea, Día, Open Food Facts;
  - se corta en la primera foto;
  - si alguna fuente falló por red y ninguna dio foto, `SinRed` sin guardar;
  - si todas dicen "no tiene", se guarda `SIN_FOTO`;
  - los códigos de 13 dígitos que empiezan con 2 dan `SIN_FOTO` sin red;
  - el timeout baja a 4 s y el semáforo sigue compartido.
- [x] 1.3 Tests en `api/test_fotos.py`, sin red y con `leer` simulado:
  - Carrefour tiene: un solo pedido de catálogo y uno de imagen, a la URL `-160-160`;
  - Carrefour no tiene y Jumbo sí;
  - ningún catálogo y Open Food Facts sí;
  - el catálogo devuelve otro EAN y se sigue;
  - un host no VTEX se descarta;
  - un pesable no hace pedidos;
  - una fuente sin red y las demás sin foto da `SinRed` sin guardar;
  - una fuente sin red y otra con foto sirve la foto.

  Los tests actuales siguen pasando.

## 2. Frontend y documentación

- [x] 2.1 `AtribucionFotos.tsx`: "Fotos de productos: catálogos de los supermercados y Open Food Facts (CC BY-SA)", con el enlace a Open Food Facts. Actualizar el comentario de cabecera de `api/fotos.py`.
- [x] 2.2 `docs/DECISIONES.md`: sección corta con la cobertura medida el 29-11, por qué los súper van primero, la miniatura y los pesables.

## 3. Verificación

- [x] 3.1 API: `SIN_BIGQUERY=1 venv/Scripts/python.exe -m unittest` completo. Frontend: `tsc -b`, `eslint`, `vitest` y `build`.
- [x] 3.2 Con la API local, pedir las fotos de los 70 ejemplos de Más barato y de los 40 básicos. Contar cuántas dan 200, el peso medio y el tiempo. Se espera 65 de 70 o más, unos 7 KB cada una.
- [x] 3.3 Recorrido en WebKit a 414 px por Mi compra (lista de ejemplo), Más barato y Mis gastos: casi todas con foto, sin desborde y sin errores salvo los 404 esperados.
