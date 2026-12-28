"""Copia los secretos de voteRanking desde Bitwarden Secrets Manager a Render y Vercel.

Es la "opción C" de la propuesta de secretos: Bitwarden es la fuente de verdad y
este script, corrido a mano desde tu equipo, escribe cada valor como variable de
la plataforma que lo usa. Los servicios no dependen de Bitwarden para arrancar.

Uso (PowerShell, desde la raíz del repositorio):

    python herramientas/secretos/sincronizar.py            # solo muestra el plan
    python herramientas/secretos/sincronizar.py --aplicar  # escribe en Render y Vercel
    python herramientas/secretos/sincronizar.py --aplicar --publicar  # y vuelve a publicar Render

Variables que lee de tu sesión (nunca de un archivo del repositorio):

- BWS_ACCESS_TOKEN: token de la cuenta de máquina que lee el proyecto de Bitwarden.
  Lo usa el CLI ``bws`` directamente; este script no lo toca.
- RENDER_API_KEY: clave de API de Render. Solo con --aplicar si hay destinos en Render.
- VERCEL_TOKEN: token de Vercel. Solo con --aplicar si hay destinos en Vercel.

El script nunca imprime valores de secretos. Solo usa la biblioteca estándar de
Python y llama al CLI ``bws`` como programa aparte (no usa el SDK de Bitwarden).
La guía completa es del equipo y no vive en este repositorio.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

CONFIG_POR_DEFECTO = Path(__file__).with_name("destinos.json")
RENDER_API = "https://api.render.com/v1"
VERCEL_API = "https://api.vercel.com"
TIPOS_VERCEL = {"sensitive", "encrypted", "plain"}
ENTORNOS_VERCEL = {"production", "preview", "development"}
MARCADOR = "PON_AQUI"


class ErrorSecretos(Exception):
    """Fallo que se explica al usuario sin mostrar ningún valor."""


@dataclass(frozen=True)
class Destino:
    plataforma: str  # "render" o "vercel"
    servicio: str = ""  # Render: id del servicio (srv-...)
    proyecto: str = ""  # Vercel: id o nombre del proyecto
    equipo: str = ""  # Vercel: id del equipo (opcional)
    entornos: tuple[str, ...] = ()  # Vercel: production, preview, development
    tipo: str = "sensitive"  # Vercel: sensitive (Secret), encrypted o plain

    def describir(self) -> str:
        if self.plataforma == "render":
            return f"Render {self.servicio}"
        entornos = ", ".join(self.entornos)
        return f"Vercel {self.proyecto} ({entornos}, {self.tipo})"


@dataclass(frozen=True)
class Config:
    servidor_bitwarden: str
    proyecto_bitwarden: str
    secretos: dict[str, tuple[Destino, ...]]


# ---------------------------------------------------------------- configuración

def leer_config(ruta: Path) -> Config:
    try:
        datos = json.loads(ruta.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise ErrorSecretos(f"No encuentro el archivo de destinos: {ruta}") from exc
    except json.JSONDecodeError as exc:
        raise ErrorSecretos(f"{ruta} no es JSON válido: {exc}") from exc

    bw = datos.get("bitwarden") or {}
    servidor = str(bw.get("servidor", "")).rstrip("/")
    proyecto = str(bw.get("proyecto", ""))
    if not servidor.startswith("https://"):
        raise ErrorSecretos("bitwarden.servidor debe ser una dirección https://")
    if not proyecto or MARCADOR in proyecto:
        raise ErrorSecretos("Falta bitwarden.proyecto: pon el id del proyecto vr-produccion de Bitwarden")

    secretos: dict[str, tuple[Destino, ...]] = {}
    for clave, lista in (datos.get("secretos") or {}).items():
        if not clave.replace("_", "").isalnum() or clave[0].isdigit():
            raise ErrorSecretos(f"Nombre de secreto no válido: {clave!r} (solo letras, números y _)")
        destinos = tuple(_leer_destino(clave, d) for d in lista)
        if not destinos:
            raise ErrorSecretos(f"{clave} no tiene destinos")
        secretos[clave] = destinos
    if not secretos:
        raise ErrorSecretos("El archivo de destinos no lista ningún secreto")
    return Config(servidor, proyecto, secretos)


def _leer_destino(clave: str, d: dict) -> Destino:
    plataforma = d.get("plataforma")
    if plataforma == "render":
        servicio = str(d.get("servicio", ""))
        if not servicio.startswith("srv-") or MARCADOR in servicio:
            raise ErrorSecretos(f"{clave}: el servicio de Render debe ser su id (empieza con srv-)")
        return Destino("render", servicio=servicio)
    if plataforma == "vercel":
        proyecto = str(d.get("proyecto", ""))
        entornos = tuple(d.get("entornos") or ())
        tipo = str(d.get("tipo", "sensitive"))
        if not proyecto or MARCADOR in proyecto:
            raise ErrorSecretos(f"{clave}: falta el proyecto de Vercel")
        if not entornos or not set(entornos) <= ENTORNOS_VERCEL:
            raise ErrorSecretos(f"{clave}: entornos de Vercel válidos: {sorted(ENTORNOS_VERCEL)}")
        if tipo not in TIPOS_VERCEL:
            raise ErrorSecretos(f"{clave}: tipo de Vercel válido: {sorted(TIPOS_VERCEL)}")
        if tipo == "sensitive" and "development" in entornos:
            raise ErrorSecretos(f"{clave}: un valor tipo sensitive no va al entorno development de Vercel")
        return Destino("vercel", proyecto=proyecto, equipo=str(d.get("equipo", "")),
                       entornos=entornos, tipo=tipo)
    raise ErrorSecretos(f"{clave}: plataforma desconocida {plataforma!r} (usa render o vercel)")


# ------------------------------------------------------------------- Bitwarden

Ejecutor = Callable[[list[str]], str]


def ejecutar_bws(argumentos: list[str]) -> str:
    """Corre el CLI bws y devuelve su salida. El token lo lee bws de BWS_ACCESS_TOKEN."""
    programa = shutil.which("bws")
    if not programa:
        raise ErrorSecretos("No encuentro el programa bws. Instálalo y revisa con: bws --version")
    if not os.environ.get("BWS_ACCESS_TOKEN"):
        raise ErrorSecretos("Falta BWS_ACCESS_TOKEN en esta sesión")
    try:
        hecho = subprocess.run([programa, *argumentos], capture_output=True, text=True,
                               timeout=60, check=False)
    except subprocess.TimeoutExpired as exc:
        raise ErrorSecretos("bws no respondió en 60 segundos") from exc
    if hecho.returncode != 0:
        # El error de bws no trae valores de secretos, pero se recorta por si acaso.
        raise ErrorSecretos(f"bws falló (código {hecho.returncode}): {hecho.stderr.strip()[:300]}")
    return hecho.stdout


def leer_bitwarden(config: Config, ejecutar: Ejecutor = ejecutar_bws) -> dict[str, str]:
    salida = ejecutar(["secret", "list", config.proyecto_bitwarden,
                       "--output", "json", "--server-url", config.servidor_bitwarden])
    try:
        lista = json.loads(salida)
    except json.JSONDecodeError as exc:
        raise ErrorSecretos("bws no devolvió JSON") from exc
    valores: dict[str, str] = {}
    repetidos: set[str] = set()
    for secreto in lista:
        clave = secreto.get("key")
        if clave in valores:
            repetidos.add(clave)
        valores[clave] = secreto.get("value", "")
    pedidos = set(config.secretos)
    if repetidos & pedidos:
        raise ErrorSecretos(f"Nombres repetidos en Bitwarden: {', '.join(sorted(repetidos & pedidos))}")
    faltan = sorted(pedidos - set(valores))
    if faltan:
        raise ErrorSecretos(f"Faltan en el proyecto de Bitwarden: {', '.join(faltan)}")
    vacios = sorted(c for c in pedidos if not valores[c])
    if vacios:
        raise ErrorSecretos(f"Están vacíos en Bitwarden: {', '.join(vacios)}")
    return {c: valores[c] for c in pedidos}


# ------------------------------------------------------------------- HTTP

Pedido = Callable[[str, str, dict, dict | None], dict]


def pedir(metodo: str, url: str, encabezados: dict, cuerpo: dict | None) -> dict:
    datos = json.dumps(cuerpo).encode() if cuerpo is not None else None
    req = urllib.request.Request(url, data=datos, method=metodo,
                                 headers={**encabezados, "Accept": "application/json",
                                          "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            texto = resp.read().decode() or "{}"
    except urllib.error.HTTPError as exc:
        # La respuesta de error puede repetir lo enviado: no se muestra.
        raise ErrorSecretos(f"{metodo} {_sin_consulta(url)} respondió {exc.code}") from None
    except urllib.error.URLError as exc:
        raise ErrorSecretos(f"No pude conectar con {_sin_consulta(url)}: {exc.reason}") from None
    try:
        return json.loads(texto)
    except json.JSONDecodeError:
        return {}


def _sin_consulta(url: str) -> str:
    return url.split("?", 1)[0]


def escribir_render(destino: Destino, clave: str, valor: str, token: str, http: Pedido) -> None:
    url = f"{RENDER_API}/services/{destino.servicio}/env-vars/{urllib.parse.quote(clave)}"
    http("PUT", url, {"Authorization": f"Bearer {token}"}, {"value": valor})


def publicar_render(servicio: str, token: str, http: Pedido) -> None:
    http("POST", f"{RENDER_API}/services/{servicio}/deploys",
         {"Authorization": f"Bearer {token}"}, {})


def escribir_vercel(destino: Destino, clave: str, valor: str, token: str, http: Pedido) -> None:
    consulta = {"upsert": "true"}
    if destino.equipo:
        consulta["teamId"] = destino.equipo
    url = (f"{VERCEL_API}/v10/projects/{urllib.parse.quote(destino.proyecto)}/env?"
           f"{urllib.parse.urlencode(consulta)}")
    respuesta = http("POST", url, {"Authorization": f"Bearer {token}"},
                     {"key": clave, "value": valor, "type": destino.tipo,
                      "target": list(destino.entornos),
                      "comment": "Copiado desde Bitwarden por herramientas/secretos"})
    fallos = respuesta.get("failed") or []
    if fallos:
        codigos = ", ".join(str((f.get("error") or {}).get("code", "?")) for f in fallos)
        raise ErrorSecretos(f"Vercel rechazó {clave}: {codigos}")


# ------------------------------------------------------------------- flujo

def plan(config: Config) -> list[tuple[str, Destino]]:
    return [(clave, d) for clave, destinos in sorted(config.secretos.items()) for d in destinos]


def sincronizar(config: Config, *, aplicar: bool, publicar: bool,
                entorno: dict[str, str], ejecutar: Ejecutor = ejecutar_bws,
                http: Pedido = pedir, salida=print) -> int:
    pasos = plan(config)
    plataformas = {d.plataforma for _, d in pasos}
    valores = leer_bitwarden(config, ejecutar)
    salida(f"Bitwarden: {len(valores)} secreto(s) encontrados en el proyecto.")

    if not aplicar:
        for clave, destino in pasos:
            salida(f"  {clave} -> {destino.describir()}")
        salida("Solo es el plan. Corre de nuevo con --aplicar para escribir.")
        return 0

    tokens = {"render": entorno.get("RENDER_API_KEY", ""), "vercel": entorno.get("VERCEL_TOKEN", "")}
    faltan = [n for p, n in (("render", "RENDER_API_KEY"), ("vercel", "VERCEL_TOKEN"))
              if p in plataformas and not tokens[p]]
    if faltan:
        raise ErrorSecretos(f"Faltan en esta sesión: {', '.join(faltan)}")

    servicios_render: list[str] = []
    for clave, destino in pasos:
        if destino.plataforma == "render":
            escribir_render(destino, clave, valores[clave], tokens["render"], http)
            if destino.servicio not in servicios_render:
                servicios_render.append(destino.servicio)
        else:
            escribir_vercel(destino, clave, valores[clave], tokens["vercel"], http)
        salida(f"  escrito {clave} -> {destino.describir()}")

    if publicar:
        for servicio in servicios_render:
            publicar_render(servicio, tokens["render"], http)
            salida(f"  publicando de nuevo Render {servicio}")
    elif servicios_render:
        salida("Render usa los valores nuevos en su próxima publicación (o corre con --publicar).")
    if "vercel" in plataformas:
        salida("Vercel usa los valores nuevos en su próximo despliegue: vuelve a publicar desde su panel.")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Copia secretos de Bitwarden a Render y Vercel.")
    parser.add_argument("--config", type=Path, default=CONFIG_POR_DEFECTO,
                        help="archivo de destinos (por defecto destinos.json junto a este script)")
    parser.add_argument("--aplicar", action="store_true", help="escribir de verdad (sin esto solo muestra el plan)")
    parser.add_argument("--publicar", action="store_true", help="con --aplicar, vuelve a publicar los servicios de Render")
    args = parser.parse_args(argv)
    if args.publicar and not args.aplicar:
        parser.error("--publicar solo tiene sentido junto con --aplicar")
    try:
        config = leer_config(args.config)
        return sincronizar(config, aplicar=args.aplicar, publicar=args.publicar,
                           entorno=dict(os.environ))
    except ErrorSecretos as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
