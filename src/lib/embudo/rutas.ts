export const RUTAS_EMBUDO = ["/calculadora", "/resultados", "/gracias"];

export const esRutaEmbudo = (ruta: string | null) =>
  ruta !== null && RUTAS_EMBUDO.includes(ruta.replace(/\/$/, ""));
