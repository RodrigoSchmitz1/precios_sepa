/** Un filtro de la pagina de una categoria o de un super: "Lavandina · 12". */
export default function ChipFiltro({ activo, onClick, texto }: { activo: boolean; onClick: () => void; texto: string }) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors ${
        activo ? "border-marca bg-marca-tenue text-marca font-semibold" : "border-linea-fuerte text-tinta-media hover:bg-papel-hundido"
      }`}
    >
      {texto}
    </button>
  );
}
