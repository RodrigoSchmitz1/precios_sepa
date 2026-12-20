## 1. La cifra

- [x] 1.1 `utils/cifraDeAhorro.ts`: la regla en el orden del diseño, con `SEMANAS_POR_MES`, y tests de cada caso (mes, lista, canasta, sin zona, una cadena, canasta del país, mayoristas)
- [x] 1.2 Tarjeta de la cifra, que reemplaza a `TarjetaTuLista` y conserva "Ver un ejemplo", el cambio de la semana y compartir lo que hoy exista; con lugar reservado mientras carga

## 2. Hoy conviene y el ticket

- [x] 2.1 Elegir las tres ofertas y la promo de banco de cada una (función pura con tests: tarjetas marcadas, segmento, rubros, online)
- [x] 2.2 Componente "Hoy conviene", tres tarjetas compactas
- [x] 2.3 Botón de ticket con la frase, igual al botón central según la lectura de fotos

## 3. Orden de la portada

- [x] 3.1 Reordenar `Presentacion` y `PromosPage`: cifra, Hoy conviene, botón; después buscador, ejemplo, promos, mapa; caso de una sola cadena debajo de la cifra
- [x] 3.2 Actualizar los tests de la portada (`vidriera.test.tsx`, `TarjetaTuLista.test.tsx`, `sinZona.test.tsx`, e2e)

## 4. Verificación

- [x] 4.1 `vitest`, `eslint`, `tsc` y `build` en verde
- [x] 4.2 A 375 × 812: cifra, tres ofertas y botón sin desplazar, sin desborde horizontal
- [x] 4.3 Con datos reales, medir la cifra en cinco zonas y revisar extremos; anotar en `docs/DECISIONES.md`
