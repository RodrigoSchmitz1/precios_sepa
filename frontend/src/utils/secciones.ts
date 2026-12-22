/*
  Las secciones del sitio, en un solo lugar: el menu de la computadora, la
  barra del celular y la hoja "Mas" leen de aca (openspec
  mis-gastos-y-barra-nueva).

  La barra del celular (openspec estilo-nuevo-e-inicio): Inicio, Gastos, el
  boton de escanear en el centro, Fitness y Mi compra. Con Comunidad visible,
  Comunidad ocupa el lugar de Mi compra, que pasa a "Mas". Tarjetas y Buscar
  estan en "Mas", arriba a la derecha. Ver docs/DECISIONES.md.
*/

import {
  CalendarDays, ChartColumn, CreditCard, Flame, Handshake, House, Info, Lock, Salad, Search, ShoppingCart, Tag, Wallet,
  type LucideIcon,
} from "lucide-react";
import { COMUNIDAD_VISIBLE } from "./comunidad";

export type Seccion = { ruta: string; nombre: string; corto: string; icono: LucideIcon };

/** El menu de arriba, en la computadora: todas las secciones. */
export const SECCIONES: Seccion[] = [
  { ruta: "/", nombre: "Promos", corto: "Promos", icono: Flame },
  { ruta: "/mismo-producto", nombre: "Mismo producto", corto: "Buscar", icono: Search },
  { ruta: "/fitness", nombre: "Fitness", corto: "Fitness", icono: Salad },
  { ruta: "/lista", nombre: "Mi compra", corto: "Mi compra", icono: ShoppingCart },
  { ruta: "/gastos", nombre: "Mis gastos", corto: "Mis gastos", icono: Wallet },
  { ruta: "/tarjeta", nombre: "Tarjetas", corto: "Tarjetas", icono: CreditCard },
  { ruta: "/quien-gana", nombre: "Más barato", corto: "Barato", icono: Tag },
  { ruta: "/inflacion", nombre: "Inflación", corto: "Inflación", icono: ChartColumn },
];

const INICIO: Seccion = { ruta: "/", nombre: "Inicio", corto: "Inicio", icono: House };
const GASTOS: Seccion = { ruta: "/gastos", nombre: "Mis gastos", corto: "Gastos", icono: Wallet };
const FITNESS: Seccion = { ruta: "/fitness", nombre: "Fitness", corto: "Fitness", icono: Salad };
const MI_COMPRA: Seccion = { ruta: "/lista", nombre: "Mi compra", corto: "Mi compra", icono: ShoppingCart };
const COMUNIDAD: Seccion = { ruta: "/comunidad", nombre: "Comunidad", corto: "Comunidad", icono: Handshake };

/** La barra de abajo, en el celular: dos a cada lado del boton de escanear. */
export function barraCelular(conComunidad: boolean): Seccion[] {
  return [INICIO, GASTOS, FITNESS, conComunidad ? COMUNIDAD : MI_COMPRA];
}
export const BARRA_CELULAR = barraCelular(COMUNIDAD_VISIBLE);

/** Adonde lleva el boton central de la barra: cargar un gasto en Mis gastos. */
export const RUTA_CARGAR_TICKET = "/gastos?cargar=1";

/** Lo que abre "Mas" en el celular. */
export function menuMas(conComunidad: boolean): Seccion[] {
  return [
    { ruta: "/mes", nombre: "Tu mes", corto: "Tu mes", icono: CalendarDays },
    { ruta: "/tarjeta", nombre: "Tarjetas", corto: "Tarjetas", icono: CreditCard },
    { ruta: "/mismo-producto", nombre: "Buscar", corto: "Buscar", icono: Search },
    ...(conComunidad ? [MI_COMPRA] : []),
    { ruta: "/quien-gana", nombre: "Más barato", corto: "Barato", icono: Tag },
    { ruta: "/inflacion", nombre: "Inflación", corto: "Inflación", icono: ChartColumn },
    { ruta: "/como-se-calcula", nombre: "Cómo se calcula", corto: "Cómo se calcula", icono: Info },
    { ruta: "/privacidad", nombre: "Privacidad", corto: "Privacidad", icono: Lock },
  ];
}
export const MENU_MAS = menuMas(COMUNIDAD_VISIBLE);

/** "Mas" queda marcado cuando la pagina abierta es una de las suyas. Tarjetas no: ahi se marca Gastos. */
export function rutaDeMas(pathname: string): boolean {
  return MENU_MAS.some((s) => s.ruta !== "/tarjeta" && (pathname === s.ruta || pathname.startsWith(s.ruta + "/")));
}
