/** Pase que deja la reserva de Cal.com para poder ver /gracias. */
export type Reserva = { uid: string; t: number; inicio?: string };

const VALIDEZ_MS = 30 * 60 * 1000;
const UID_RE = /^[\w-]{4,80}$/;

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

/** Lee el aviso `bookingSuccessful` o `bookingSuccessfulV2`. Sin uid válido no hay reserva. */
export function leerReserva(evento: unknown, ahora: number): Reserva | null {
  const detalle = esObjeto(evento) && esObjeto(evento.detail) ? evento.detail : null;
  const datos = detalle && esObjeto(detalle.data) ? detalle.data : null;
  if (!datos) return null;
  const booking = esObjeto(datos.booking) ? datos.booking : {};
  const uid = datos.uid ?? booking.uid;
  if (typeof uid !== "string" || !UID_RE.test(uid)) return null;
  const inicio = datos.startTime ?? booking.startTime ?? datos.date;
  const valido = typeof inicio === "string" && !Number.isNaN(Date.parse(inicio));
  return { uid, t: ahora, ...(valido ? { inicio } : {}) };
}

export function paseVigente(valor: unknown, ahora: number): Reserva | null {
  if (!esObjeto(valor) || typeof valor.uid !== "string" || typeof valor.t !== "number") return null;
  const edad = ahora - valor.t;
  if (!UID_RE.test(valor.uid) || edad < 0 || edad >= VALIDEZ_MS) return null;
  const inicio = typeof valor.inicio === "string" ? valor.inicio : undefined;
  return { uid: valor.uid, t: valor.t, inicio };
}

/** «viernes 18 de diciembre a las 10:00 a. m.», siempre en hora de Lima. */
export function fechaLima(iso: string): string | null {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return null;
  const partes = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima", weekday: "long", day: "numeric", month: "long",
    hour: "numeric", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(fecha);
  const de = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "";
  const hora = Number(de("hour"));
  return `${de("weekday")} ${de("day")} de ${de("month")} a las ${hora % 12 || 12}:${de("minute")} ${hora < 12 ? "a. m." : "p. m."}`;
}

export const MAX_PRODUCTO = 200;

/** Valida la respuesta opcional de /gracias. */
export function leerProducto(cuerpo: unknown) {
  if (!esObjeto(cuerpo)) return null;
  const { uid, leadId, producto } = cuerpo;
  if (typeof uid !== "string" || !UID_RE.test(uid)) return null;
  if (typeof producto !== "string" || !producto.trim() || producto.length > MAX_PRODUCTO) return null;
  const lead = typeof leadId === "string" && UID_RE.test(leadId) ? leadId : undefined;
  return { uid, leadId: lead, producto: producto.trim() };
}
