// Pruebas de las cabeceras de seguridad del sitio (next.config.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import config, { securityHeaders } from "../next.config.mjs";

const valor = (key: string) => securityHeaders.find((h: { key: string }) => h.key === key)?.value;

test("las cabeceras básicas de seguridad están puestas", () => {
  assert.equal(valor("X-Content-Type-Options"), "nosniff");
  assert.equal(valor("X-Frame-Options"), "DENY");
  assert.equal(valor("Content-Security-Policy"), "frame-ancestors 'none'");
  assert.equal(valor("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.match(valor("Permissions-Policy") ?? "", /camera=\(\)/);
});

test("se aplican a todas las rutas y no se anuncia el servidor", async () => {
  const rules = await config.headers();
  assert.equal(rules.length, 1);
  assert.equal(rules[0].source, "/:path*");
  assert.deepEqual(rules[0].headers, securityHeaders);
  assert.equal(config.poweredByHeader, false);
});
