/*
  "Como se calcula" (openspec ayudante-fitness): de donde sale cada consejo, con
  sus fuentes. Un test verifica que cada consejo del catalogo tenga su entrada.
*/

export type FuenteDeConsejo = { id: string; titulo: string; como: string; fuente: string };

export const COMO_SE_CALCULA: FuenteDeConsejo[] = [
  { id: "aliento", titulo: "Comer bien", como: "Si en 3 de los últimos 7 días anotaste menos que el mínimo de calorías de tu perfil (1.500 kcal para hombres, 1.200 para mujeres), no te felicito ni te propongo bajar: te aliento a comer bien.", fuente: "Mínimos de Objetivo y progreso" },
  { id: "dia-alto", titulo: "Un día alto", como: "Si ayer cerraste 300 kcal o más arriba de tu meta, hoy no hay retos: arrancamos de nuevo.", fuente: "Tu meta de calorías" },
  { id: "proteina-cena", titulo: "Proteína en la cena", como: "Pasadas las 17, si no anotaste cena y te faltan 25 g o más de proteína para tu meta, te propongo hasta 3 opciones que lleguen: lo que comés seguido, menús que rinden y cortes con ensalada.", fuente: "Tu meta de proteína y las bases de nutrición (USDA)" },
  { id: "comida-floja", titulo: "Comida floja de proteína", como: "Si el desayuno o el almuerzo quedaron con menos del 60% de la proteína por comida (0,4 g por kilo, redondeado a 5 g, o 30 g sin peso), te sugiero con qué completar la próxima.", fuente: "Schoenfeld y Aragon (2018)" },
  { id: "verduras", titulo: "Verduras y fibra", como: "Desde las 16, si no anotaste ninguna verdura, o desde las 19 si llevás menos de 25 g de fibra.", fuente: "Referencia de 25 g de fibra por día" },
  { id: "llena-poco", titulo: "Lo que llena con pocas calorías", como: "Con el objetivo de bajar, o con menos del 25% de las calorías del día por delante, te sugiero alimentos de menos de 100 kcal cada 100 g. Digo \"barato\" solo si hay un precio: el tuyo, el de usuarios de tu zona (con 5 usuarios o más) o el promedio del INDEC para el GBA de los últimos 2 meses.", fuente: "Índice de saciedad de Holt (1995); precios promedio del INDEC" },
  { id: "semana-proteina", titulo: "Semana de proteína", como: "Con 4 días anotados y un promedio de al menos el 95% de tu meta de proteína.", fuente: "Tus comidas anotadas" },
  { id: "racha", titulo: "Constancia", como: "Desde 3 días seguidos con comidas anotadas.", fuente: "Tus comidas anotadas" },
  { id: "ritmo-peso", titulo: "Ritmo del peso", como: "Con tu perfil y 14 días de pesos, el ritmo por semana sale de la tendencia de tus pesos.", fuente: "Tendencia de tus pesos (Progreso)" },
  { id: "costo-semana", titulo: "Lo que costó comer", como: "El promedio por día de lo que anotaste con precio esta semana.", fuente: "Tus comidas con precio" },
];
