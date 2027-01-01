"use client";

import { useEffect, useRef, useState } from "react";
import { leerReserva, type Reserva } from "@/lib/embudo/reserva";

/** Evento de Cal.com del embudo (30 minutos). Es público: no es un secreto. */
const EVENTO = "ugconnect/diagnostico";
const SCRIPT = "https://app.cal.com/embed/embed.js";

type Api = { (...args: unknown[]): void; q?: unknown[] };
type CalGlobal = Api & { ns: Record<string, Api>; loaded?: boolean };
declare global {
  interface Window {
    Cal?: CalGlobal;
  }
}

const alFallarCarga = new Set<() => void>();

/** Cargador oficial de Cal.com: crea una cola que su script vacía al llegar. */
function cargarCal(): CalGlobal {
  if (window.Cal) return window.Cal;
  const encolar = (api: Api, args: unknown[]) => void (api.q ??= []).push(args);
  const cal = ((...args: unknown[]) => {
    const [accion, espacio] = args;
    if (accion === "init" && typeof espacio === "string") {
      const api: Api = (...a: unknown[]) => encolar(api, a);
      cal.ns[espacio] ??= api;
      encolar(cal.ns[espacio], args);
      encolar(cal, ["initNamespace", espacio]);
      return;
    }
    encolar(cal, args);
  }) as CalGlobal;
  cal.ns = {};
  cal.q = [];
  cal.loaded = true;
  window.Cal = cal;

  const script = document.createElement("script");
  script.src = SCRIPT;
  script.async = true;
  script.onerror = () => {
    window.Cal = undefined; // permite reintentar al volver a la pantalla
    script.remove();
    alFallarCarga.forEach((avisarFallo) => avisarFallo());
  };
  document.head.appendChild(script);
  return cal;
}

let instancias = 0;

type Props = {
  nombre: string;
  email: string;
  notas: string;
  onReserva: (reserva: Reserva) => void;
  ref?: React.Ref<HTMLDivElement>;
};

export function Agenda({ nombre, email, notas, onReserva, ref }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const avisar = useRef(onReserva);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    avisar.current = onReserva;
  }, [onReserva]);

  useEffect(() => {
    const destino = contenedor.current;
    if (!destino) return;
    let vigente = true;
    const alReservar = (evento: unknown) => {
      // Cal.com avisa con las dos versiones del evento: solo cuenta la primera.
      const reserva = vigente ? leerReserva(evento, Date.now()) : null;
      if (!reserva) return;
      vigente = false;
      avisar.current(reserva);
    };
    const avisarFallo = () => setFallo(true);
    alFallarCarga.add(avisarFallo);
    // En diferido: si el componente se desmonta enseguida, no queda un calendario de más.
    const inicio = setTimeout(() => {
      const espacio = `embudo${++instancias}`;
      const cal = cargarCal();
      cal("init", espacio, { origin: "https://cal.com" });
      const api = cal.ns[espacio];
      api("inline", {
        elementOrSelector: destino,
        calLink: EVENTO,
        config: { layout: "month_view", theme: "light", name: nombre, email, notes: notas },
      });
      api("ui", {
        layout: "month_view",
        theme: "light",
        cssVarsPerTheme: { light: { "cal-brand": "#5D2978" }, dark: { "cal-brand": "#B78ACD" } },
      });
      api("on", { action: "bookingSuccessfulV2", callback: alReservar });
      api("on", { action: "bookingSuccessful", callback: alReservar });
    });
    return () => {
      vigente = false;
      alFallarCarga.delete(avisarFallo);
      clearTimeout(inicio);
      destino.replaceChildren();
    };
  }, [nombre, email, notas]);

  return (
    <div ref={ref} id="agenda" tabIndex={-1} role="region" aria-label="Calendario para agendar">
      {fallo && (
        <p className="alert cal-aviso" role="alert">
          <span>
            No pudimos cargar el calendario.{" "}
            <a href={`https://cal.com/${EVENTO}`} target="_blank" rel="noopener">
              Ábrelo en Cal.com
            </a>{" "}
            y te llegará la confirmación por correo.
          </span>
        </p>
      )}
      <div className="cal" ref={contenedor} hidden={fallo} />
    </div>
  );
}
