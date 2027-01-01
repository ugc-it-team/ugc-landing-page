import type { Numeros } from "./proyeccion.ts";

export type Variante = {
  id: string;
  regla: string;
  desde?: number;
  hasta?: number;
  logo?: string;
  texto: string;
};
export type FunFacts = {
  titulo: string;
  preguntas: Record<string, { campo: string; variantes: Variante[] }>;
};

export const miles = (v: number) => Math.round(v).toLocaleString("en-US");
export const soles = (v: number) => `S/ ${miles(v)}`;

/** Elige la variante según la respuesta y reemplaza sus marcadores. */
export function elegirFunFact(facts: FunFacts, pregunta: string, n: Numeros) {
  const { campo, variantes } = facts.preguntas[pregunta];
  const margen = n.margen / 100;
  const roasEscalar = 1.15 / margen;
  const valor = campo === "holgura" ? n.roas - roasEscalar : n[campo as keyof Numeros];
  const variante =
    variantes.find((v) => valor >= (v.desde ?? -Infinity) && valor < (v.hasta ?? Infinity)) ??
    variantes[variantes.length - 1];

  const marcadores: Record<string, string> = {
    inversion: soles(n.inversion),
    roas: `${n.roas.toFixed(1)}x`,
    ventasPor100: soles(n.roas * 100),
    ticket: soles(n.ticket),
    margen: `${Math.round(n.margen)}%`,
    equilibrio: `S/ ${(1 / margen).toFixed(2)}`,
    roasEscalar: `${roasEscalar.toFixed(2)}x`,
    videos:
      n.videos === 0
        ? "ningún contenido nuevo"
        : n.videos === 1
          ? "1 contenido nuevo"
          : `${miles(n.videos)} contenidos nuevos`,
  };
  return {
    id: variante.id,
    logo: variante.logo,
    texto: variante.texto.replace(/\{(\w+)\}/g, (original, k) => marcadores[k] ?? original),
  };
}
