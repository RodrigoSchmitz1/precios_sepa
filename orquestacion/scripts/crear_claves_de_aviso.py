"""Crea el par de claves del aviso de promo bancaria (openspec aviso-de-promo-bancaria).

La privada va por la entrada estandar directo a Secret Manager: no se imprime ni
se escribe en disco. Solo se muestra la publica, que es la que ve el navegador.
Se corre una sola vez: si la clave cambia, todos tienen que activar de nuevo.

    api/venv/Scripts/python.exe orquestacion/scripts/crear_claves_de_aviso.py
"""

from __future__ import annotations

import base64
import shutil
import subprocess
import sys

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec

PROYECTO = "proyecto-precios-504221"
SECRETO = "avisos-vapid-privada"


def en_base64(datos: bytes) -> str:
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode()


def main() -> int:
    gcloud = shutil.which("gcloud")
    if not gcloud:
        print("No encuentro gcloud.")
        return 1
    clave = ec.generate_private_key(ec.SECP256R1())
    privada = en_base64(clave.private_numbers().private_value.to_bytes(32, "big"))
    publica = en_base64(
        clave.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    )
    # "create" falla si el secreto ya existe: no pisa una clave en uso.
    resultado = subprocess.run(
        [gcloud, "secrets", "create", SECRETO, "--project", PROYECTO, "--replication-policy", "automatic", "--data-file", "-"],
        input=privada.encode(),
        capture_output=True,
    )
    if resultado.returncode != 0:
        print(resultado.stderr.decode(errors="replace").replace(privada, "<clave>"))
        return resultado.returncode
    print(f"Secreto {SECRETO} creado.")
    print(f"AVISOS_VAPID_PUBLICA={publica}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
