"""Pruebas del sincronizador de secretos. Sin red y sin bws de verdad."""

import json
import tempfile
import unittest
from pathlib import Path

import sincronizar as s

SECRETO = "postgresql://usuario:CLAVE-MUY-SECRETA@ep-x.neon.tech/neondb"


def config_base(**extra):
    datos = {
        "bitwarden": {"servidor": "https://vault.bitwarden.eu", "proyecto": "11111111-2222"},
        "secretos": {"DATABASE_URL": [{"plataforma": "render", "servicio": "srv-abc"}]},
    }
    datos.update(extra)
    return datos


def leer(datos) -> s.Config:
    with tempfile.TemporaryDirectory() as d:
        ruta = Path(d) / "destinos.json"
        ruta.write_text(json.dumps(datos), encoding="utf-8")
        return s.leer_config(ruta)


def bws_falso(secretos):
    llamadas = []

    def ejecutar(argumentos):
        llamadas.append(argumentos)
        return json.dumps([{"id": f"id-{k}", "key": k, "value": v} for k, v in secretos])

    return ejecutar, llamadas


class HttpFalso:
    def __init__(self, respuestas=None):
        self.llamadas = []
        self.respuestas = respuestas or {}

    def __call__(self, metodo, url, encabezados, cuerpo):
        self.llamadas.append((metodo, url, encabezados, cuerpo))
        return self.respuestas.get(metodo, {})


class LeerConfig(unittest.TestCase):
    def test_config_valida(self):
        c = leer(config_base())
        self.assertEqual(c.servidor_bitwarden, "https://vault.bitwarden.eu")
        self.assertEqual(c.secretos["DATABASE_URL"][0].servicio, "srv-abc")

    def test_el_archivo_del_repo_pide_llenar_el_proyecto(self):
        with self.assertRaisesRegex(s.ErrorSecretos, "bitwarden.proyecto"):
            s.leer_config(s.CONFIG_POR_DEFECTO)

    def test_servicio_de_render_con_marcador(self):
        datos = config_base(secretos={"DATABASE_URL": [{"plataforma": "render", "servicio": "srv-PON_AQUI"}]})
        with self.assertRaisesRegex(s.ErrorSecretos, "srv-"):
            leer(datos)

    def test_servidor_debe_ser_https(self):
        datos = config_base(bitwarden={"servidor": "http://x", "proyecto": "p"})
        with self.assertRaisesRegex(s.ErrorSecretos, "https"):
            leer(datos)

    def test_nombre_no_valido(self):
        datos = config_base(secretos={"MAL-NOMBRE": [{"plataforma": "render", "servicio": "srv-a"}]})
        with self.assertRaisesRegex(s.ErrorSecretos, "no válido"):
            leer(datos)

    def test_vercel_sensitive_no_va_a_development(self):
        datos = config_base(secretos={"X": [{"plataforma": "vercel", "proyecto": "web",
                                              "entornos": ["production", "development"]}]})
        with self.assertRaisesRegex(s.ErrorSecretos, "development"):
            leer(datos)

    def test_plataforma_desconocida(self):
        datos = config_base(secretos={"X": [{"plataforma": "heroku"}]})
        with self.assertRaisesRegex(s.ErrorSecretos, "desconocida"):
            leer(datos)


class LeerBitwarden(unittest.TestCase):
    def test_pasa_proyecto_y_servidor_eu(self):
        ejecutar, llamadas = bws_falso([("DATABASE_URL", SECRETO), ("OTRO", "x")])
        valores = s.leer_bitwarden(leer(config_base()), ejecutar)
        self.assertEqual(valores, {"DATABASE_URL": SECRETO})
        self.assertEqual(llamadas[0], ["secret", "list", "11111111-2222", "--output", "json",
                                       "--server-url", "https://vault.bitwarden.eu"])

    def test_falta_un_secreto(self):
        ejecutar, _ = bws_falso([("OTRO", "x")])
        with self.assertRaisesRegex(s.ErrorSecretos, "Faltan.*DATABASE_URL"):
            s.leer_bitwarden(leer(config_base()), ejecutar)

    def test_secreto_vacio(self):
        ejecutar, _ = bws_falso([("DATABASE_URL", "")])
        with self.assertRaisesRegex(s.ErrorSecretos, "vacíos"):
            s.leer_bitwarden(leer(config_base()), ejecutar)

    def test_nombre_repetido(self):
        ejecutar, _ = bws_falso([("DATABASE_URL", "a"), ("DATABASE_URL", "b")])
        with self.assertRaisesRegex(s.ErrorSecretos, "repetidos"):
            s.leer_bitwarden(leer(config_base()), ejecutar)


class Sincronizar(unittest.TestCase):
    def correr(self, datos, *, aplicar, publicar=False, entorno=None, http=None):
        ejecutar, _ = bws_falso([("DATABASE_URL", SECRETO), ("XAMAN_SECRET", "otro-valor-secreto")])
        lineas = []
        http = http or HttpFalso()
        codigo = s.sincronizar(leer(datos), aplicar=aplicar, publicar=publicar,
                               entorno=entorno or {}, ejecutar=ejecutar, http=http,
                               salida=lineas.append)
        return codigo, lineas, http

    def test_plan_no_escribe_ni_pide_tokens(self):
        codigo, lineas, http = self.correr(config_base(), aplicar=False)
        self.assertEqual(codigo, 0)
        self.assertEqual(http.llamadas, [])
        self.assertTrue(any("DATABASE_URL -> Render srv-abc" in l for l in lineas))

    def test_nunca_imprime_valores(self):
        datos = config_base(secretos={
            "DATABASE_URL": [{"plataforma": "render", "servicio": "srv-abc"}],
            "XAMAN_SECRET": [{"plataforma": "vercel", "proyecto": "web", "entornos": ["production"]}],
        })
        for aplicar in (False, True):
            _, lineas, _ = self.correr(datos, aplicar=aplicar, publicar=aplicar,
                                       entorno={"RENDER_API_KEY": "rk", "VERCEL_TOKEN": "vt"})
            texto = "\n".join(lineas)
            self.assertNotIn("CLAVE-MUY-SECRETA", texto)
            self.assertNotIn("otro-valor-secreto", texto)

    def test_aplicar_sin_token_de_render(self):
        with self.assertRaisesRegex(s.ErrorSecretos, "RENDER_API_KEY"):
            self.correr(config_base(), aplicar=True)

    def test_aplicar_en_render_y_publicar(self):
        _, _, http = self.correr(config_base(), aplicar=True, publicar=True,
                                 entorno={"RENDER_API_KEY": "rk"})
        put, deploy = http.llamadas
        self.assertEqual(put[0], "PUT")
        self.assertEqual(put[1], "https://api.render.com/v1/services/srv-abc/env-vars/DATABASE_URL")
        self.assertEqual(put[2]["Authorization"], "Bearer rk")
        self.assertEqual(put[3], {"value": SECRETO})
        self.assertEqual(deploy[:2], ("POST", "https://api.render.com/v1/services/srv-abc/deploys"))

    def test_aplicar_sin_publicar_no_despliega(self):
        _, _, http = self.correr(config_base(), aplicar=True, entorno={"RENDER_API_KEY": "rk"})
        self.assertEqual([c[0] for c in http.llamadas], ["PUT"])

    def test_aplicar_en_vercel_con_upsert_y_equipo(self):
        datos = config_base(secretos={"DATABASE_URL": [{
            "plataforma": "vercel", "proyecto": "voteranking-web", "equipo": "team_1",
            "entornos": ["production", "preview"]}]})
        _, _, http = self.correr(datos, aplicar=True, entorno={"VERCEL_TOKEN": "vt"})
        metodo, url, encabezados, cuerpo = http.llamadas[0]
        self.assertEqual(metodo, "POST")
        self.assertEqual(url, "https://api.vercel.com/v10/projects/voteranking-web/env?upsert=true&teamId=team_1")
        self.assertEqual(encabezados["Authorization"], "Bearer vt")
        self.assertEqual(cuerpo["type"], "sensitive")
        self.assertEqual(cuerpo["target"], ["production", "preview"])
        self.assertEqual(cuerpo["value"], SECRETO)

    def test_vercel_reporta_fallos(self):
        datos = config_base(secretos={"DATABASE_URL": [{
            "plataforma": "vercel", "proyecto": "web", "entornos": ["production"]}]})
        http = HttpFalso({"POST": {"failed": [{"error": {"code": "ENV_CONFLICT", "value": SECRETO}}]}})
        with self.assertRaises(s.ErrorSecretos) as caso:
            self.correr(datos, aplicar=True, entorno={"VERCEL_TOKEN": "vt"}, http=http)
        self.assertIn("ENV_CONFLICT", str(caso.exception))
        self.assertNotIn("CLAVE-MUY-SECRETA", str(caso.exception))


class LineaDeComandos(unittest.TestCase):
    def test_publicar_sin_aplicar_es_error(self):
        with self.assertRaises(SystemExit):
            s.main(["--publicar"])

    def test_sin_configurar_sale_con_1(self):
        self.assertEqual(s.main([]), 1)


if __name__ == "__main__":
    unittest.main()
