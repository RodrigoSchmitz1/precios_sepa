import { useLayoutEffect, useRef, type InputHTMLAttributes } from "react";
import { ponerPuntos, posicionTrasPuntos, sinPuntoBorrado } from "./monto";

/*
  Un campo de pesos que pone los puntos de miles mientras se escribe
  ("12.000.000" en vez de "12000000"). El texto que devuelve se lee con
  leerMonto, igual que antes. El cursor queda donde se estaba escribiendo,
  aunque los puntos se muevan.
*/
export default function CampoMonto({
  valor,
  onCambiar,
  ...resto
}: { valor: string; onCambiar: (texto: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "inputMode">) {
  const campo = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null);

  useLayoutEffect(() => {
    const el = campo.current;
    if (el && cursor.current != null && document.activeElement === el) el.setSelectionRange(cursor.current, cursor.current);
    cursor.current = null;
  }, [valor]);

  return (
    <input
      {...resto}
      ref={campo}
      inputMode="decimal"
      autoComplete="off"
      value={valor}
      onChange={(e) => {
        const tipo = (e.nativeEvent as InputEvent).inputType;
        const { crudo, posicion } = sinPuntoBorrado(valor, e.target.value, e.target.selectionStart ?? e.target.value.length, tipo);
        const formateado = ponerPuntos(crudo);
        cursor.current = posicionTrasPuntos(crudo, posicion, formateado);
        onCambiar(formateado);
      }}
    />
  );
}
