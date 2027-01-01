import { LIMITES } from "./lead.ts";
import { miles } from "./fun-facts.ts";
import type { Numeros } from "./proyeccion.ts";

export type Pregunta = {
  id: string;
  campo: keyof Numeros;
  titulo: string;
  sub: string;
  prefijo?: string;
  sufijo?: string;
  min: number;
  max: number;
  paso: number;
  decimales: 0 | 1;
  etiquetas: [string, string];
};

/** Rangos de la barra. La casilla acepta valores mayores, hasta LIMITES. */
export const PREGUNTAS: Pregunta[] = [
  {
    id: "inversion", campo: "inversion", titulo: "¿Cuánto inviertes hoy al mes en Meta Ads?",
    sub: "Lo que pagas a Facebook e Instagram en anuncios en un mes normal. Si aún no inviertes, deja 0.",
    prefijo: "S/", min: 0, max: 60000, paso: 250, decimales: 0, etiquetas: ["S/ 0", "S/ 60,000+"],
  },
  {
    id: "roas", campo: "roas", titulo: "¿Cuánto vendes por cada sol invertido?",
    sub: "Es tu ROAS. Si no lo sabes, deja el valor sugerido.",
    sufijo: "x", min: 1, max: 6, paso: 0.1, decimales: 1, etiquetas: ["1x", "6x+"],
  },
  {
    id: "ticket", campo: "ticket", titulo: "¿Cuál es tu ticket promedio?",
    sub: "Lo que gasta en promedio un cliente en cada compra.",
    prefijo: "S/", min: 20, max: 1500, paso: 10, decimales: 0, etiquetas: ["S/ 20", "S/ 1,500+"],
  },
  {
    id: "margen", campo: "margen", titulo: "¿Cuál es el margen de tu producto?",
    sub: "Lo que te queda de cada venta después del costo del producto.",
    sufijo: "%", min: 20, max: 85, paso: 1, decimales: 0, etiquetas: ["20%", "85%+"],
  },
  {
    id: "contenidos", campo: "videos", titulo: "¿Cuántos contenidos nuevos pautas al mes?",
    sub: "Videos o piezas nuevas que subes a tus anuncios cada mes.",
    min: 0, max: 30, paso: 1, decimales: 0, etiquetas: ["0", "30+"],
  },
];

export const INICIALES: Numeros = { inversion: 3000, roas: 2.5, ticket: 80, margen: 60, videos: 4 };

export const formatear = (p: Pregunta, v: number) => (p.decimales ? v.toFixed(1) : miles(v));

/** Interpreta lo escrito en la casilla. Devuelve null si no hay un número. */
export function interpretar(p: Pregunta, texto: string): number | null {
  const limpio = texto.trim().replace(/^S\/\s*/i, "").replace(/\s*[x%]$/i, "");
  // «-5», «12abc» o «1,000,000» de ROAS no se adivinan: se conserva el valor anterior.
  if (!(p.decimales ? /^\d*[.,]?\d*$/ : /^[\d.,\s]*$/).test(limpio)) return null;
  const normal = p.decimales
    ? limpio.replace(",", ".") // 2,5 es 2.5
    : limpio.replace(/\s/g, "").replace(/[.,](?=\d{3}(?!\d))/g, "").replace(",", "."); // 3,500 y 3.500 son 3500
  const v = normal ? Number.parseFloat(normal) : Number.NaN;
  if (!Number.isFinite(v)) return null;
  const [min, max] = LIMITES[p.campo];
  // Se redondea a lo que se muestra, para calcular con el mismo número que ve la persona.
  return Math.min(max, Math.max(min, Number(v.toFixed(p.decimales))));
}
