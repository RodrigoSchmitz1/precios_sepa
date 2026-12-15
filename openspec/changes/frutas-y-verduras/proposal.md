# Proposal

## Why

Frutas y verduras son el otro gran agujero de SEPA. Lo que se vende suelto lleva un código interno de cada cadena y no aparece: buscar banana, tomate o papa devuelve jugos, conservas y bolsas de lechuga. Tampoco tienen tabla nutricional. Mis comidas ya cubre carne y pollo, pero le falta lo que se come todos los días.

Una versión anterior de este change también leía el precio por kilo de las tiendas online de las cadenas. Se sacó el 15-12 después de leer sus términos de uso: Jumbo, Vea y Disco permiten usar el contenido del sitio solo "con fines privados y no comerciales", y Carrefour y Día prohíben reproducirlo o usarlo sin autorización escrita (de ChangoMás no se pudo leer el texto). Sin permiso de las cadenas, no hay una fuente de precios de frescos que se pueda mostrar, así que este change no los muestra.

## What Changes

- **Base de frutas y verduras**: `api/datos/frutas_y_verduras.json`, con 48 alimentos (20 frutas y 28 verduras). Tiene valores cada 100 g crudos y, en las verduras que se comen cocidas, también hervidas o al horno. Los valores son del USDA SR Legacy (dominio público) y los hidratos están como disponibles, igual que en los rótulos argentinos. Cada alimento trae pesos por unidad: una banana mediana pesa 118 g y un tomate mediano 123 g. Se controló contra ARGENFOODS (UNLu).
- **Anotar por unidad en Mis comidas**: además de gramos, se puede elegir "1 banana mediana" o "2 tomates medianos". Las frutas y verduras aparecen en el buscador junto a los cortes.
- **Cuánto hay que comprar**: cada alimento trae el porcentaje que se tira (cáscara, carozo, chala), de USDA SR28. La página lo dice con un ejemplo: "una banana mediana son 118 g que se comen, pero pesa unos 184 g con cáscara".
- **Página "Frutas y verduras"**: la lista con las calorías de una unidad típica y, al tocar, los valores, las unidades, el desperdicio y "Anotar en Mis comidas".
- La entrada "Frutas y verduras" va en el menú Más, después de "Mis comidas".

## Capabilities

### New Capabilities
- `frutas-y-verduras`: la base nutricional con unidades y desperdicio, anotarlas en Mis comidas y la página con la lista.

### Modified Capabilities
- `navegacion`: entrada "Frutas y verduras" en el menú Más.

## Impact

- Depende de `registro-de-comidas` (Mis comidas), que está implementado y sin commit. Este change suma frutas y verduras a su buscador y las unidades a su formulario; conviene commitear los dos juntos.
- La validación de `nutricion-por-peso` (`tabla_valida`) no contaba la fibra. Con los hidratos disponibles, las arvejas (5,7 g de fibra) no pasaban aunque estuvieran bien. Este change cuenta la fibra a 2 kcal por gramo.
- API: un módulo nuevo para la base (`nutricion_frescos.py`). No lee nada de las cadenas.
- Frontend: la página diferida `/frutas-y-verduras`, las unidades en Mis comidas y la entrada en el menú Más.
- Costo cero en BigQuery: todo vive en memoria y en archivos del repo.
- Fuera de alcance: precios de frescos de cualquier fuente (tiendas online de las cadenas sin permiso; el Mercado Central dice "todos los derechos reservados"; verdulerías y ferias; precios cargados por usuarios), historia, temporada y fruta envasada (esa ya está en SEPA). Si alguna cadena autoriza por escrito, se retoma como otro change.
