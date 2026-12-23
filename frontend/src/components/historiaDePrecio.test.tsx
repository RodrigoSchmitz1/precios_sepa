// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FilasDePrecios } from "../pages/MismoProductoPage";
import type { PrecioEnCadena } from "../types";

/*
  El cambio de precio en el detalle (el de Mi compra esta en pages/ListaPage.test.tsx) (openspec historia-de-precio).
  Sin testing-library: react-dom y jsdom alcanzan.
*/

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;

beforeEach(() => {
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});

afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

describe("El detalle con el cambio de precio", () => {
  const precio = (cadena: string, precio_mediano: number, cambio: PrecioEnCadena["cambio"]): PrecioEnCadena => ({
    cadena,
    precio_mediano,
    precio_minimo: precio_mediano,
    precio_maximo: precio_mediano,
    sucursales: 80,
    precio_creible: true,
    fecha_precio: "2026-11-26",
    cambio,
  });

  it("la cadena que cambió lo dice con el precio anterior; las otras, nada", async () => {
    await act(async () => {
      raiz.render(
        <FilasDePrecios
          fechaDatos="2026-11-26"
          precios={[
            precio("Día", 3600, { precio_anterior: 4000, fecha: "2026-11-25", pct: -10 }),
            precio("Coto", 4300, { precio_anterior: 4000, fecha: "2026-11-20", pct: 7.5 }),
            precio("Carrefour", 4100, null),
          ]}
        />,
      );
    });
    const filas = [...contenedor.querySelectorAll("li")].map((li) => (li.textContent ?? "").replace(/[\u00a0\u202f]/g, " "));
    expect(filas[0]).toContain("Bajó 10% el 25/11 (antes $ 4.000)");
    expect(filas[1]).toContain("Subió 8% el 20/11 (antes $ 4.000)");
    expect(filas[2]).not.toMatch(/Subió|Bajó|sin cambios/i);
  });
});
