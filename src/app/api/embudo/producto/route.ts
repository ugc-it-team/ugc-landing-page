import { embudoActivo, entregar, leerJson } from "@/lib/embudo/entrega";
import { leerProducto } from "@/lib/embudo/reserva";

export async function POST(request: Request) {
  if (!embudoActivo()) return new Response(null, { status: 404 });

  const envio = leerProducto(await leerJson(request));
  if (!envio) return Response.json({ error: "datos-invalidos" }, { status: 400 });
  try {
    await entregar("producto", envio);
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Embudo: falló la entrega del producto");
    return Response.json({ error: "no-entregado" }, { status: 503 });
  }
  return Response.json({ ok: true });
}
