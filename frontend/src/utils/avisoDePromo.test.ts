import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PromoBancaria } from "../types";
import { elegirPromo, type PreferenciasDeAviso } from "./avisoDePromo";
import { nombreCadena } from "./nombres";

// Se lee al correr: la imagen compila el frontend sin la carpeta api/.
const archivo = JSON.parse(readFileSync("../api/fixtures/aviso_de_promo.json", "utf-8")) as {
  casos: { nombre: string; promos: unknown; preferencias: unknown; hoy: string; ultimo_aviso: string | null; esperado: unknown }[];
  nombres: Record<string, string>;
};

/* Los mismos casos que prueba el servidor (openspec aviso-de-promo-bancaria). */
describe("que promo se avisa", () => {
  for (const caso of archivo.casos) {
    it(caso.nombre, () => {
      const elegida = elegirPromo(
        caso.promos as unknown as PromoBancaria[],
        caso.preferencias as PreferenciasDeAviso,
        caso.hoy,
        caso.ultimo_aviso,
      );
      expect(elegida && { id: elegida.promo.id, fecha: elegida.fecha, cadena: elegida.cadena }).toEqual(caso.esperado);
    });
  }

  it("cada super se escribe como en pantalla", () => {
    for (const [cadena, nombre] of Object.entries(archivo.nombres)) expect(nombreCadena(cadena)).toBe(nombre);
  });
});
