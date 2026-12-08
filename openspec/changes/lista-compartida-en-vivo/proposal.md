# Proposal

## Why

Hoy Tu lista vive en un solo teléfono. Para compartirla hay que mandar un link, y cada uno se queda con su copia. En el súper eso no alcanza: si uno compra la leche, el otro no se entera y la vuelve a comprar.

El hogar compartido de Mis gastos ya tiene cuentas, espacios y sincronización probados entre dos teléfonos. Es el punto 3 de la lista de prioridades de la app (`docs/traspaso-app-changuito.md`), y sale casi gratis porque se apoya en lo que ya existe.

## What Changes

- **Tachar en la lista.** Cada producto de Tu lista se puede tachar ("ya está en el changuito") y destachar. "Terminé la compra" saca los tachados. Esto anda para todos, con cuenta o sin ella.
- **Una lista por hogar.** Con cuenta, Tu lista se guarda en el espacio de la cuenta: el hogar si hay uno, o el personal si no. Sumar, cambiar la cantidad, tachar o sacar un producto en un teléfono llega a los otros del hogar.
- **En vivo mientras la lista está a la vista.** Con `/lista` abierta, el teléfono sincroniza cada 10 s. En el resto de la app, cada 60 s. Con la app en segundo plano no sincroniza. Ningún paso es manual.
- **Aviso al otro.** Cuando llega un cambio hecho por otro miembro, la app muestra un aviso corto en cualquier página: "Sofía tachó Leche" o "Sofía sumó Yerba y 2 más". No hay notificaciones push: quedan para el punto 5 de la lista.
- **Entrar y salir del hogar.** Al entrar, la lista del teléfono se suma a la del hogar, sin borrar nada. Al salir, el teléfono se queda con la lista como estaba.
- **La sincronización deja Mis gastos.** Hoy solo corre en esa página. Pasa a correr en toda la app mientras haya cuenta, con la cadencia de arriba.
- **API.** Hay un tipo de registro nuevo, `item_lista`, con su validación y un tope de 50 productos vivos por espacio, el mismo tope de la lista local. Cada registro guarda también quién lo cambió por última vez (`editado_por`). Además, `cambios` contesta sin consultar los registros cuando la versión no se movió.
- **Privacidad.** La página dice que, con cuenta, la lista se guarda en la nube y la ven los miembros del hogar.
- **No cambia:** la lista sin cuenta sigue igual, guardada en el navegador, y el link para compartir la lista sigue igual para quien no tiene cuenta. La lista de ejemplo no se sube nunca.

## Capabilities

### New Capabilities
- `lista-compartida`: la lista del hogar en la nube, lo que se sincroniza y cuándo, cómo se resuelven los cambios simultáneos, el aviso al otro miembro, entrar y salir del hogar, y los topes.

### Modified Capabilities
- `tu-lista`: suma tachar y "Terminé la compra". "Una sola lista en todo el sitio" pasa a incluir la lista del hogar cuando hay cuenta.
- `privacidad`: suma lo que la página dice de la lista guardada en la nube.

## Impact

- **Frontend.**
  - `utils/lista.ts`: el campo `tachado` y sus funciones.
  - `components/ProveedorLista.tsx`: genera los pendientes de la lista.
  - `utils/sincronizar.ts`: aplicar `item_lista`, unir las listas al entrar y armar los avisos.
  - `contexto/useSincronizar.ts`: pasa a un proveedor de toda la app, con la cadencia según la página.
  - `components/TuLista.tsx` y `pages/ListaPage.tsx`: tachar y "Terminé la compra".
  - Un componente nuevo para el aviso.
  - La página de privacidad.
- **API.**
  - `api/espacio.py`: el tipo `item_lista`, el tope, `editado_por` y la respuesta corta de `cambios`.
  - `api/cuenta.py`: el tope `items_lista_por_espacio`.
  - Tests en `api/test_cuentas.py`.
- **Costo.** Cero en BigQuery. Una consulta de cambios sin novedades lee 1 documento de Firestore. Con `/lista` abierta una hora, un teléfono lee unos 360 documentos. Los topes diarios del servicio (40.000 lecturas, 15.000 escrituras) siguen igual y se miden en el modo prueba.
- **Interruptor.** El mismo `CUENTAS_ACTIVAS`. En el modo prueba lo ven solo los uids permitidos.
- **Depende de** `gastos-compartidos` (hogar, cuentas y sincronización), ya desplegado en el modo prueba.
