/* Las fuentes de las fotos: los catalogos de los super y Open Food Facts, cuya licencia (CC BY-SA) pide nombrarla (openspec diseno-v2, fotos-de-los-supers). */
export default function AtribucionFotos() {
  return (
    <p className="text-[11px] text-tinta-suave mt-2">
      Fotos de productos: catálogos de los supermercados y{" "}
      <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" className="py-[5px] underline underline-offset-2">
        Open Food Facts
      </a>{" "}
      (CC BY-SA).
    </p>
  );
}
