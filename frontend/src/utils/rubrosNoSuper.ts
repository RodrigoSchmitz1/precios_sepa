/* Los rubros de los gastos que no son del súper (openspec gastos-compartidos), en un solo lugar. */
export const RUBROS_NO_SUPER = [
  { clave: "alquiler", nombre: "Alquiler y expensas", icono: "🏠" },
  { clave: "servicios", nombre: "Servicios", icono: "💡" },
  { clave: "delivery", nombre: "Delivery y comida", icono: "🛵" },
  { clave: "salidas", nombre: "Salidas", icono: "🎉" },
  { clave: "transporte", nombre: "Transporte", icono: "🚌" },
  { clave: "salud", nombre: "Salud", icono: "🩺" },
  { clave: "hogar", nombre: "Casa y arreglos", icono: "🛠️" },
  { clave: "mascotas", nombre: "Veterinaria y mascotas", icono: "🐾" },
  { clave: "otros", nombre: "Otros gastos", icono: "🧾" },
] as const;
