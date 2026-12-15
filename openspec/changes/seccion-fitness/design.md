## Context

- **Hoy hay tres páginas.**
  - `NutricionPage` (193 líneas): rankings de proteína, calorías y fibra.
  - `FrutasYVerdurasPage` (155): pestañas con filas y detalle.
  - `ComidasPage` (660), con `Anotar` (611), `FotoDelPlato` (424), `Semana`, `Recientes` y `ComidasGuardadas`.

  Están en `utils/secciones.ts` como tres entradas del menú Más.
- **En producción, el 16-12 a 375 px:**
  - Nutrición titula "Las calorías más baratas: arroz a $ 190 en California". El precio está mal cargado; la regla de `proteina-que-rinde` lo saca cuando el pipeline recalcule el mart, que todavía tenía datos del 14-12.
  - Mis comidas arranca con todo en cero y el gráfico vacío.
- **Lo que hacen las apps de referencia** (investigado el 16-12):
  - arriba, un número grande de lo que queda, un anillo y barras de macros de colores;
  - las comidas del día como tarjetas con "+";
  - la semana en barras;
  - accesos rápidos de foto, escáner y búsqueda;
  - Yazio y otras llevan eso mismo a un widget.

  Fitia cobra la foto, el escáner de etiquetas y los planes. MyFitnessPal y Lose It se apoyan en bases enormes cargadas por usuarios, con más errores. Cronometer, con base verificada, es la más precisa.

## Goals / Non-Goals

**Goals:**
- Anotar desde Hoy en un toque más el alimento.
- Una sola puerta para todo lo de comida, con una estructura que el usuario ya conoce de otras apps.

**Non-Goals:**
- Peso, objetivo y metas calculadas (`objetivo-y-progreso`).
- El rediseño visual de toda la app.
- Agua, ejercicio y pasos.

## Decisions

### Pestañas con dirección propia
`/fitness`, `/fitness/progreso` y `/fitness/alimentos` (con `?filtro=` y `?q=`) son rutas hijas de una sola página diferida. Las rutas viejas pasan a `<Navigate replace>` con la pestaña y el filtro que corresponden. Los tests de navegación cubren los tres redirects.

### Hoy reusa, no reescribe
`ComidasPage` se parte en piezas:
- `ResumenDelDia`: el anillo, las barras y el costo;
- `AccionesRapidas`;
- `TarjetasDeMomentos`;
- el día de siempre.

`Anotar` y `FotoDelPlato` se abren igual que hoy, con el momento elegido. Las cuentas siguen en `utils/comidas.ts`. El anillo y las barras son SVG simples, sin librería nueva.

### Alimentos: buscador en el teléfono más rankings de la API
- **Buscador.** El teléfono ya baja los cortes, las frutas y verduras y los platos (unos 160 alimentos). El buscador local los junta con los productos propios y suma los del súper con tabla que devuelve el buscador de Mismo producto.
- **Filtros.** Los de grupo (Frutas, Verduras, Platos) son locales. Los de ranking (Proteína barata, Proteína liviana, Fibra barata) llaman a `/nutricion/ranking`.
- **API.** `RANKINGS` cambia `kcal` por `proteina_liviana` (campo proteínas cada 100 kcal, con el mismo mínimo de 5 g y 20%, orden descendente y sin precio por nutriente). `nutriente=kcal` pasa a dar 422.

### La ficha
Un solo componente, `FichaDeAlimento`, para todos los orígenes. Reemplaza el detalle de Frutas y verduras y el bloque de la fila de Nutrición. El bloque Nutrición del detalle de Mismo producto queda como está.

### Maqueta primero
Antes de programar, `docs/maquetas/fitness.html` a 375 px con las tres pestañas, con datos de ejemplo. Rodrigo la aprueba o la corrige, como se hizo con el rediseño estilo App.

## Risks / Trade-offs

- **Links viejos compartidos** → redirigen.
- **`ComidasPage` es grande y partirla puede romper tests** → se parte primero sin cambiar el comportamiento, con los tests en verde, y recién después se arma Fitness.
- **"Fitness" puede sonar a gimnasio para quien solo quiere comer mejor** → el nombre lo eligió Rodrigo. Se puede revisar con el friends and family.
