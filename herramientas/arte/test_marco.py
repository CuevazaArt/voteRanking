"""Pruebas del marco con el nombre en letras grandes (sin instalar nada):
    python -m unittest discover -s herramientas/arte -v
"""
import glob, json, os, unittest
from marco import COLS, PARTE, marco, palabras_de

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def sin_dibujo():
    """Los candidatos y las categorías que se pueden votar y no tienen dibujo propio."""
    nombres, votables = {}, set()
    for ruta in glob.glob(os.path.join(RAIZ, "indexer", "voteranking_indexer", "fundacion", "*.json")):
        data = json.load(open(ruta, encoding="utf-8"))
        for n in data["nodes"]:
            nombres[n["slug"]] = n["name"]
            if n["kind"] == "category":
                votables.add(n["slug"])
        for t in data["topics"]:
            votables.update(t.get("candidates", []))
    dibujos = os.path.join(RAIZ, "frontend", "public", "candidates")
    return {s: nombres[s] for s in votables if not os.path.exists(os.path.join(dibujos, s + ".svg"))}


class Marco(unittest.TestCase):
    def test_cada_nombre_sin_dibujo_cabe_en_su_marco(self):
        nombres = sin_dibujo()
        self.assertGreater(len(nombres), 50)
        for slug, nombre in nombres.items():
            hecho = marco(nombre, 20)
            self.assertIsNotNone(hecho, nombre)
            renglones, plan = hecho
            self.assertEqual(len(renglones), 20, nombre)
            self.assertTrue(all(len(r) == COLS for r in renglones), nombre)
            self.assertTrue(all(32 <= ord(ch) < 127 for r in renglones for ch in r), nombre)
            self.assertTrue(renglones[0].startswith("+=") and renglones[-1].startswith("+="), nombre)
            self.assertEqual(renglones[1], "|" + "\\/" * 18 + "|", nombre)  # los banderines cuelgan de arriba

    def test_las_letras_grandes_se_escriben_con_su_propia_letra(self):
        renglones, plan = marco("Go", 18)
        dentro = "".join(r[1:-1] for r in renglones[2:-1])
        self.assertEqual(set(dentro) - set(" "), {"G", "O"})
        self.assertGreaterEqual(plan["sx"], 3)  # un nombre corto va en letras bien grandes

    def test_una_palabra_larga_se_parte_por_donde_se_oye(self):
        renglones, _ = marco("Cryptography", 18)
        texto = "\n".join(renglones)
        self.assertIn("--", texto)  # el guion de CRYPTO-
        for entera, partida in PARTE.items():
            self.assertEqual(partida.replace("-", ""), entera)

    def test_lo_que_va_despues_de_la_coma_es_el_pie(self):
        palabras, pie = palabras_de("The Four Seasons, by Vivaldi")
        self.assertEqual((palabras, pie), (["THE", "FOUR", "SEASONS"], "by Vivaldi"))
        renglones, _ = marco("The Four Seasons, by Vivaldi", 18)
        self.assertTrue(any("by Vivaldi" in r for r in renglones))
        self.assertEqual(palabras_de("Moby-Dick")[0], ["MOBY-", "DICK"])
        self.assertEqual(palabras_de("Monte Albán")[0], ["MONTE", "ALBAN"])

    def test_si_no_cabe_lo_dice(self):
        self.assertIsNone(marco("Visual Studio Code", 9))


if __name__ == "__main__":
    unittest.main()
