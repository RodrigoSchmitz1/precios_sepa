/*
  Las secciones del sitio, en un solo lugar: el menu de la computadora, la
  barra del celular (los mismos botones) y la hoja "Mas" leen de aca (openspec
  mis-gastos-y-barra-nueva).

  La barra del celular (2027-01-01): Inicio, Mi compra, Ticket en el centro,
  Gastos y Fitness. Tarjetas esta solo adentro de Gastos, como su otra pestaña.
  Comunidad, cuando este visible, se abre desde "Mas".
  Buscar vive adentro de Mi compra (openspec mi-compra-con-buscar). Ver
  docs/DECISIONES.md.
*/

import {
  CalendarDays, ChartColumn, Handshake, House, Info, Lock, ReceiptText, Salad, ShoppingCart, Tag, Wallet,
  type LucideIcon,
} from "lucide-react";

export type Seccion = { ruta: string; nombre: string; corto: string; icono: LucideIcon };

const INICIO: Seccion = { ruta: "/", nombre: "Inicio", corto: "Inicio", icono: House };
const GASTOS: Seccion = { ruta: "/gastos", nombre: "Mis gastos", corto: "Gastos", icono: Wallet };
const FITNESS: Seccion = { ruta: "/fitness", nombre: "Fitness", corto: "Fitness", icono: Salad };
const MI_COMPRA: Seccion = { ruta: "/lista", nombre: "Mi compra", corto: "Mi compra", icono: ShoppingCart };
const COMUNIDAD: Seccion = { ruta: "/comunidad", nombre: "Comunidad", corto: "Comunidad", icono: Handshake };

/** Adonde lleva "Ticket": cargar un gasto en Mis gastos. */
export const RUTA_CARGAR_TICKET = "/gastos?cargar=1";

const TICKET: Seccion = { ruta: RUTA_CARGAR_TICKET, nombre: "Ticket", corto: "Ticket", icono: ReceiptText };

/** La barra de abajo y el menu de la computadora: el tercero, al centro, es Ticket. */
export const BARRA: Seccion[] = [INICIO, MI_COMPRA, TICKET, GASTOS, FITNESS];

/*
  Pantallas que se abren desde una seccion de la barra y la dejan marcada:
  Ofertas es la segunda parte de Inicio, Tarjetas la otra pestaña de Gastos y el
  detalle de un producto se abre desde Mi compra.
*/
const PARTE_DE: Record<string, string> = { "/ofertas": "/", "/tarjeta": "/gastos", "/gastos/hogar": "/gastos", "/mismo-producto": "/lista" };
/** Las direcciones que en el celular muestran la pantalla de Ofertas. */
export const esOfertas = (pathname: string): boolean => pathname === "/ofertas" || pathname.startsWith("/promos/");

/** Si la pantalla abierta es parte de `ruta`. */
export const esParteDe = (pathname: string, ruta: string): boolean =>
  (PARTE_DE[pathname.startsWith("/promos/") ? "/ofertas" : pathname] ?? (pathname.startsWith("/especial/") ? "/gastos" : undefined)) === ruta;

/** Lo que abre "Mas" en el celular. */
export function menuMas(conComunidad: boolean): Seccion[] {
  return [
    { ruta: "/mes", nombre: "Tu mes", corto: "Tu mes", icono: CalendarDays },
    ...(conComunidad ? [COMUNIDAD] : []),
    { ruta: "/quien-gana", nombre: "Más barato", corto: "Barato", icono: Tag },
    { ruta: "/inflacion", nombre: "Inflación", corto: "Inflación", icono: ChartColumn },
    { ruta: "/como-se-calcula", nombre: "Cómo se calcula", corto: "Cómo se calcula", icono: Info },
    { ruta: "/privacidad", nombre: "Privacidad", corto: "Privacidad", icono: Lock },
  ];
}

/** "Mas" queda marcado cuando la pagina abierta es una de las suyas. */
export function rutaDeMas(pathname: string): boolean {
  return menuMas(true).some((s) => pathname === s.ruta || pathname.startsWith(s.ruta + "/"));
}
