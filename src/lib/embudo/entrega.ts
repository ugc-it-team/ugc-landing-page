/**
 * Único punto de salida de los datos del embudo (hoja de cálculo y emails).
 *
 * PENDIENTE: conectar Google Sheets y Zoho cuando UGConnect entregue los accesos.
 * Mientras tanto, en producción falla a propósito: es preferible mostrar un error a
 * decirle a la persona que recibimos sus datos y perderlos.
 *
 * Al conectarlo: no repetir un `leadId` ya recibido, escribir en Sheets con
 * `valueInputOption: RAW` (un nombre puede empezar con «=») y limitar las peticiones por IP.
 */
export async function entregar(tipo: "lead" | "producto", datos: object): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error(`Embudo: no hay destino configurado para «${tipo}»`);
  }
  // Sin valores: los datos personales no deben quedar en los registros.
  console.info(`[embudo] ${tipo} simulado, campos: ${Object.keys(datos).join(", ")}`);
}

/** El embudo solo existe en producción cuando se enciende de forma explícita. */
export const embudoActivo = () =>
  process.env.NODE_ENV !== "production" || process.env.EMBUDO_ENABLED === "true";

const MAX_CUERPO = 10_000;

/** Lee un cuerpo JSON pequeño. Devuelve null si no lo es. */
export async function leerJson(request: Request): Promise<unknown> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null;
  try {
    const texto = await request.text();
    return texto.length > MAX_CUERPO ? null : JSON.parse(texto);
  } catch {
    return null;
  }
}
