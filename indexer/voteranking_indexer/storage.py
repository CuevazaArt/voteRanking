"""Dónde se guardan los archivos de las imágenes de los fans (docs/IMAGENES.md).

Hay dos lugares, y son dos cubos distintos de Cloudflare R2:

- `review`: lo que espera revisión y lo sellado. No tiene dirección pública:
  solo este servidor lo lee.
- `public`: lo aprobado, que Cloudflare sirve desde el dominio propio.

Así nada de lo que falta revisar tiene un enlace que se pueda pasar.
"""

from __future__ import annotations

from typing import Protocol

# Cuánto guarda una copia la red de Cloudflare y cada navegador. Es corto a
# propósito: una foto borrada deja de verse en este tiempo, como mucho.
PUBLIC_CACHE_SECONDS = 600


class Storage(Protocol):
    """Lo único que `Images` sabe del almacén. En las pruebas es un diccionario."""

    def put(self, place: str, key: str, data: bytes) -> None: ...
    def get(self, place: str, key: str) -> bytes: ...
    def delete(self, place: str, key: str) -> None: ...  # borrar lo que ya no está no falla


class R2Storage:
    """Cloudflare R2, por su interfaz compatible con S3."""

    def __init__(self, endpoint: str, key_id: str, secret: str, buckets: dict[str, str]) -> None:
        # Se importa aquí: con las imágenes apagadas no ocupa memoria.
        import boto3
        from botocore.config import Config

        self.buckets = buckets
        self.client = boto3.client(
            "s3", endpoint_url=endpoint, aws_access_key_id=key_id, aws_secret_access_key=secret, region_name="auto",
            config=Config(connect_timeout=5, read_timeout=20, retries={"max_attempts": 2},
                          s3={"addressing_style": "path"},
                          request_checksum_calculation="when_required",
                          response_checksum_validation="when_required"),
        )

    def put(self, place: str, key: str, data: bytes) -> None:
        self.client.put_object(
            Bucket=self.buckets[place], Key=key, Body=data, ContentType="image/webp",
            CacheControl=f"public, max-age={PUBLIC_CACHE_SECONDS}" if place == "public" else "private, no-store",
        )

    def get(self, place: str, key: str) -> bytes:
        return self.client.get_object(Bucket=self.buckets[place], Key=key)["Body"].read()

    def delete(self, place: str, key: str) -> None:
        self.client.delete_object(Bucket=self.buckets[place], Key=key)
