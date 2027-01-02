import { useEffect, useState } from "react";
import { pedir } from "../../api/cuentas";
import { useCuenta } from "../../contexto/cuenta";
import { aceptarAvisoDeCompartir, avisoDeCompartirVisto, type ProductoPropio } from "../../utils/comidasGuardadas";
import { appleListo, type Proveedor } from "../../utils/sesion";

/* "Compartir la tabla" de un producto propio con codigo (openspec
   registro-de-comidas). Solo se muestra con las tablas compartidas y las cuentas
   prendidas; lo que se acepta lo decide la API (api/tablas_usuarios.py). */

type Paso = "listo" | "aviso" | "sesion" | "mandando" | "compartida";

export default function CompartirTabla({ producto }: { producto: ProductoPropio }) {
  const { activo, cuenta, consultar, iniciar, ocupado, aviso } = useCuenta();
  const [paso, setPaso] = useState<Paso>("listo");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    consultar();
  }, [consultar]);

  if (!activo || !producto.codigo) return null;

  const mandar = async () => {
    setPaso("mandando");
    try {
      await pedir("/tablas-de-usuarios", { codigo: producto.codigo, tabla: producto.tabla });
      setPaso("compartida");
    } catch (e) {
      setError((e as Error).message);
      setPaso("listo");
    }
  };

  const tocar = () => {
    setError(null);
    if (!cuenta) return setPaso("sesion");
    if (!avisoDeCompartirVisto()) return setPaso("aviso");
    void mandar();
  };

  const boton = (proveedor: Proveedor, texto: string) => (
    <button
      type="button"
      disabled={ocupado}
      onClick={() => void iniciar(proveedor).then(() => setPaso("listo"))}
      className="rounded-xl border border-linea-fuerte bg-papel text-sm font-bold text-tinta px-4 py-2.5 min-h-11"
    >
      {texto}
    </button>
  );

  if (paso === "compartida") return <p role="status" className="text-sm text-ahorro">Gracias: la tabla quedó compartida.</p>;

  return (
    <div className="space-y-2">
      {paso === "sesion" && !cuenta ? (
        <>
          <p className="text-sm text-tinta">Para compartir la tabla hay que iniciar sesión.</p>
          <div className="flex flex-wrap gap-2">
            {boton("google", "Continuar con Google")}
            {appleListo() && boton("apple", "Continuar con Apple")}
          </div>
        </>
      ) : paso === "aviso" ? (
        <>
          <p className="text-sm text-tinta">La tabla queda a la vista de todos, sin tu nombre.</p>
          <button
            type="button"
            onClick={() => {
              aceptarAvisoDeCompartir();
              void mandar();
            }}
            className="rounded-xl fondo-marca text-white text-sm font-bold px-4 py-2.5 min-h-11"
          >
            Entendido, compartir
          </button>
        </>
      ) : (
        <button type="button" disabled={paso === "mandando"} onClick={tocar} className="text-sm font-bold text-marca underline underline-offset-2 py-1">
          {paso === "mandando" ? "Compartiendo…" : "Compartir la tabla"}
        </button>
      )}
      {(error || (!cuenta && aviso)) && (
        <p role="alert" className="text-sm text-alerta">
          {error || aviso}
        </p>
      )}
    </div>
  );
}
