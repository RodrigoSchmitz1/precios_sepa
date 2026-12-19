/*
  Los umbrales del ayudante (openspec ayudante-fitness). Los textos, las reglas y
  los tests leen estos mismos numeros: cada regla vive en un solo lugar.
*/

/** Schoenfeld y Aragon (2018): 0,4 g de proteina por kilo en cada comida. */
export const PROTEINA_POR_KILO_Y_COMIDA = 0.4;
/** Sin peso cargado. */
export const PROTEINA_POR_COMIDA_SIN_PESO = 30;
export const REDONDEO_DE_PROTEINA = 5;
/** Falta de proteina en el dia a partir de la cual la cena recibe un consejo. */
export const FALTA_PARA_LA_CENA = 25;
/** Desde que hora se aconseja por la cena. */
export const HORA_DE_LA_CENA = 17;
/** Un consejo no se repite antes de estos dias. */
export const DIAS_SIN_REPETIR = 3;
export const MAX_OPCIONES = 3;
/** "Lo que llena con pocas calorias": menos de estas kcal cada 100 g. */
export const KCAL_QUE_LLENA = 100;
/** Con menos de esta fraccion de las calorias del dia por delante tambien se aconseja. */
export const FRACCION_QUE_QUEDA = 0.25;
/** La serie de precios de referencia no sirve si tiene mas meses que estos. */
export const MESES_DE_PRECIO_VIGENTE = 2;
export const USUARIOS_PARA_MEDIANA = 5;
export const DIAS_DE_PRECIOS_DE_USUARIOS = 30;
/** Dias de la semana con menos calorias que el minimo para dejar de felicitar y alentar. */
export const DIAS_CON_POCO = 3;
/** Cuantas kcal sobre la meta es "un dia alto". */
export const EXCESO_DE_KCAL = 300;
export const FIBRA_DEL_DIA = 25;
/** Fraccion de la proteina por comida debajo de la cual una comida es floja. */
export const FRACCION_DE_COMIDA_FLOJA = 0.6;
/** Proteina del desayuno propuesta como habito. */
export const PROTEINA_DEL_DESAYUNO = 25;
/** Las kcal y proteina con que se pide algo para la cena si no hay metas. */
export const KCAL_DE_CENA_SIN_META = 700;
/** "¿Qué ceno?": la proteina puede quedar hasta esto por debajo de lo que falta. */
export const TOLERANCIA_DE_PROTEINA = 5;
/** Para decir que algo "llena": gramos de la porcion que se muestra. */
export const GRAMOS_DE_PORCION_QUE_LLENA = 300;
/** Cuanto se tolera de diferencia entre letras al leer texto libre. */
export const MIN_LETRAS_PARA_TOLERAR = 5;
