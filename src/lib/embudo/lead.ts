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

const EMAIL_RE =
  /^[^\s@.,;:<>()"]+(?:\.[^\s@.,;:<>()"]+)*@(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+\p{L}{2,}$/u;

/** Solo los dígitos, sin el prefijo del país si la persona lo escribió. null si hay otra cosa. */
export function numeroWhatsapp(pais: string, escrito: string): string | null {
  const limpio = escrito.trim();
  if (!/^\+?[\d\s().-]*$/.test(limpio)) return null;
  const digitos = limpio.replace(/\D/g, "");
  if (limpio.startsWith("+")) return digitos.startsWith(pais) ? digitos.slice(pais.length) : null;
  // En Perú el prefijo se reconoce también sin «+»: un celular tiene 9 dígitos.
  return pais === "51" && /^51\d{9}$/.test(digitos) ? digitos.slice(2) : digitos;
}

export function erroresContacto(c: Contacto): Partial<Record<CampoContacto, string>> {
  const e: Partial<Record<CampoContacto, string>> = {};
  const email = c.email.trim();
  const numero = numeroWhatsapp(c.pais, c.whatsapp);
  if (c.nombre.trim().length < 2) e.nombre = "Escribe tu nombre.";
  if (!email) e.email = "Escribe tu email.";
  else if (!EMAIL_RE.test(email)) {
    e.email = "Revisa tu email: parece incompleto (ej. nombre@tumarca.com).";
  }
  if (numero === "") e.whatsapp = "Escribe tu número de WhatsApp.";
  else if (c.pais === "51") {
    if (!numero || !/^9\d{8}$/.test(numero)) {
      e.whatsapp = "Ingresa un celular de Perú: 9 dígitos que empiezan con 9.";
    }
  } else if (!numero) {
    e.whatsapp = "Revisa tu número: usa solo dígitos y el código del país elegido.";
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
export type EnvioLead = {
  respuestas: Respuestas;
  contacto: Contacto;
  origen: Origen;
  /** Lo crea el navegador y lo repite al reintentar, para reconocer un envío duplicado. */
  leadId: string;
};

const esObjeto = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const numero = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
const clave = <T extends object>(v: unknown, opciones: T) =>
  typeof v === "string" && Object.hasOwn(opciones, v) ? (v as keyof T) : null;
const texto = (v: unknown, max: number) =>
  typeof v === "string" && v.length <= max && !/\p{Cc}/u.test(v) ? v.trim() : null;
const UUID_RE = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

/** Límites amplios: solo descartan valores imposibles, no corrigen respuestas. */
export const LIMITES = {
  inversion: [0, 100_000_000],
  roas: [0.3, 1000],
  ticket: [1, 10_000_000],
  margen: [5, 95],
  videos: [0, 100_000],
} as const;

/** Conserva solo las respuestas válidas. */
export function leerRespuestas(v: unknown): Partial<Respuestas> {
  if (!esObjeto(v)) return {};
  const r: Partial<Respuestas> = {};
  for (const campo of ["inversion", "roas", "ticket", "margen", "videos"] as const) {
    const [min, max] = LIMITES[campo];
    const n = numero(v[campo], min, max);
    if (n !== null) r[campo] = n;
  }
  const canal = clave(v.canal, CANALES);
  const rol = clave(v.rol, ROLES);
  const cuando = clave(v.cuando, PLAZOS);
  return { ...r, ...(canal && { canal }), ...(rol && { rol }), ...(cuando && { cuando }) };
}

/** Valida el cuerpo recibido por el servidor. Devuelve null si algo no es válido. */
export function leerEnvio(cuerpo: unknown): EnvioLead | null {
  if (!esObjeto(cuerpo) || !esObjeto(cuerpo.respuestas) || !esObjeto(cuerpo.contacto)) return null;
  const { inversion, roas, ticket, margen, videos, canal, rol, cuando } = leerRespuestas(cuerpo.respuestas);
  const c = cuerpo.contacto;
  const nombre = texto(c.nombre, 100);
  const email = texto(c.email, 254);
  const whatsapp = texto(c.whatsapp, 40);
  const pais = PAISES.find(([codigo]) => codigo === c.pais)?.[0];
  if (
    inversion === undefined || roas === undefined || ticket === undefined || margen === undefined ||
    videos === undefined || !canal || !rol || !cuando || nombre === null || email === null ||
    whatsapp === null || !pais || typeof cuerpo.leadId !== "string" || !UUID_RE.test(cuerpo.leadId)
  ) {
    return null;
  }

  const contacto = { nombre, email, whatsapp, pais, acepta: c.acepta === true };
  if (Object.keys(erroresContacto(contacto)).length > 0) return null;
  contacto.whatsapp = numeroWhatsapp(pais, whatsapp) ?? "";

  const origen: Origen = {};
  if (esObjeto(cuerpo.origen)) {
    for (const k of CLAVES_ORIGEN) {
      const v = texto(cuerpo.origen[k], 500);
      if (v) origen[k] = v;
    }
  }
  return {
    respuestas: { inversion, roas, ticket, margen, videos, canal, rol, cuando },
    contacto,
    origen,
    leadId: cuerpo.leadId,
  };
}
