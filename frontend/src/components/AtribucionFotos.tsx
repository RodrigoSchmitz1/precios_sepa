/* La atribucion que pide la licencia de las fotos (CC BY-SA, openspec diseno-v2). */
export default function AtribucionFotos() {
  return (
    <p className="text-[11px] text-tinta-suave mt-2">
      Fotos de productos:{" "}
      <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer" className="underline underline-offset-2">
        Open Food Facts
      </a>{" "}
      (CC BY-SA).
    </p>
  );
}
