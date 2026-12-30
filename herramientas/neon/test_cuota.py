import unittest
from datetime import datetime, timezone

from cuota import evaluar

PERIODO = {"consumption_period_start": "2026-12-01T00:00:00Z", "consumption_period_end": "2027-01-01T00:00:00Z"}


def proyecto(horas: float, gb: float = 0) -> dict:
    return {"project": {**PERIODO, "compute_time_seconds": int(horas * 3600), "data_transfer_bytes": int(gb * 1e9)}}


class Cuota(unittest.TestCase):
    def test_tranquilo_a_poco_ritmo(self):
        c = evaluar(proyecto(7.3), ahora=datetime(2026, 12, 19, tzinfo=timezone.utc))
        self.assertFalse(c.avisar)
        self.assertIn("7.3 de 100", c.texto)

    def test_avisa_al_pasar_la_mitad(self):
        self.assertTrue(evaluar(proyecto(51), ahora=datetime(2026, 12, 30, tzinfo=timezone.utc)).avisar)

    def test_avisa_si_al_ritmo_actual_se_acaba(self):
        # 40 horas en 10 días: unas 124 al fin de mes.
        c = evaluar(proyecto(40), ahora=datetime(2026, 12, 11, tzinfo=timezone.utc))
        self.assertTrue(c.avisar)
        self.assertGreater(c.proyectadas, 100)

    def test_avisa_por_el_trafico_aunque_sobren_horas(self):
        # 1 GB en 3 días: unos 10 al fin de mes, el doble de lo que da el plan.
        c = evaluar(proyecto(5, gb=1), ahora=datetime(2026, 12, 4, tzinfo=timezone.utc))
        self.assertTrue(c.avisar)
        self.assertIn("1.00 de 5 GB", c.texto)
        self.assertTrue(evaluar(proyecto(5, gb=2.6), ahora=datetime(2026, 12, 30, tzinfo=timezone.utc)).avisar)
        self.assertFalse(evaluar(proyecto(5, gb=1), ahora=datetime(2026, 12, 25, tzinfo=timezone.utc)).avisar)

    def test_acepta_la_respuesta_sin_envoltura(self):
        c = evaluar({**PERIODO, "compute_time_seconds": 0}, ahora=datetime(2026, 12, 2, tzinfo=timezone.utc))
        self.assertEqual(c.usadas, 0)


if __name__ == "__main__":
    unittest.main()
