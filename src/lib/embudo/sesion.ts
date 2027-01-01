"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Contacto, Origen, Respuestas, TipoLead } from "./lead.ts";
import type { Reserva } from "./reserva.ts";

/** Lo que el embudo recuerda entre pantallas, solo en esta pestaña. */
export type Sesion = {
  respuestas: Respuestas;
  contacto: Contacto;
  tipo: TipoLead;
  leadId: string;
};

const CLAVES = { sesion: "ugc_embudo_v1", reserva: "ugc_embudo_reserva", origen: "ugc_embudo_origen" };
type Nombre = keyof typeof CLAVES;

/** Respaldo por si el navegador bloquea sessionStorage: dura mientras no se recargue. */
const memoria = new Map<Nombre, string>();
const oyentes = new Set<() => void>();

function leer(nombre: Nombre): string | null {
  try {
    return window.sessionStorage.getItem(CLAVES[nombre]) ?? memoria.get(nombre) ?? null;
  } catch {
    return memoria.get(nombre) ?? null;
  }
}

function guardar(nombre: Nombre, valor: unknown) {
  const json = JSON.stringify(valor);
  memoria.set(nombre, json);
  try {
    window.sessionStorage.setItem(CLAVES[nombre], json);
  } catch {
    // Queda la copia en memoria.
  }
  oyentes.forEach((avisar) => avisar());
}

function parsear(json: string | null): unknown {
  try {
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
}

const suscribir = (avisar: () => void) => {
  oyentes.add(avisar);
  return () => void oyentes.delete(avisar);
};

/** undefined mientras carga (servidor e hidratación); null si no hay nada guardado. */
function useGuardado(nombre: Nombre): unknown {
  const json = useSyncExternalStore(suscribir, () => leer(nombre), () => undefined);
  return useMemo(() => (json === undefined ? undefined : parsear(json)), [json]);
}

export const useSesion = () => useGuardado("sesion") as Sesion | null | undefined;
export const guardarSesion = (sesion: Sesion) => guardar("sesion", sesion);

export const guardarReserva = (reserva: Reserva) => guardar("reserva", reserva);
export const useReserva = () => useGuardado("reserva");

/** Conserva el origen del primer clic aunque la persona navegue o recargue. */
export const guardarOrigen = (origen: Origen) => {
  if (Object.keys(origen).length > 0) guardar("origen", origen);
};
export const leerOrigenGuardado = () => (parsear(leer("origen")) ?? {}) as Origen;
