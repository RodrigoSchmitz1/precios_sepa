# recorrido-del-usuario-probado Specification

## Purpose

Asegurar, antes y después de cada deploy, que una persona puede completar el ciclo de compra de Changuito en un iPhone y en un Android sin errores, con un recorrido automático que falla ante cualquier problema visible.

## Requirements

### Requirement: Ciclo de compra de punta a punta
La suite SHALL recorrer, en un mismo navegador y en este orden:
1. elegir una zona;
2. armar una lista escribiendo 5 productos;
3. ver dónde conviene la compra;
4. ver con qué tarjeta pagar;
5. anotar el gasto con el medio de pago;
6. ver el reintegro pendiente y marcarlo "Ya me llegó";
7. cargar un presupuesto y verlo en Mis gastos;
8. anotar un consumo en 6 cuotas en Tarjeta y verlo en Lo que viene.

Cada paso SHALL comprobar lo que ve la persona (textos y cifras), no detalles internos.

#### Scenario: Ciclo completo en iPhone
- **WHEN** se corre la suite en WebKit a 414 × 896
- **THEN** los 8 pasos pasan y el total de Mis gastos coincide con el gasto anotado

#### Scenario: Ciclo completo en Android
- **WHEN** se corre la suite en Chromium a 375 × 812
- **THEN** los 8 pasos pasan

### Requirement: Ticket por foto en modo local
En modo local, la suite SHALL cargar una foto de ticket con la lectura falsa de la API, revisar las líneas, guardar y comprobar que el gasto aparece con sus productos reconocidos. La lectura falsa SHALL no poder activarse en producción.

#### Scenario: Ticket de prueba
- **GIVEN** la API local con la lectura falsa activada
- **WHEN** la suite sube la foto de prueba y guarda
- **THEN** Mis gastos muestra el ticket con la cantidad de productos reconocidos que trae la lectura fija

#### Scenario: Lectura falsa en producción
- **GIVEN** la variable de la lectura falsa presente con el servicio en Cloud Run
- **WHEN** la API arranca
- **THEN** la API se niega a usarla y lo registra como error

### Requirement: Dos teléfonos del mismo hogar
En modo local, la suite SHALL abrir dos contextos de navegador con dos cuentas de prueba del mismo hogar y comprobar que:
- un producto agregado o tachado en la lista de uno aparece en el otro;
- un gasto con "quién pagó" mueve el saldo en los dos;
- "Saldamos" deja el saldo en cero en los dos.

#### Scenario: Tachar en vivo
- **WHEN** el teléfono A tacha "Leche" en la lista del hogar
- **THEN** el teléfono B la ve tachada en menos de 15 segundos sin recargar

### Requirement: Reglas estrictas en cada pantalla
En cada pantalla del recorrido, la suite SHALL fallar si hay:
- un error en la consola;
- una respuesta 4xx o 5xx no esperada por el paso;
- un elemento más ancho que la pantalla;
- un control tocable de menos de 24 × 24 px;
- una violación de accesibilidad de impacto "serious" o "critical" según axe.

#### Scenario: Un botón chico
- **GIVEN** un cambio deja un botón de 20 px de alto en Mis gastos
- **WHEN** se corre la suite
- **THEN** falla y nombra el botón y la pantalla

### Requirement: Modo contra producción sin efectos
El modo contra producción SHALL usar solo lo que puede usar cualquier visitante sin cuenta: lecturas de la API y datos guardados en el navegador de la prueba. SHALL no iniciar sesión, no subir fotos y no escribir en el servidor.

#### Scenario: Después de un deploy
- **WHEN** se corre `npm run e2e:prod`
- **THEN** recorre el ciclo sin pasos de cuenta ni de foto y no hace ningún POST que guarde datos en el servidor

### Requirement: Corre antes y después de cada deploy
`DEPLOY.md` SHALL pedir la suite local antes de desplegar y la de producción después. Un deploy con la suite local en rojo SHALL no hacerse sin un motivo anotado.

#### Scenario: Suite en rojo
- **GIVEN** la suite local falla
- **WHEN** se prepara un deploy
- **THEN** el procedimiento indica no desplegar hasta corregirlo o anotar el motivo en DECISIONES
