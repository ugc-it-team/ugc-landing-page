import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { elegirFunFact, type FunFacts } from "./fun-facts.ts";
import { clasificar, erroresContacto, leerEnvio, leerOrigen, leerRespuestas, numeroWhatsapp } from "./lead.ts";
import { fechaLima, leerReserva, paseVigente } from "./reserva.ts";

const facts: FunFacts = JSON.parse(
  readFileSync(new URL("../../content/embudo/fun-facts.json", import.meta.url), "utf8"),
);
const numeros = { inversion: 3000, roas: 2.5, ticket: 80, margen: 60, videos: 4 };
const contacto = { nombre: "Lucía", email: "lucia@mimarca.com", pais: "51", whatsapp: "987 654 321", acepta: true };
const envio = { respuestas: { ...numeros, canal: "ecommerce", rol: "dueno", cuando: "este-mes" }, contacto, origen: { utm_source: "meta", otro: "x" }, leadId: "7be1aa1d-92db-4c85-9f64-513aaa302f5e" };

test("clasifica según las reglas y sus límites", () => {
  const base = { canal: "ecommerce", cuando: "este-mes" } as const;
  assert.equal(clasificar({ ...base, inversion: 749.99 }), "no-calificado");
  assert.equal(clasificar({ ...base, inversion: 750 }), "medio");
  assert.equal(clasificar({ ...base, inversion: 1999 }), "medio");
  assert.equal(clasificar({ ...base, inversion: 2000 }), "calificado");
  assert.equal(clasificar({ inversion: 2000, canal: "marketplaces", cuando: "1-3-meses" }), "calificado");
  assert.equal(clasificar({ inversion: 2000, canal: "ambos", cuando: "explorando" }), "medio");
  assert.equal(clasificar({ inversion: 9000, canal: "whatsapp-redes", cuando: "este-mes" }), "medio");
  assert.equal(clasificar({ inversion: 9000, canal: "otro", cuando: "este-mes" }), "medio");
});

test("valida los datos de contacto", () => {
  assert.deepEqual(erroresContacto(contacto), {});
  assert.deepEqual(Object.keys(erroresContacto({ nombre: " ", email: "", pais: "51", whatsapp: "", acepta: false })), ["nombre", "email", "whatsapp", "acepta"]);
  assert.match(erroresContacto({ ...contacto, email: "lucia@mimarca" }).email ?? "", /incompleto/);
  assert.match(erroresContacto({ ...contacto, whatsapp: "812 345" }).whatsapp ?? "", /9 dígitos/);
  assert.equal(erroresContacto({ ...contacto, pais: "56", whatsapp: "1234567" }).whatsapp, undefined);
  assert.match(erroresContacto({ ...contacto, pais: "56", whatsapp: "123456" }).whatsapp ?? "", /incompleto/);
});

test("rechaza emails mal formados y números con letras", () => {
  for (const email of ["ana@marca..com", "ana@-marca.com", "ana..b@marca.com", "a,b@marca.com", "ana@marca.c"]) {
    assert.ok(erroresContacto({ ...contacto, email }).email, email);
  }
  for (const email of ["ana.b+1@sub.marca.com.pe", "ana@peñaflor.pe"]) {
    assert.equal(erroresContacto({ ...contacto, email }).email, undefined, email);
  }
  assert.ok(erroresContacto({ ...contacto, whatsapp: "abc987654321" }).whatsapp);
  assert.ok(erroresContacto({ ...contacto, pais: "56", whatsapp: "abc1234567xyz" }).whatsapp);
});

test("quita el prefijo del país del WhatsApp", () => {
  assert.equal(numeroWhatsapp("51", "+51 987 654 321"), "987654321");
  assert.equal(numeroWhatsapp("51", "51987654321"), "987654321");
  assert.equal(numeroWhatsapp("56", "+56 (9) 1234-5678"), "912345678");
  assert.equal(numeroWhatsapp("56", "+51 987654321"), null);
  assert.equal(leerEnvio({ ...envio, contacto: { ...contacto, whatsapp: "+51 987-654-321" } })?.contacto.whatsapp, "987654321");
});

test("descarta lo guardado con otra forma", () => {
  assert.deepEqual(leerRespuestas({ inversion: 500, roas: "2", canal: "x", rol: "dueno" }), { inversion: 500, rol: "dueno" });
  assert.deepEqual(leerRespuestas(null), {});
  assert.equal(leerEnvio({ respuestas: envio.respuestas, contacto: {} }), null);
});

test("el servidor acepta un envío válido y rechaza los manipulados", () => {
  assert.deepEqual(leerEnvio(envio)?.origen, { utm_source: "meta" });
  const con = (r: object) => leerEnvio({ ...envio, respuestas: { ...envio.respuestas, ...r } });
  assert.equal(leerEnvio(null), null);
  assert.equal(leerEnvio([]), null);
  assert.equal(con({ inversion: "3000" }), null);
  assert.equal(con({ inversion: -1 }), null);
  assert.equal(con({ margen: 0 }), null);
  assert.equal(con({ canal: "toString" }), null);
  assert.equal(leerEnvio({ ...envio, contacto: { ...contacto, acepta: "true" } }), null);
  assert.equal(leerEnvio({ ...envio, contacto: { ...contacto, nombre: "a".repeat(101) } }), null);
  assert.equal(leerEnvio({ ...envio, contacto: { ...contacto, pais: "999" } }), null);
  assert.equal(leerEnvio({ ...envio, contacto: { ...contacto, nombre: "Ana\nBcc: x" } }), null);
  assert.equal(leerEnvio({ ...envio, leadId: "=1" }), null);
});

test("solo guarda los parámetros de origen conocidos", () => {
  assert.deepEqual(leerOrigen(new URLSearchParams("utm_content=a&fbclid=b&x=c")), { utm_content: "a", fbclid: "b" });
});

test("elige el dato curioso por rango y reemplaza los marcadores", () => {
  const id = (p: string, n: object) => elegirFunFact(facts, p, { ...numeros, ...n }).id;
  assert.equal(id("inversion", { inversion: 749 }), "inversion-baja");
  assert.equal(id("inversion", { inversion: 750 }), "inversion-media");
  assert.equal(id("inversion", { inversion: 5000 }), "inversion-alta");
  assert.equal(id("roas", { roas: 2 }), "roas-bueno");
  assert.equal(id("ticket", { ticket: 149 }), "ticket-impulso");
  assert.equal(id("margen", {}), "margen-holgura");
  assert.equal(id("margen", { roas: 1.6, margen: 35 }), "margen-ajustado");
  assert.equal(id("contenidos", { videos: 6 }), "contenidos-volumen");
  assert.equal(id("contenidos", { videos: 20 }), "contenidos-escala");
  for (const [p, { variantes }] of Object.entries(facts.preguntas)) {
    for (const v of variantes) {
      const uno = elegirFunFact({ ...facts, preguntas: { [p]: { campo: "ticket", variantes: [{ ...v, desde: undefined, hasta: undefined }] } } }, p, numeros);
      assert.doesNotMatch(uno.texto, /\{\w+\}/);
    }
  }
});

test("lee las dos versiones del aviso de reserva de Cal.com", () => {
  const inicio = "2026-12-18T15:00:00.000Z";
  assert.deepEqual(leerReserva({ detail: { data: { uid: "abc123", startTime: inicio } } }, 5), { uid: "abc123", t: 5, inicio });
  assert.deepEqual(leerReserva({ detail: { data: { booking: { uid: "abc123", startTime: inicio } } } }, 5), { uid: "abc123", t: 5, inicio });
  assert.equal(leerReserva({ detail: { data: {} } }, 5), null);
  assert.equal(leerReserva(undefined, 5), null);
});

test("el pase de reserva vence a los 30 minutos", () => {
  assert.equal(paseVigente({ uid: "abc123", t: 0 }, 29 * 60_000)?.uid, "abc123");
  assert.equal(paseVigente({ uid: "abc123", t: 0 }, 30 * 60_000), null);
  assert.equal(paseVigente({ uid: "abc123", t: 10 }, 5), null);
  assert.equal(paseVigente({ uid: "<x>", t: 0 }, 1), null);
});

test("muestra la fecha en hora de Lima", () => {
  assert.equal(fechaLima("2026-12-18T15:00:00.000Z"), "viernes 18 de diciembre a las 10:00 a. m.");
  assert.equal(fechaLima("2026-12-19T00:30:00.000Z"), "viernes 18 de diciembre a las 7:30 p. m.");
  assert.equal(fechaLima("x"), null);
});
