/*
  Comunidad (openspec comunidad-con-marcas-reales). La seccion real, con las
  marcas de los precios, se ve en desarrollo y compilando con VITE_COMUNIDAD=1.
  La demostracion con personas y premios inventados (/comunidad/demo) va aparte:
  solo en desarrollo o con VITE_COMUNIDAD_DEMO=1, y nunca en produccion. Apagada,
  ni se compila.
*/
export const COMUNIDAD_VISIBLE = import.meta.env.DEV || import.meta.env.VITE_COMUNIDAD === "1";
export const COMUNIDAD_DEMO = import.meta.env.DEV || import.meta.env.VITE_COMUNIDAD_DEMO === "1";
