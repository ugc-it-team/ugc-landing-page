# Embudo de anuncios de Meta

Origen: ticket ClickUp wdq3czm2uy y paquete `entrega-maquetas-embudo.zip` (`ENTREGA.md`).

## Objetivo
Convertir el tráfico de anuncios en llamadas: `/calculadora` → `/resultados` → reserva en Cal.com → `/gracias`.

## Alcance
- Las tres pantallas, móvil primero, con los textos de las maquetas y sin la barra de maqueta.
- Cálculo con `simulate()` de la entrega, sin cambiar fórmulas ni supuestos, y clasificación del lead.
- Rutas ocultas (noindex, `X-Robots-Tag`, sin enlaces ni sitemap) y protegidas.
- Calendario de Cal.com insertado y pase de reserva para `/gracias`.
- Eventos del Pixel con `eventID`, solo con consentimiento.
- Endpoint propio que valida y clasifica en el servidor, listo para conectar los envíos.

## Fuera de alcance (faltan accesos)
Envío a Google Sheets, emails por Zoho, Conversions API y guardado del producto de `/gracias`.
Cambiar la landing pública.

## Criterios de aceptación
- CA1: el motor da los mismos resultados que el original en todos los casos de referencia.
- CA2: la clasificación cumple las reglas en sus límites (750, 2,000, canal y plazo).
- CA3: el cuestionario recorre 9 pasos, conserva respuestas al volver y muestra el dato curioso correcto.
- CA4: el formulario muestra cada error indicado y no avanza con datos inválidos.
- CA5: `/resultados` muestra cifras calculadas y la versión que corresponde al lead.
- CA6: sin crecimiento rentable no aparecen cifras negativas, sino «Lo que necesitas para escalar».
- CA7: `/resultados` sin datos y `/gracias` sin reserva llevan a `/calculadora`.
- CA8: `Schedule` sale una sola vez por reserva; sin consentimiento no sale ningún evento.
- CA9: las tres rutas llevan noindex y no están en el sitemap ni enlazadas.
- CA10: sin scroll horizontal a 360 px; áreas táctiles de 44 px.
- CA11: en producción las rutas y el endpoint dan 404 hasta poner `EMBUDO_ENABLED=true`.

## Diseño técnico
- `src/lib/embudo/`: `simulate.ts`, `proyeccion.ts`, `lead.ts` (validación y clasificación), `sesion.ts`, `eventos.ts`.
- `src/content/embudo/fun-facts.json`: textos editables por marketing.
- `src/app/(embudo)/`: rutas, estilos acotados a `.embudo` y layout con noindex y el interruptor.
- `src/app/api/embudo/lead/route.ts`: el servidor recalcula el tipo de lead; no confía en el cliente.
- Pruebas con `node --test` (sin dependencias nuevas; requiere Node 22.18 o superior).

## Riesgos y preguntas abiertas
- Con inversión menor a S/ 500 el motor usa S/ 500. La pantalla lo aclara. Confirmar con UGConnect.
- Quien rechaza las cookies no se mide en Meta. Confirmar con UGConnect.
- Faltan los títulos y enlaces de las 3 piezas para leads no calificados.

## Plan
- T1: motor, proyección y clasificación, con pruebas.
- T2: layout, interruptor, estilos y noindex.
- T3: `/calculadora` y endpoint del lead.
- T4: `/resultados` y Cal.com.
- T5: `/gracias` y eventos.
