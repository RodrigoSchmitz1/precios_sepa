## 1. Guardar y leer

- [x] 1.1 Módulo liviano con la fecha de hoy en la Argentina y la lectura y escritura del objeto (urllib, token de metadatos, 2 s de espera); tests sin red para lectura, escritura, fallas y sin `BUCKET_VIDRIERA`
- [x] 1.2 `main.py` guarda hoy y mañana al calcular una vidriera distinta de la guardada; test de que no escribe si es igual y de que una falla no cambia la respuesta
- [x] 1.3 `entrada.py` sirve la guardada según D3; tests de cada escenario del spec, incluido que la entrada sigue sin importar fastapi ni google.cloud

## 2. Google Cloud y pipeline (con OK de Rodrigo)

- [x] 2.1 Confirmar la capa gratis vigente de Cloud Storage y crear el bucket privado en `us-central1` con borrado a los 7 días
- [x] 2.2 Dar `roles/storage.objectUser` sobre ese bucket a la cuenta del servicio y poner `BUCKET_VIDRIERA`
- [x] 2.3 Paso final en `pipeline_diario.yml` que pide la vidriera, sin hacer fallar el pipeline

## 3. Verificar

- [x] 3.1 Tests de API y frontend en verde
- [x] 3.2 Con OK de Rodrigo, desplegar sin tráfico, pedir `/api/health` y la vidriera, comprobar el objeto y pasar el tráfico
- [x] 3.3 Medir en frío sin zona (promos < 10 s) y anotar en `docs/DECISIONES.md`
- [x] 3.4 Actualizar `DEPLOY.md` con el bucket, la variable y el pedido previo al tráfico
