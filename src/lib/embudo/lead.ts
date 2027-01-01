import type { Numeros } from "./proyeccion.ts";

/** Validación y clasificación del lead. Las usan el formulario y el servidor. */

export const CANALES = {
  ecommerce: "Tienda online propia",
  marketplaces: "Marketplaces",
  ambos: "Tienda online y marketplaces",
  "whatsapp-redes": "Solo WhatsApp y redes",
  otro: "Otro",
} as const;
export const ROLES = {
  dueno: "Dueño o fundador",
  marketing: "Gerente o jefe de marketing",
  ecommerce: "Gerente de ecommerce",
  agencia: "Agencia",
  otro: "Otro",
} as const;
export const PLAZOS = {
  "este-mes": "Este mes",
  "1-3-meses": "En 1 a 3 meses",
  explorando: "Solo estoy explorando",
} as const;

export type Canal = keyof typeof CANALES;
export type Rol = keyof typeof ROLES;
export type Plazo = keyof typeof PLAZOS;
export type TipoLead = "calificado" | "medio" | "no-calificado";

export const PAISES = [
  ["51", "🇵🇪"], ["54", "🇦🇷"], ["591", "🇧🇴"], ["56", "🇨🇱"], ["57", "🇨🇴"], ["593", "🇪🇨"],
  ["34", "🇪🇸"], ["1", "🇺🇸"], ["52", "🇲🇽"], ["598", "🇺🇾"], ["58", "🇻🇪"],
] as const;

const VENDE_ONLINE: readonly Canal[] = ["ecommerce", "marketplaces", "ambos"];

/** Reglas confirmadas por UGConnect (ENTREGA.md, sección 4). */
export function clasificar(r: { inversion: number; canal: Canal; cuando: Plazo }): TipoLead {
  if (r.inversion < 750) return "no-calificado";
  if (r.inversion >= 2000 && VENDE_ONLINE.includes(r.canal) && r.cuando !== "explorando") {
    return "calificado";
  }
  return "medio";
}

export type Contacto = {
  nombre: string;
  email: string;
  pais: string;
  whatsapp: string;
  acepta: boolean;
};
export type CampoContacto = "nombre" | "email" | "whatsapp" | "acepta";
export const CAMPOS_CONTACTO: readonly CampoContacto[] = ["nombre", "email", "whatsapp", "acepta"];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function erroresContacto(c: Contacto): Partial<Record<CampoContacto, string>> {
  const e: Partial<Record<CampoContacto, string>> = {};
  const email = c.email.trim();
  const numero = c.whatsapp.replace(/\D/g, "");
  if (c.nombre.trim().length < 2) e.nombre = "Escribe tu nombre.";
  if (!email) e.email = "Escribe tu email.";
  else if (!EMAIL_RE.test(email)) {
    e.email = "Revisa tu email: parece incompleto (ej. nombre@tumarca.com).";
  }
  if (!numero) e.whatsapp = "Escribe tu número de WhatsApp.";
  else if (c.pais === "51") {
    if (!/^9\d{8}$/.test(numero)) {
      e.whatsapp = "Ingresa un celular de Perú: 9 dígitos que empiezan con 9.";
    }
  } else if (numero.length < 7 || numero.length > 15) {
    e.whatsapp = "Revisa tu número: parece incompleto.";
  }
  if (!c.acepta) e.acepta = "Marca la casilla para ver tus resultados.";
  return e;
}

export const CLAVES_ORIGEN = [
  "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid",
] as const;
export type Origen = Partial<Record<(typeof CLAVES_ORIGEN)[number], string>>;

export function leerOrigen(params: URLSearchParams): Origen {
  const origen: Origen = {};
  for (const clave of CLAVES_ORIGEN) {
    const valor = params.get(clave);
    if (valor) origen[clave] = valor.slice(0, 500);
  }
  return origen;
}

export type Respuestas = Numeros & { canal: Canal; rol: Rol; cuando: Plazo };
export type EnvioLead = { respuestas: Respuestas; contacto: Contacto; origen: Origen };

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const numero = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
const clave = <T extends object>(v: unknown, opciones: T) =>
  typeof v === "string" && Object.hasOwn(opciones, v) ? (v as keyof T) : null;
const texto = (v: unknown, max: number) =>
  typeof v === "string" && v.length <= max ? v.trim() : null;

/** Límites amplios: solo descartan valores imposibles, no corrigen respuestas. */
export const LIMITES = {
  inversion: [0, 100_000_000],
  roas: [0.3, 1000],
  ticket: [1, 10_000_000],
  margen: [5, 95],
  videos: [0, 100_000],
} as const;

/** Valida el cuerpo recibido por el servidor. Devuelve null si algo no es válido. */
export function leerEnvio(cuerpo: unknown): EnvioLead | null {
  if (!esObjeto(cuerpo) || !esObjeto(cuerpo.respuestas) || !esObjeto(cuerpo.contacto)) return null;
  const r = cuerpo.respuestas;
  const c = cuerpo.contacto;

  const inversion = numero(r.inversion, ...LIMITES.inversion);
  const roas = numero(r.roas, ...LIMITES.roas);
  const ticket = numero(r.ticket, ...LIMITES.ticket);
  const margen = numero(r.margen, ...LIMITES.margen);
  const videos = numero(r.videos, ...LIMITES.videos);
  const canal = clave(r.canal, CANALES);
  const rol = clave(r.rol, ROLES);
  const cuando = clave(r.cuando, PLAZOS);
  const nombre = texto(c.nombre, 100);
  const email = texto(c.email, 254);
  const whatsapp = texto(c.whatsapp, 40);
  const pais = PAISES.find(([codigo]) => codigo === c.pais)?.[0];
  if (
    inversion === null || roas === null || ticket === null || margen === null || videos === null ||
    !canal || !rol || !cuando || nombre === null || email === null || whatsapp === null || !pais
  ) {
    return null;
  }

  const contacto = { nombre, email, whatsapp, pais, acepta: c.acepta === true };
  if (Object.keys(erroresContacto(contacto)).length > 0) return null;

  const origen: Origen = {};
  if (esObjeto(cuerpo.origen)) {
    for (const k of CLAVES_ORIGEN) {
      const v = texto(cuerpo.origen[k], 500);
      if (v) origen[k] = v;
    }
  }
  return { respuestas: { inversion, roas, ticket, margen, videos, canal, rol, cuando }, contacto, origen };
}
