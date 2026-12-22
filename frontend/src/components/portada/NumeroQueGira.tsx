/*
  El descuento gigante de las destacadas: cada cifra es una columna que gira. Los
  numeros van como contenido de CSS (.rollo en index.css): no quedan en el texto
  de la pagina, donde el descuento ya se dice junto a la promo.
*/
export default function NumeroQueGira({ texto, className }: { texto: string; className: string }) {
  return (
    <span aria-hidden="true" className={`cifra flex justify-center ${className}`}>
      {[...texto].map((c, i) =>
        /\d/.test(c) ? (
          // La clave cuenta desde la derecha: las unidades siguen siendo la misma columna.
          <span key={`d${texto.length - i}`} className="rollo">
            <span style={{ transform: `translateY(-${Number(c) * 10}%)`, transitionDelay: `${i * 45}ms` }} />
          </span>
        ) : (
          <span key={`s${texto.length - i}`} className="block h-[0.8em] leading-[0.8em]">
            {c}
          </span>
        ),
      )}
    </span>
  );
}
