/*
  De un gasto dictado ("nafta, cuarenta y dos mil") a su monto y su descripcion
  (openspec cuentas-compartidas-con-estilo-nuevo, decision 10). Se interpreta en
  el telefono: no tiene costo y no guarda nada, solo completa la hoja.
*/
import { normalizar } from "./texto";

export const QUE_FUE = ["Comida", "Nafta", "Súper", "Alojamiento", "Salida"] as const;

export type GastoDictado = { monto: number | null; descripcion: string };

const NUMEROS: Record<string, number> = {
  cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9,
  diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19,
  veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25,
  veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29,
  treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600,
  setecientos: 700, ochocientos: 800, novecientos: 900,
  doscientas: 200, trescientas: 300, cuatrocientas: 400, quinientas: 500, seiscientas: 600, setecientas: 700, ochocientas: 800, novecientas: 900,
};
const MILES = new Set(["mil", "luca", "lucas"]);
const MILLONES = new Set(["millon", "millones", "palo", "palos"]);
/** No cuentan como descripcion si quedan en una punta. */
const DE_RELLENO = new Set(["de", "del", "en", "por", "para", "y", "a", "fue", "fueron", "son", "salio", "pague", "gaste", "pagamos", "gastamos", "anota", "anotar", "el", "la", "los", "las", "un", "una"]);
const CIFRAS = /^\d+(?:\.\d{3})*(?:,\d{1,2})?$/;

type Palabra = { texto: string; clave: string };
type Frase = { desde: number; hasta: number; valor: number; deDinero: boolean };

const esEscala = (c: string) => MILES.has(c) || MILLONES.has(c);

/** El numero que empieza en `desde`, o null si ahi no empieza uno. */
function leerFrase(p: Palabra[], desde: number): Frase | null {
  let total = 0;
  let actual = 0;
  let escala = 0;
  let conEscala = false;
  let cifras = false;
  let i = desde;
  for (; i < p.length; i++) {
    const c = p[i].clave;
    const antes = i > desde ? p[i - 1].clave : "";
    const despues = p[i + 1]?.clave ?? "";
    if (CIFRAS.test(c)) {
      // Unas cifras abren un numero nuevo, salvo despues de "mil" o "millón".
      if (i > desde && !esEscala(antes)) break;
      actual += Number(c.replace(/\./g, "").replace(",", "."));
      cifras = true;
    } else if (MILES.has(c)) {
      total += (actual || 1) * 1000;
      actual = 0;
      escala = 1000;
      conEscala = true;
    } else if (MILLONES.has(c)) {
      total += (actual || 1) * 1e6;
      actual = 0;
      escala = 1e6;
      conEscala = true;
    } else if (c in NUMEROS) {
      // Despues de unas cifras solo puede venir "mil" o "millón".
      if (cifras && !esEscala(antes)) break;
      actual += NUMEROS[c];
    } else if (c === "medio" && i === desde && MILLONES.has(despues)) {
      actual = 0.5;
    } else if (c === "y" && i > desde && despues === "medio" && esEscala(antes)) {
      total += escala / 2;
      i++;
    } else if (c === "y" && i > desde && (NUMEROS[antes] ?? 0) >= 30 && (NUMEROS[antes] ?? 0) % 10 === 0 && (NUMEROS[despues] ?? 0) >= 1 && NUMEROS[despues] <= 9) {
      continue;
    } else break;
  }
  if (i === desde) return null;
  const signo = p[desde - 1]?.clave === "$";
  const pesos = p[i]?.clave === "pesos" || p[i]?.clave === "peso";
  return { desde: signo ? desde - 1 : desde, hasta: pesos ? i + 1 : i, valor: Math.round((total + actual) * 100) / 100, deDinero: signo || pesos || conEscala };
}

export function interpretarGasto(dicho: string): GastoDictado {
  const palabras: Palabra[] = dicho
    .replace(/\$/g, " $ ")
    .split(/\s+/)
    .map((t) => t.replace(/^[,.;:¡!¿?"“”]+|[,.;:¡!¿?"“”]+$/g, ""))
    .filter(Boolean)
    .map((texto) => ({ texto, clave: normalizar(texto) }));

  const frases: Frase[] = [];
  for (let i = 0; i < palabras.length; i++) {
    const f = leerFrase(palabras, i);
    if (!f) continue;
    frases.push(f);
    i = Math.max(i, f.hasta - 1);
  }
  // Un numero chico y suelto no es plata: "dos pizzas", "un asado".
  const posibles = frases.filter((f) => (f.deDinero || f.valor >= 100) && f.valor > 0 && f.valor <= 1e9);
  const elegida = posibles.find((f) => f.deDinero) ?? posibles.sort((a, b) => b.valor - a.valor)[0];

  const resto = elegida ? [...palabras.slice(0, elegida.desde), ...palabras.slice(elegida.hasta)] : [...palabras];
  while (resto.length && (DE_RELLENO.has(resto[0].clave) || resto[0].clave === "$")) resto.shift();
  while (resto.length && (DE_RELLENO.has(resto[resto.length - 1].clave) || resto[resto.length - 1].clave === "$")) resto.pop();
  const texto = resto.map((p) => p.texto).join(" ");
  const sugerida = QUE_FUE.find((q) => normalizar(q) === normalizar(texto));
  const descripcion = sugerida ?? (texto ? (texto.charAt(0).toLocaleUpperCase("es") + texto.slice(1)).slice(0, 60) : "");
  return { monto: elegida?.valor ?? null, descripcion };
}
