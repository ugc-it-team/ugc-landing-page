import assert from "node:assert/strict";
import { test } from "node:test";
import { interpretar, PREGUNTAS } from "./preguntas.ts";
import { leerProducto } from "./reserva.ts";

const [inversion, roas, , margen] = PREGUNTAS;

test("interpreta los números como los escribe la gente", () => {
  assert.equal(interpretar(inversion, "3,500"), 3500);
  assert.equal(interpretar(inversion, "3.500"), 3500);
  assert.equal(interpretar(inversion, "S/ 1,250,000"), 1_250_000);
  assert.equal(interpretar(inversion, "749.6"), 750);
  assert.equal(interpretar(inversion, "1500,50"), 1501);
  assert.equal(interpretar(roas, "2,5"), 2.5);
  assert.equal(interpretar(roas, "0"), 0.3);
  assert.equal(interpretar(margen, "99"), 95);
  assert.equal(interpretar(margen, "abc"), null);
  assert.equal(interpretar(margen, ""), null);
  for (const malo of ["-5", "12abc", "1e9"]) assert.equal(interpretar(inversion, malo), null, malo);
  for (const malo of ["3 500", "1,000,000"]) assert.equal(interpretar(roas, malo), null, malo);
  assert.equal(interpretar(inversion, "3 500"), 3500);
  assert.equal(interpretar(roas, "2.5x"), 2.5);
  assert.equal(interpretar(margen, "60 %"), 60);
});

test("valida la respuesta opcional del producto", () => {
  assert.deepEqual(leerProducto({ uid: "abc123", producto: " crema " }), { uid: "abc123", leadId: undefined, producto: "crema" });
  assert.equal(leerProducto({ uid: "abc123", producto: " " }), null);
  assert.equal(leerProducto({ uid: "abc123", producto: "a".repeat(201) }), null);
  assert.equal(leerProducto({ uid: "<", producto: "crema" }), null);
  assert.equal(leerProducto(null), null);
});
