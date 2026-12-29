## Fuente

USDA SR28 ASCII, `FOOD_DES.txt` (dominio público), columna Refuse y su descripción. Se usa solo la parte de **hueso**, no la piel ni la grasa. Cada fila se cruzó con las calorías, proteínas y grasas que ya usa la app.

| Corte | NDB | Hueso | Nota |
|---|---|---|---|
| Pata (con y sin piel) | 05071 | 33 | 05066 dice 66: repite dos veces el mismo 33 % |
| Pata muslo | 05075 / 05080 | 27 | |
| Alitas | 05100 | 38 | "hueso y tejido conectivo" |
| Pollo entero | 05006 / 05011 | 32 | |
| Osobuco | 13227 | 34 | el Refuse total es 40: 34 hueso + 6 grasa |
| Asado de tira | 13147 | 27 | la fila de la app es la costilla sin hueso (23130); el hueso sale de la costilla con hueso |
| Muslo | 05091 / 05096 | sin dato | SR28 da 0 %: queda como estaba |

La pechuga con piel no se toca: en el mostrador se vende mayormente deshuesada.

## Cuenta

`gramosComprados`: primero el cocido se lleva a crudo por proteína y después se divide por (1 − hueso). `rindeDe` arma el rinde desde la base para todos los que anotan.

## Anotaciones guardadas

No se migra nada: sin `rinde.hueso` la cuenta es la de antes. Una copia nueva (recientes, copiar día, comida guardada, opción del ayudante) o un precio que se carga ahora sí llevan el hueso (`conHueso`), y el detalle lo dice.
