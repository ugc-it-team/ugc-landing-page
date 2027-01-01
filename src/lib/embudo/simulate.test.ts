import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { codigoCalculo, proyectar, supuestos, type Numeros } from "./proyeccion.ts";
import { simulate } from "./simulate.ts";

type Caso = { numeros: Numeros; stress: number } & Record<"os" | "today" | "blind", { tot: unknown; rows: unknown[] }>;
const referencia: Caso[] = JSON.parse(
  readFileSync(new URL("./simulate.referencia.json", import.meta.url), "utf8"),
);

test("el motor coincide con el original de la entrega", () => {
  assert.equal(referencia.length, 20);
  for (const caso of referencia) {
    const r = simulate(supuestos(caso.numeros, caso.stress));
    for (const k of ["os", "today", "blind"] as const) {
      const obtenido = { tot: r[k].tot, rows: [0, 5, 11].map((i) => r[k].rows[i]) };
      // JSON iguala -0 y 0, que es como se guardó la referencia.
      assert.deepEqual(JSON.parse(JSON.stringify(obtenido)), caso[k], JSON.stringify(caso.numeros));
    }
  }
});

test("reproduce los ejemplos de la maqueta, redondeados a la centena más cercana", () => {
  // La maqueta muestra 15,900, 45,700 y 48,200: redondeó hacia abajo 15,965, 45,760 y 48,250.
  const p = proyectar({ inversion: 3500, roas: 2.5, ticket: 80, margen: 60, videos: 4 });
  assert.ok(p.rentable);
  assert.deepEqual(p.conservador, { hoy: 8800, con: 48300, ganancia: 16000, inversion: 22000, videos12: 471, videosMes: 44, creadores: 67 });
  assert.deepEqual(p.optimista, { hoy: 8800, con: 106300, ganancia: 45800, inversion: 48300, videos12: 518, videosMes: 49, creadores: 104 });

  const medio = proyectar({ inversion: 1500, roas: 2.5, ticket: 80, margen: 60, videos: 4 });
  assert.ok(medio.rentable);
  assert.deepEqual(medio.conservador, { hoy: 3800, con: 46700, ganancia: 17300, inversion: 20700, videos12: 413, videosMes: 42, creadores: 52 });
});

test("sin crecimiento rentable devuelve los ROAS necesarios", () => {
  const p = proyectar({ inversion: 3000, roas: 1, ticket: 80, margen: 20, videos: 4 });
  assert.ok(!p.rentable);
  assert.equal(p.equilibrio, 5);
  assert.equal(p.objetivo.toFixed(2), "5.75");
});

test("el código de cálculo usa el formato de la calculadora web", () => {
  assert.equal(codigoCalculo({ inversion: 3500, roas: 2.5, ticket: 80, margen: 60, videos: 4 }), "UGC-3500-2.5-80-60-4-F");
});
