"""Pruebas del respaldo diario (.github/workflows/respaldo.yml).

El respaldo no tiene guion propio: sus pasos viven en el flujo. Estas pruebas
leen el flujo tal como está escrito y corren sus pasos con bash, sin red y sin
ningún secreto: el almacén es una carpeta y `aws` es un programa de mentira.

Cuidan lo que se decidió el 28 de diciembre de 2026: la copia cifrada se
guarda en un almacén privado y ya no queda como artefacto de GitHub, que en
un repositorio público baja cualquiera. La guía del respaldo es del equipo y
no vive en este repositorio.

Solo biblioteca estándar. Los pasos se corren como los corre GitHub en Linux
(`bash -eo pipefail`); donde no hay bash, esas pruebas se saltan.
"""

from __future__ import annotations

import os
import re
import shutil
import stat
import subprocess
import tempfile
import unittest
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
FLUJO = RAIZ / ".github" / "workflows" / "respaldo.yml"
TEXTO = FLUJO.read_text(encoding="utf-8")

SECRETOS_DEL_ALMACEN = ("RESPALDO_R2_URL", "RESPALDO_R2_CUBO", "RESPALDO_R2_CLAVE_ID", "RESPALDO_R2_CLAVE_SECRETA")
SECRETOS = ("RESPALDO_DATABASE_URL", "RESPALDO_FRASE", *SECRETOS_DEL_ALMACEN)

# Valores inventados: no abren nada.
CUENTA = "0123456789abcdef0123456789abcdef"
SERVIDOR = f"{CUENTA}.r2.cloudflarestorage.com"
COMPLETO = {
    "URL": "postgresql://lector:clave@base.invalid/voteranking",
    "FRASE": "una frase de prueba",
    "R2_URL": f"https://{SERVIDOR}",
    "R2_CUBO": "respaldos-de-prueba",
    "R2_CLAVE_ID": "llave-de-prueba",
    "R2_CLAVE_SECRETA": "secreto-de-prueba",
}

GH_DE_MENTIRA = r"""#!/usr/bin/env bash
# `gh api ...`: anota cada llamada y contesta cuántos avisos hay abiertos.
set -eu
printf '%s\n' "$*" >> "$REGISTRO"
case "$*" in
  *"issues?state=open&labels=respaldo"*) echo "${ABIERTOS:-0}" ;;
esac
"""

AWS_DE_MENTIRA = r"""#!/usr/bin/env bash
# `aws s3 cp ORIGEN DESTINO ...` entre el disco y una carpeta que hace de almacén.
set -eu
if [ "$1" = "--version" ]; then
  echo "aws-cli/de-mentira"
  exit 0
fi
if [ "$1" != "s3" ] || [ "$2" != "cp" ]; then
  exit 64
fi
printf '%s\n' "$*" >> "$ALMACEN/llamadas.txt"
origen="$3"
destino="$4"
case "$origen" in
  s3://*)
    if [ "${FALLA:-}" = "bajar" ]; then exit 1; fi
    cp "$ALMACEN/cubos/${origen#s3://}" "$destino"
    if [ "${FALLA:-}" = "corromper" ]; then printf 'x' >> "$destino"; fi
    ;;
  *)
    if [ "${FALLA:-}" = "subir" ]; then exit 1; fi
    mkdir -p "$(dirname "$ALMACEN/cubos/${destino#s3://}")"
    cp "$origen" "$ALMACEN/cubos/${destino#s3://}"
    ;;
esac
"""

PG_DUMP = "/usr/lib/postgresql/18/bin/pg_dump"

PG_DUMP_DE_MENTIRA = r"""#!/usr/bin/env bash
# `pg_dump ...`: una copia inventada, o una falla a media copia.
set -eu
printf 'pg_dump %s\n' "$*" >> "$REGISTRO"
if [ "$*" = "--version" ]; then echo "pg_dump (PostgreSQL) 18.de-mentira"; exit 0; fi
printf 'copia de prueba'
if [ "${FALLA:-}" = "volcar" ]; then exit 1; fi
"""

DOCKER_DE_MENTIRA = r"""#!/usr/bin/env bash
# `docker pull` contesta solo en los sitios de $SITIOS; `docker run` corre el pg_dump de mentira.
set -eu
printf 'docker %s\n' "$*" >> "$REGISTRO"
if [ "$1" = "pull" ]; then
  case " ${SITIOS:-} " in
    *" ${3%%/*} "*) echo "$3"; exit 0 ;;
  esac
  echo "Error response from daemon: error from registry: Data limit exceeded" >&2
  exit 1
fi
shift 3
exec "$@"
"""


def lineas_que_corren() -> list[str]:
    """El flujo sin sus comentarios: lo que GitHub lee de verdad."""
    return [linea for linea in TEXTO.splitlines() if not linea.lstrip().startswith("#")]


def paso(nombre: str) -> str:
    """El guion (`run: |`) del paso con ese nombre, sin su sangría."""
    lineas = TEXTO.splitlines()
    inicio = lineas.index(f"      - name: {nombre}")
    corre = next(i for i in range(inicio + 1, len(lineas)) if lineas[i] == "        run: |")
    guion = []
    for linea in lineas[corre + 1 :]:
        if linea.strip() and not linea.startswith(" " * 10):
            break
        guion.append(linea[10:])
    return "\n".join(guion) + "\n"


def correr(guion: str, entorno: dict[str, str], carpeta: Path) -> subprocess.CompletedProcess:
    archivo = carpeta / "paso.sh"
    archivo.write_text(guion, encoding="utf-8")
    base = {"PATH": os.environ["PATH"], "HOME": str(carpeta), "LC_ALL": "C.UTF-8"}
    return subprocess.run(
        ["bash", "--noprofile", "--norc", "-eo", "pipefail", str(archivo)],
        cwd=carpeta, env={**base, **entorno}, capture_output=True, text=True, timeout=60,
    )


class LoQueDiceElFlujo(unittest.TestCase):
    def test_ya_no_sube_artefactos_ni_usa_acciones_de_terceros(self):
        corre = "\n".join(lineas_que_corren())
        self.assertNotIn("upload-artifact", corre)
        # Con los secretos del respaldo no corre código de nadie más.
        self.assertNotRegex(corre, r"(?m)^\s*-?\s*uses:")

    def test_el_respaldo_no_pide_ningun_permiso_de_github(self):
        self.assertIn("\npermissions: {}\n", TEXTO)
        # El único permiso del flujo es el del aviso, que corre aparte y sin secretos.
        self.assertEqual(re.findall(r"(?m)^\s+(\w+): write$", TEXTO), ["issues"])
        respaldo, aviso = "\n".join(lineas_que_corren()).split("\n  aviso:\n")
        self.assertNotIn("permissions:", respaldo.split("\njobs:\n")[1])
        self.assertNotIn("secrets.", aviso)
        self.assertIn("needs: respaldo", aviso)
        self.assertIn("if: always() && needs.respaldo.result != 'success'", aviso)

    def test_nombra_cada_secreto_y_no_escribe_ningun_valor(self):
        for nombre in SECRETOS:
            self.assertIn("${{ secrets." + nombre + " }}", TEXTO, nombre)
        # Ni identificadores de cuenta (32 caracteres hexadecimales) ni la dirección de un almacén:
        # la única mención es el patrón que revisa RESPALDO_R2_URL.
        self.assertNotRegex(TEXTO, r"[0-9a-f]{32}")
        self.assertEqual(TEXTO.count("cloudflarestorage"), TEXTO.count(r"\.r2\.cloudflarestorage\.com"))
        self.assertNotIn("s3://voteranking", TEXTO)

    def test_la_copia_nunca_toca_el_disco_sin_cifrar(self):
        guion = paso("Copiar y cifrar")
        self.assertRegex(guion, r'"\$\{volcar\[@\]\}" --format=custom [^\n]* "\$URL" \\\n\s*\| gpg ')
        self.assertIn("--symmetric --cipher-algo AES256", guion)
        self.assertEqual(re.findall(r"--output (\S+)", guion), ["voteranking.dump.gpg"])
        self.assertNotIn(">", guion.replace("3<<<", ""))
        # Las sales de la huella diaria no viajan en la copia.
        self.assertIn('--exclude-table-data="*.daily_salts"', guion)

    def test_solo_sube_la_copia_cifrada_y_no_borra_nada(self):
        guion = paso("Guardar en el almacén privado")
        subidas = re.findall(r"aws s3 cp (\S+) \"s3://", guion)
        self.assertEqual(subidas, ["voteranking.dump.gpg"])
        self.assertNotRegex(guion, r"aws s3 (rm|rb|mv|sync)|delete-object")

    def test_no_apunta_a_ninguna_guia_dentro_del_repositorio(self):
        # Las guías de operación son del equipo y viven fuera del repositorio público.
        self.assertNotRegex(TEXTO, r"docs/\w+\.md")


@unittest.skipUnless(shutil.which("bash"), "hace falta bash")
class RevisarLosSecretos(unittest.TestCase):
    def revisar(self, **cambios: str) -> tuple[subprocess.CompletedProcess, str]:
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            salida = carpeta / "salida.txt"
            salida.touch()
            resultado = correr(paso("Revisar los secretos"), {**COMPLETO, **cambios, "GITHUB_OUTPUT": str(salida)}, carpeta)
            return resultado, salida.read_text(encoding="utf-8")

    def test_con_todo_puesto_sigue(self):
        r, salida = self.revisar()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(salida, "listo=true\n")

    def test_sin_la_base_o_sin_la_frase_no_hace_nada_y_lo_avisa(self):
        for falta in ("URL", "FRASE"):
            r, salida = self.revisar(**{falta: ""})
            self.assertEqual(r.returncode, 0, falta)
            self.assertEqual(salida, "listo=false\n", falta)
            self.assertIn("::warning::", r.stdout)

    def test_sin_un_secreto_del_almacen_falla_y_dice_cual(self):
        nombres = dict(zip(("R2_URL", "R2_CUBO", "R2_CLAVE_ID", "R2_CLAVE_SECRETA"), SECRETOS_DEL_ALMACEN))
        for variable, secreto in nombres.items():
            r, salida = self.revisar(**{variable: ""})
            self.assertEqual(r.returncode, 1, variable)
            self.assertEqual(salida, "", variable)
            self.assertIn("::error::", r.stdout)
            self.assertIn(secreto, r.stdout)
            for otro in set(SECRETOS_DEL_ALMACEN) - {secreto}:
                self.assertNotIn(otro, r.stdout)

    def test_sin_ninguno_del_almacen_los_nombra_todos(self):
        r, _ = self.revisar(R2_URL="", R2_CUBO="", R2_CLAVE_ID="", R2_CLAVE_SECRETA="")
        self.assertEqual(r.returncode, 1)
        for secreto in SECRETOS_DEL_ALMACEN:
            self.assertIn(secreto, r.stdout)

    def test_acepta_la_direccion_de_r2_como_la_muestra_cloudflare(self):
        for direccion in (
            f"https://{SERVIDOR}",
            f"https://{SERVIDOR}/",
            f"https://{CUENTA}.eu.r2.cloudflarestorage.com",
            f"  https://{SERVIDOR}\n",
        ):
            r, salida = self.revisar(R2_URL=direccion)
            self.assertEqual((r.returncode, salida), (0, "listo=true\n"), repr(direccion))

    def test_la_copia_no_puede_salir_hacia_otro_lado(self):
        for direccion in (
            f"http://{SERVIDOR}",
            "https://almacen.example.com",
            f"https://otro.example/{SERVIDOR}",
            f"https://{SERVIDOR}.otro.example",
            f"https://usuario@{SERVIDOR}",
            f"https://{SERVIDOR}/un-deposito",
            f"https://{SERVIDOR}:8443",
            f"https://{SERVIDOR}\nhttps://otro.example",
            f"https://otro.example\nhttps://{SERVIDOR}",
            f"https://{CUENTA} .r2.cloudflarestorage.com",
            SERVIDOR,
        ):
            r, salida = self.revisar(R2_URL=direccion)
            self.assertEqual((r.returncode, salida), (1, ""), direccion)
            # El aviso no repite el valor.
            self.assertNotIn(direccion.splitlines()[0], r.stdout + r.stderr)

    def test_el_nombre_del_deposito_tiene_que_parecer_uno(self):
        for cubo in ("ab", "Con-Mayusculas", "otro/deposito", "-empieza-mal", "con espacio", "uno\notro", "a" * 64):
            r, salida = self.revisar(R2_CUBO=cubo)
            self.assertEqual((r.returncode, salida), (1, ""), cubo)

    def test_ningun_aviso_escribe_un_secreto(self):
        for cambios in ({}, {"R2_CLAVE_ID": ""}, {"R2_URL": "https://almacen.example.com"}, {"URL": ""}):
            r, _ = self.revisar(**cambios)
            for valor in {**COMPLETO, **cambios}.values():
                if valor:
                    self.assertNotIn(valor, r.stdout + r.stderr)


@unittest.skipUnless(shutil.which("bash") and shutil.which("gpg"), "hacen falta bash y gpg")
class CopiarYCifrar(unittest.TestCase):
    SITIOS = ["public.ecr.aws", "mirror.gcr.io", "docker.io"]

    def copiar(self, instalado: bool, sitios: str = "", falla: str = ""):
        """Corre el paso con un pg_dump y un docker de mentira, y un gpg de verdad."""
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            programas = carpeta / "programas"
            programas.mkdir()
            for nombre, guion in (("pg_dump", PG_DUMP_DE_MENTIRA), ("docker", DOCKER_DE_MENTIRA)):
                programa = programas / nombre
                programa.write_text(guion, encoding="utf-8")
                programa.chmod(programa.stat().st_mode | stat.S_IXUSR)
            registro = carpeta / "llamadas.txt"
            registro.touch()
            guion = paso("Copiar y cifrar")
            self.assertEqual(guion.count(PG_DUMP), 1)
            guion = guion.replace(PG_DUMP, str(programas / "pg_dump") if instalado else str(carpeta / "no-esta"))
            r = correr(
                guion,
                {"URL": COMPLETO["URL"], "FRASE": COMPLETO["FRASE"], "SITIOS": sitios, "FALLA": falla,
                 "REGISTRO": str(registro), "PATH": f"{programas}{os.pathsep}{os.environ['PATH']}"},
                carpeta,
            )
            copia = carpeta / "voteranking.dump.gpg"
            abierta = None
            if r.returncode == 0:
                self.assertNotIn(b"copia de prueba", copia.read_bytes())
                abierta = subprocess.run(
                    ["gpg", "--batch", "--quiet", "--pinentry-mode", "loopback", "--passphrase", COMPLETO["FRASE"],
                     "--decrypt", str(copia)],
                    env={"PATH": os.environ["PATH"], "HOME": str(carpeta)}, capture_output=True, timeout=60,
                ).stdout
            return r, abierta, registro.read_text(encoding="utf-8").splitlines()

    def descargas(self, llamadas: list[str]) -> list[str]:
        return [linea.split()[-1].split("/")[0] for linea in llamadas if linea.startswith("docker pull")]

    def test_con_el_programa_instalado_no_descarga_nada(self):
        r, abierta, llamadas = self.copiar(instalado=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(abierta, b"copia de prueba")
        self.assertFalse([linea for linea in llamadas if linea.startswith("docker")])
        self.assertIn("--exclude-table-data=*.daily_salts", llamadas[-1])

    def test_sin_el_programa_pide_la_imagen_a_un_sitio_tras_otro(self):
        for cuantos, sitio in enumerate(self.SITIOS, start=1):
            r, abierta, llamadas = self.copiar(instalado=False, sitios=sitio)
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(abierta, b"copia de prueba")
            self.assertEqual(self.descargas(llamadas), self.SITIOS[:cuantos])

    def test_si_ningun_sitio_contesta_falla_y_lo_dice(self):
        r, _, llamadas = self.copiar(instalado=False)
        self.assertEqual(r.returncode, 1)
        self.assertIn("::error::", r.stdout)
        self.assertEqual(self.descargas(llamadas), self.SITIOS)

    def test_si_la_copia_se_corta_falla(self):
        for instalado in (True, False):
            r, _, _ = self.copiar(instalado=instalado, sitios="docker.io", falla="volcar")
            self.assertNotEqual(r.returncode, 0)

    def test_el_registro_no_escribe_la_base_ni_la_frase(self):
        for instalado in (True, False):
            r, _, _ = self.copiar(instalado=instalado, sitios="docker.io")
            for secreto in (COMPLETO["URL"], COMPLETO["FRASE"]):
                self.assertNotIn(secreto, r.stdout + r.stderr)

    @unittest.skipUnless(os.access(PG_DUMP, os.X_OK), "este equipo no trae PostgreSQL 18")
    def test_el_programa_instalado_es_de_la_version_de_la_base(self):
        version = subprocess.run([PG_DUMP, "--version"], capture_output=True, text=True, timeout=60).stdout
        self.assertRegex(version, r"\b18\.")


@unittest.skipUnless(shutil.which("bash"), "hace falta bash")
class GuardarEnElAlmacen(unittest.TestCase):
    COPIA = b"\x8c\x0d\x04\x09copia cifrada de prueba\x00\xff" * 64

    def guardar(self, falla: str = "", **cambios: str):
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            almacen = carpeta / "almacen"
            (almacen / "cubos").mkdir(parents=True)
            programas = carpeta / "programas"
            programas.mkdir()
            aws = programas / "aws"
            aws.write_text(AWS_DE_MENTIRA, encoding="utf-8")
            aws.chmod(aws.stat().st_mode | stat.S_IXUSR)
            (carpeta / "voteranking.dump.gpg").write_bytes(self.COPIA)
            resumen = carpeta / "resumen.md"
            resumen.touch()
            entorno = {
                "R2_URL": COMPLETO["R2_URL"],
                "R2_CUBO": COMPLETO["R2_CUBO"],
                "AWS_ACCESS_KEY_ID": COMPLETO["R2_CLAVE_ID"],
                "AWS_SECRET_ACCESS_KEY": COMPLETO["R2_CLAVE_SECRETA"],
                "GITHUB_RUN_ID": "424242",
                "GITHUB_STEP_SUMMARY": str(resumen),
                "ALMACEN": str(almacen),
                "FALLA": falla,
                "PATH": f"{programas}{os.pathsep}{os.environ['PATH']}",
                **cambios,
            }
            r = correr(paso("Guardar en el almacén privado"), entorno, carpeta)
            guardadas = {p.relative_to(almacen / "cubos").as_posix(): p.read_bytes() for p in (almacen / "cubos").rglob("*") if p.is_file()}
            llamadas = (almacen / "llamadas.txt").read_text(encoding="utf-8") if (almacen / "llamadas.txt").exists() else ""
            return r, guardadas, llamadas, resumen.read_text(encoding="utf-8")

    def test_guarda_la_copia_con_fecha_y_la_comprueba(self):
        r, guardadas, llamadas, resumen = self.guardar()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(len(guardadas), 1)
        (nombre, contenido), = guardadas.items()
        self.assertRegex(nombre, r"^respaldos-de-prueba/voteranking-\d{8}T\d{6}Z-424242\.dump\.gpg$")
        self.assertEqual(contenido, self.COPIA)
        # Sube y vuelve a bajar: dos llamadas, las dos al almacén indicado.
        self.assertEqual(len(llamadas.splitlines()), 2)
        for llamada in llamadas.splitlines():
            self.assertIn(f"--endpoint-url https://{SERVIDOR} ", llamada + " ")
        self.assertIn("Copia guardada y comprobada", r.stdout)
        self.assertIn(f"({len(self.COPIA)} bytes)", r.stdout)
        self.assertIn(nombre.split("/")[1], resumen)

    def test_el_registro_no_dice_de_que_cuenta_es_el_almacen(self):
        r, _, _, resumen = self.guardar()
        # GitHub tapa lo que se le pide con ::add-mask::; fuera de esas líneas no aparece.
        for linea in (r.stdout + r.stderr).splitlines():
            if not linea.startswith("::add-mask::"):
                self.assertNotIn(CUENTA, linea)
                self.assertNotIn(COMPLETO["R2_CUBO"], linea)
        self.assertIn(f"::add-mask::{SERVIDOR}", r.stdout)
        self.assertIn(f"::add-mask::{CUENTA}", r.stdout)
        self.assertNotIn(CUENTA, resumen)
        self.assertNotIn(COMPLETO["R2_CUBO"], resumen)

    def test_un_espacio_o_una_diagonal_de_mas_no_estorban(self):
        r, guardadas, llamadas, _ = self.guardar(R2_URL=f" https://{SERVIDOR}/\n", R2_CUBO="respaldos-de-prueba\n")
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual(len(guardadas), 1)
        self.assertIn(f"--endpoint-url https://{SERVIDOR} ", llamadas.splitlines()[0] + " ")

    def test_si_la_copia_vuelve_distinta_falla(self):
        r, _, _, resumen = self.guardar(falla="corromper")
        self.assertNotEqual(r.returncode, 0)
        self.assertNotIn("Copia guardada", r.stdout)
        self.assertEqual(resumen, "")

    def test_si_no_se_puede_subir_o_bajar_falla(self):
        for falla in ("subir", "bajar"):
            r, _, _, resumen = self.guardar(falla=falla)
            self.assertNotEqual(r.returncode, 0, falla)
            self.assertNotIn("Copia guardada", r.stdout, falla)
            self.assertEqual(resumen, "", falla)

    def test_sin_el_programa_aws_falla(self):
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            (carpeta / "voteranking.dump.gpg").write_bytes(self.COPIA)
            solo_lo_basico = carpeta / "basico"
            solo_lo_basico.mkdir()
            for programa in ("bash", "tr", "date", "cmp", "wc", "printf"):
                donde = shutil.which(programa)
                if donde:
                    (solo_lo_basico / programa).symlink_to(donde)
            r = correr(
                paso("Guardar en el almacén privado"),
                {"R2_URL": COMPLETO["R2_URL"], "R2_CUBO": COMPLETO["R2_CUBO"], "GITHUB_RUN_ID": "1",
                 "GITHUB_STEP_SUMMARY": str(carpeta / "resumen.md"), "PATH": str(solo_lo_basico)},
                carpeta,
            )
            self.assertNotEqual(r.returncode, 0)
            self.assertNotIn("Copia guardada", r.stdout)


@unittest.skipUnless(shutil.which("bash"), "hace falta bash")
class AvisoDeUnaFalla(unittest.TestCase):
    def avisar(self, abiertos: str) -> list[str]:
        with tempfile.TemporaryDirectory() as tmp:
            carpeta = Path(tmp)
            programas = carpeta / "programas"
            programas.mkdir()
            gh = programas / "gh"
            gh.write_text(GH_DE_MENTIRA, encoding="utf-8")
            gh.chmod(gh.stat().st_mode | stat.S_IXUSR)
            registro = carpeta / "llamadas.txt"
            registro.touch()
            r = correr(
                paso("Abrir un aviso"),
                {"GH_TOKEN": "de-prueba", "GITHUB_REPOSITORY": "alguien/voteranking", "ABIERTOS": abiertos,
                 "CORRIDA": "https://github.com/alguien/voteranking/actions/runs/424242",
                 "REGISTRO": str(registro), "PATH": f"{programas}{os.pathsep}{os.environ['PATH']}"},
                carpeta,
            )
            self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            return registro.read_text(encoding="utf-8").splitlines()

    def test_abre_un_aviso_con_la_corrida_que_fallo(self):
        llamadas = self.avisar("0")
        self.assertEqual(len(llamadas), 3)
        self.assertIn("repos/alguien/voteranking/issues ", llamadas[2])
        self.assertIn("title=El respaldo diario de la base falló", llamadas[2])
        self.assertIn("https://github.com/alguien/voteranking/actions/runs/424242", llamadas[2])
        self.assertIn("labels[]=respaldo", llamadas[2])

    def test_no_abre_otro_si_ya_hay_uno(self):
        llamadas = self.avisar("1")
        self.assertEqual(len(llamadas), 1)
        self.assertIn("issues?state=open&labels=respaldo", llamadas[0])


if __name__ == "__main__":
    unittest.main()
