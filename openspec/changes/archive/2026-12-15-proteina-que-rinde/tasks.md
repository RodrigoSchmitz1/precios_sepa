## 1. Medir

- [x] 1.1 Sobre el índice en memoria de la API: cuántos productos tienen exactamente dos empresas con el más bajo debajo de la mitad del otro, cuántos llegan a un titular (Nutrición, más barato, brecha) y 20 ejemplos revisados a mano. Anotar en `docs/DECISIONES.md`

## 2. Mart

- [x] 2.1 `mart_mismo_producto.sql`: el precio de la otra empresa con exactamente dos empresas, y el más bajo fuera de rango bajo el piso
- [x] 2.2 Unit tests de dbt: arroz $ 190 contra $ 1.320 (el bajo sin verificar), $ 1.200 contra $ 1.400 (los dos creíbles), una sola empresa (creíble), tres empresas (regla de la mediana sin cambios)
- [x] 2.3 Comentario en el mart con el caso del arroz y la fecha, como los anteriores

## 3. Nutrición

- [x] 3.1 `RANKINGS` con la proporción mínima de calorías (0,20 para proteína), en `umbrales`, aplicada en el ranking. Tests: harina afuera, lentejas adentro, kcal y fibra sin cambios
- [x] 3.2 Nutrición por peso y Cómo se calcula explican el 20% con el número que viene de la API

## 4. Cierre

- [x] 4.1 Tests de dbt, de la API y del frontend, y `openspec validate proteina-que-rinde`
- [ ] 4.2 Commit, deploy y archivado solo con el OK de Rodrigo; mirar la primera corrida del pipeline y el ranking de proteína en producción
