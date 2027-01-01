"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  clasificar, leerEnvio, leerRespuestas, type Contacto, type Origen, type Respuestas, type TipoLead,
} from "./lead.ts";
import type { Reserva } from "./reserva.ts";

/** Lo que el embudo recuerda entre pantallas, solo en esta pestaña. */
export type Sesion = {
  respuestas: Respuestas;
  contacto: Contacto;
  tipo: TipoLead;
  leadId: string;
};

const CLAVES = {
  sesion: "ugc_embudo_v1",
  borrador: "ugc_embudo_borrador",
  reserva: "ugc_embudo_reserva",
  origen: "ugc_embudo_origen",
};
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

/** Lo guardado puede venir de otra versión del embudo: si no es válido, es como si no hubiera nada. */
export function useSesion(): Sesion | null | undefined {
  const guardada = useGuardado("sesion");
  return useMemo(() => {
    if (guardada === undefined) return undefined;
    const envio = leerEnvio(guardada);
    if (!envio) return null;
    const { respuestas, contacto, leadId } = envio;
    return { respuestas, contacto, leadId, tipo: clasificar(respuestas) };
  }, [guardada]);
}
export const guardarSesion = (sesion: Sesion) => guardar("sesion", sesion);

/** Respuestas del cuestionario en curso, para no perderlas al recargar. Sin datos de contacto. */
export function useBorrador(): Partial<Respuestas> {
  const guardado = useGuardado("borrador");
  return useMemo(() => leerRespuestas(guardado), [guardado]);
}
export const cambiarBorrador = (cambio: Partial<Respuestas>) =>
  guardar("borrador", { ...leerRespuestas(parsear(leer("borrador"))), ...cambio });
export const vaciarBorrador = () => guardar("borrador", {});

export const guardarReserva = (reserva: Reserva) => guardar("reserva", reserva);
export const useReserva = () => useGuardado("reserva");

/** Conserva el origen del primer clic aunque la persona navegue o recargue. */
export const guardarOrigen = (origen: Origen) => {
  if (Object.keys(origen).length > 0 && !leer("origen")) guardar("origen", origen);
};
export const leerOrigenGuardado = () => (parsear(leer("origen")) ?? {}) as Origen;
