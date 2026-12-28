"""Pruebas del QR del voto (sin instalar nada):
    python -m unittest discover -s herramientas/arte -v
"""
import json, os, unittest
from qr import DIRECCIONES, LADO, a_bits, de_bits, de_medios, medios

RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ARCHIVO = os.path.join(RAIZ, "indexer", "voteranking_indexer", "arte_del_voto_qr.json")


class Qr(unittest.TestCase):
    def setUp(self):
        self.hecho = json.load(open(ARCHIVO, encoding="utf-8"))

    def test_las_dos_formas_dicen_los_mismos_cuadritos_de_ida_y_vuelta(self):
        for m in (de_bits(bytes.fromhex(self.hecho["bits"]["data"])), de_medios(self.hecho["letters"]["rows"])):
            self.assertEqual(len(m), LADO)
            self.assertTrue(all(len(r) == LADO for r in m))
            self.assertEqual(de_bits(a_bits(m)), m)
            self.assertEqual(de_medios(medios(m)), m)
            self.assertEqual(len(a_bits(m)), 56)
            self.assertEqual(len(medios(m)), 11)

    def test_el_archivo_guarda_cada_qr_como_lo_escribe_el_taller(self):
        letras = de_medios(self.hecho["letters"]["rows"])
        self.assertEqual([r.rstrip() for r in medios(letras)], self.hecho["letters"]["rows"])
        bits = de_bits(bytes.fromhex(self.hecho["bits"]["data"]))
        self.assertEqual(a_bits(bits).hex().upper(), self.hecho["bits"]["data"])
        # Cada forma lleva a su dirección, y no son el mismo QR.
        self.assertEqual({f: self.hecho[f]["url"] for f in ("letters", "bits")}, DIRECCIONES)
        self.assertNotEqual(letras, bits)

    def test_el_primer_cuadrito_va_en_el_bit_mas_alto(self):
        m = [[False] * LADO for _ in range(LADO)]
        m[0][0] = True
        self.assertEqual(a_bits(m)[0], 0x80)
        m[0][7] = True
        self.assertEqual(a_bits(m)[0], 0x81)
        self.assertEqual(medios(m)[0][0], "\u2580")

    def test_solo_los_bits_tienen_piezas_y_el_qr_en_letras_se_conserva_para_leerlo(self):
        self.assertGreater(len(self.hecho["bits"]["pieces"]), 300)
        # Las letras ya no se escriben (28 de diciembre de 2026): quedan su QR y su dirección, sin piezas.
        self.assertEqual(set(self.hecho["letters"]), {"url", "rows"})


if __name__ == "__main__":
    unittest.main()
