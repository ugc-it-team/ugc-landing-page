const PIXEL_ID = "2555784401592045";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

/** El script y su cola solo se crean tras aceptar las cookies publicitarias. */
export function ensureMetaPixel() {
  if (window.fbq) return;

  const fbq: Fbq = Object.assign(
    (...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod(...args);
      else fbq.queue.push(args);
    },
    { queue: [] as unknown[][], loaded: true, version: "2.0" },
  );

  window.fbq = window._fbq = fbq;
  fbq("init", PIXEL_ID);

  // En desarrollo los eventos se quedan en `window.fbq.queue`: las pruebas no deben
  // llegar a la cuenta real, que los usa para optimizar los anuncios.
  if (process.env.NODE_ENV !== "production") return;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
}

export function trackPageView() {
  window.fbq?.("track", "PageView");
}

/** Mide la apertura del enlace, no el envío de un mensaje ni un lead. */
export function trackWhatsAppClick() {
  window.fbq?.("trackCustom", "WhatsAppClick");
}

export function setMetaConsent(granted: boolean) {
  window.fbq?.("consent", granted ? "grant" : "revoke");
}

type Evento = {
  nombre: string;
  personalizado?: boolean;
  datos?: Record<string, unknown>;
  /** El mismo ID servirá para deduplicar con Conversions API. */
  eventID: string;
  /** Clave para no repetir el evento: en esta pestaña o, si es permanente, en este navegador. */
  unaVez?: { clave: string; permanente?: boolean };
};

let consentimiento: "unset" | "accepted" | "rejected" = "unset";
let pendientes: Evento[] = [];
const enviados = new Set<string>();

function enviar(evento: Evento) {
  const { unaVez } = evento;
  if (unaVez) {
    if (enviados.has(unaVez.clave)) return;
    enviados.add(unaVez.clave);
    try {
      const almacen = unaVez.permanente ? window.localStorage : window.sessionStorage;
      if (almacen.getItem(unaVez.clave)) return;
      almacen.setItem(unaVez.clave, "1");
    } catch {
      // Sin almacenamiento, `enviados` evita repetirlo hasta que se recargue.
    }
  }
  window.fbq?.(
    evento.personalizado ? "trackCustom" : "track",
    evento.nombre,
    evento.datos ?? {},
    { eventID: evento.eventID },
  );
}

/** Envía el evento si hay permiso, lo guarda si aún no se decide y lo descarta si se rechazó. */
export function trackEvento(evento: Evento) {
  if (consentimiento === "accepted") enviar(evento);
  else if (consentimiento === "unset") pendientes.push(evento);
}

/** La llama el aviso de cookies, después de PageView, cada vez que cambia la elección. */
export function aplicarConsentimiento(eleccion: typeof consentimiento) {
  consentimiento = eleccion;
  if (eleccion === "unset") return;
  const cola = pendientes;
  pendientes = [];
  if (eleccion === "accepted") cola.forEach(enviar);
}
