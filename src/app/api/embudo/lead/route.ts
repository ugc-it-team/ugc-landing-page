import { embudoActivo, entregar, leerJson } from "@/lib/embudo/entrega";
import { clasificar, leerEnvio } from "@/lib/embudo/lead";
import { codigoCalculo } from "@/lib/embudo/proyeccion";

export async function POST(request: Request) {
  if (!embudoActivo()) return new Response(null, { status: 404 });

  const envio = leerEnvio(await leerJson(request));
  if (!envio) return Response.json({ error: "datos-invalidos" }, { status: 400 });

  // El tipo se decide aquí: el navegador podría enviar cualquier cosa.
  const tipo = clasificar(envio.respuestas);
  const leadId = crypto.randomUUID();
  try {
    await entregar("lead", {
      ...envio,
      tipo,
      leadId,
      codigo: codigoCalculo(envio.respuestas),
      fecha: new Date().toISOString(),
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Embudo: falló la entrega del lead");
    return Response.json({ error: "no-entregado" }, { status: 503 });
  }
  return Response.json({ tipo, leadId });
}
