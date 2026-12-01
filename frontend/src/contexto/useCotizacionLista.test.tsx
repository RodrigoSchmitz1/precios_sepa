// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cotizarLista } from "../api/client";
import type { ResultadoLista } from "../types";
import { claveDeCotizacion, reiniciarCotizacionesParaTests, useCotizacionLista } from "./useCotizacionLista";

/* La cotización compartida (openspec diseno-v2). */

vi.mock("../api/client", () => ({ cotizarLista: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const R = { productos: [], no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null } as ResultadoLista;
const CLAVE = claveDeCotizacion([{ id_producto: "1", nombre: "Yerba", cantidad: 1 }], ["Dia"]);

function Uso({ etiqueta }: { etiqueta: string }) {
  const r = useCotizacionLista(CLAVE);
  return <p>{etiqueta}:{r ? "listo" : "esperando"}</p>;
}

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  reiniciarCotizacionesParaTests();
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
  vi.mocked(cotizarLista).mockResolvedValue(R);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  vi.clearAllMocks();
});

describe("useCotizacionLista", () => {
  it("dos componentes con la misma lista hacen un solo pedido", async () => {
    await act(async () => raiz.render(<><Uso etiqueta="a" /><Uso etiqueta="b" /></>));
    expect(contenedor.textContent).toBe("a:listob:listo");
    expect(cotizarLista).toHaveBeenCalledTimes(1);
  });

  it("con la lista vacía no pide nada", () => {
    expect(claveDeCotizacion([], ["Dia"])).toBe("");
  });
});
