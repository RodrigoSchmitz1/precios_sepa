/* Lo tocado en esta visita: irse a otra seccion y volver no lo borra; recargar si. */
let guardado: { clave: object; estado: unknown } | null = null;

export function recordar<T>(clave: object, estado: T) {
  guardado = { clave, estado };
}

export function recuperar<T>(clave: object): T | null {
  return guardado?.clave === clave ? (guardado.estado as T) : null;
}

export function olvidarComunidad() {
  guardado = null;
}
