"""Almacenamiento de las cuentas y los hogares (openspec gastos-compartidos).

Una interfaz minima de documentos, con dos implementaciones:

- AlmacenMemoria: un diccionario con un candado. La usan los tests y el
  recorrido local, sin red ni credenciales.
- AlmacenFirestore: Firestore nativo. google.cloud.firestore se importa recien
  al crearlo, asi que con el interruptor apagado la API no paga su memoria.

Todo lo que importa (membresia, topes, versiones) vive en cuenta.py y
espacio.py, escrito una sola vez contra esta interfaz. Las rutas son de
Firestore: "cuentas", "espacios/{id}/registros".

Las consultas usan un solo filtro (igualdad, rango o array_contains) para no
necesitar indices compuestos. Dentro de una transaccion, como en Firestore,
primero se lee y despues se escribe.
"""

from __future__ import annotations

import copy
import threading
import uuid
from typing import Any, Callable, Iterable

Filtro = tuple[str, str, Any]

_OPERADORES: dict[str, Callable[[Any, Any], bool]] = {
    "==": lambda a, b: a == b,
    "<": lambda a, b: a is not None and a < b,
    ">": lambda a, b: a is not None and a > b,
    "array_contains": lambda a, b: isinstance(a, list) and b in a,
}


class Transaccion:
    """Lo que ve la funcion de una transaccion: leer, y despues escribir."""

    def get(self, ruta: str, id_doc: str) -> dict | None: ...
    def set(self, ruta: str, id_doc: str, datos: dict) -> None: ...
    def delete(self, ruta: str, id_doc: str) -> None: ...


class AlmacenMemoria:
    def __init__(self):
        self._datos: dict[str, dict[str, dict]] = {}
        self._candado = threading.RLock()
        # Cuantas lecturas y escrituras se hicieron: los tests miden con esto.
        self.lecturas = 0
        self.escrituras = 0

    # -- lectura ------------------------------------------------------------
    def get(self, ruta: str, id_doc: str) -> dict | None:
        with self._candado:
            self.lecturas += 1
            doc = self._datos.get(ruta, {}).get(id_doc)
            return copy.deepcopy(doc) if doc is not None else None

    def query(self, ruta: str, filtro: Filtro | None = None, orden: str | None = None, limite: int | None = None) -> list[tuple[str, dict]]:
        with self._candado:
            filas = list(self._datos.get(ruta, {}).items())
            if filtro:
                campo, op, valor = filtro
                filas = [(i, d) for i, d in filas if _OPERADORES[op](d.get(campo), valor)]
            if orden:
                filas.sort(key=lambda f: (f[1].get(orden) is None, f[1].get(orden)))
            if limite is not None:
                filas = filas[:limite]
            self.lecturas += max(1, len(filas))
            return [(i, copy.deepcopy(d)) for i, d in filas]

    # -- escritura ----------------------------------------------------------
    def set(self, ruta: str, id_doc: str, datos: dict) -> None:
        with self._candado:
            self.escrituras += 1
            self._datos.setdefault(ruta, {})[id_doc] = copy.deepcopy(datos)

    def add(self, ruta: str, datos: dict) -> str:
        id_doc = uuid.uuid4().hex
        self.set(ruta, id_doc, datos)
        return id_doc

    def delete(self, ruta: str, id_doc: str) -> None:
        with self._candado:
            self.escrituras += 1
            self._datos.get(ruta, {}).pop(id_doc, None)

    def incrementar(self, ruta: str, id_doc: str, campos: dict[str, int]) -> None:
        with self._candado:
            self.escrituras += 1
            doc = self._datos.setdefault(ruta, {}).setdefault(id_doc, {})
            for campo, n in campos.items():
                doc[campo] = doc.get(campo, 0) + n

    def transaccion(self, funcion: Callable[[Transaccion], Any]) -> Any:
        """Corre la funcion con las escrituras en espera: si falla, no se aplica nada."""
        with self._candado:
            pendientes: list[tuple[str, str, dict | None]] = []
            almacen = self

            class _T(Transaccion):
                def get(self, ruta, id_doc):
                    if pendientes:
                        raise RuntimeError("En una transaccion se lee antes de escribir")
                    return almacen.get(ruta, id_doc)

                def set(self, ruta, id_doc, datos):
                    pendientes.append((ruta, id_doc, copy.deepcopy(datos)))

                def delete(self, ruta, id_doc):
                    pendientes.append((ruta, id_doc, None))

            resultado = funcion(_T())
            for ruta, id_doc, datos in pendientes:
                if datos is None:
                    self.delete(ruta, id_doc)
                else:
                    self.set(ruta, id_doc, datos)
            return resultado

    def borrar_muchos(self, ruta: str, ids: Iterable[str]) -> None:
        for id_doc in ids:
            self.delete(ruta, id_doc)

    # Solo para tests: todo lo guardado, para buscar datos que no deberian estar.
    def volcado(self) -> dict:
        with self._candado:
            return copy.deepcopy(self._datos)


class AlmacenFirestore:
    """Firestore nativo, base (default). Mismo contrato que AlmacenMemoria."""

    TANDA = 400  # Firestore acepta hasta 500 escrituras por lote.

    def __init__(self, proyecto: str, credenciales=None):
        from google.cloud import firestore  # import diferido: cuesta memoria

        self._firestore = firestore
        self._cliente = firestore.Client(project=proyecto, credentials=credenciales)

    def _col(self, ruta: str):
        return self._cliente.collection(ruta)

    def get(self, ruta, id_doc):
        doc = self._col(ruta).document(id_doc).get()
        return doc.to_dict() if doc.exists else None

    def query(self, ruta, filtro=None, orden=None, limite=None):
        from google.cloud.firestore_v1.base_query import FieldFilter

        q = self._col(ruta)
        if filtro:
            campo, op, valor = filtro
            q = q.where(filter=FieldFilter(campo, op, valor))
        if orden:
            q = q.order_by(orden)
        if limite is not None:
            q = q.limit(limite)
        return [(d.id, d.to_dict()) for d in q.stream()]

    def set(self, ruta, id_doc, datos):
        self._col(ruta).document(id_doc).set(datos)

    def add(self, ruta, datos):
        _, ref = self._col(ruta).add(datos)
        return ref.id

    def delete(self, ruta, id_doc):
        self._col(ruta).document(id_doc).delete()

    def incrementar(self, ruta, id_doc, campos):
        self._col(ruta).document(id_doc).set({c: self._firestore.Increment(n) for c, n in campos.items()}, merge=True)

    def transaccion(self, funcion):
        cliente = self._cliente
        col = self._col

        @self._firestore.transactional
        def correr(t):
            class _T(Transaccion):
                def get(self, ruta, id_doc):
                    doc = col(ruta).document(id_doc).get(transaction=t)
                    return doc.to_dict() if doc.exists else None

                def set(self, ruta, id_doc, datos):
                    t.set(col(ruta).document(id_doc), datos)

                def delete(self, ruta, id_doc):
                    t.delete(col(ruta).document(id_doc))

            return funcion(_T())

        return correr(cliente.transaction())

    def borrar_muchos(self, ruta, ids):
        ids = list(ids)
        for i in range(0, len(ids), self.TANDA):
            lote = self._cliente.batch()
            for id_doc in ids[i : i + self.TANDA]:
                lote.delete(self._col(ruta).document(id_doc))
            lote.commit()
