/*
  Comunidad (openspec comunidad-como-red-social). Todavia no hay ninguna marca,
  asi que todo es de ejemplo y la seccion solo se ve en desarrollo (o compilando
  con VITE_COMUNIDAD=1). En produccion y en la app de Android no aparece: no se
  muestran premios que no existen. Las reglas y los ejemplos viven en
  components/comunidad, para que no pesen en la primera descarga.
*/
export const COMUNIDAD_VISIBLE = import.meta.env.DEV || import.meta.env.VITE_COMUNIDAD === "1";
