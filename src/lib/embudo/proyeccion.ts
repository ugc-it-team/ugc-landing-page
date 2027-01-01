import { simulate, type Supuestos } from "./simulate.ts";

export type Numeros = {
  inversion: number;
  roas: number;
  ticket: number;
  /** Porcentaje, de 5 a 95. */
  margen: number;
  videos: number;
};

/** Supuestos de la landing de la entrega. No cambiar sin acordarlo con UGConnect. */
const FIJOS = {
  currentVideoCost: 150, purchases: 3, fee: 0.015, months: 12, testCostPerVideo: 25, winRate: 0.15,
  winnerCapacity: 4500, life: 3, topShare: 0.3, maxFatigue: 0.5, roasDecay: 0.1, qualityMax: 0.25,
  qualityN: 30, decayFrom: 8000, maxBudget: 100000, testRoasRatio: 0.57, safety: 1.15, threshold: 5000,
  commission: 0.15, cap: 3000, growthPlan: 349.99, feeFrom: 25000, smartRate: 0.1, rCreators: 3,
  rVideos: 10, payPerVideo: 25, rMaxTest: 0.3, keepOrganic: true, oCreators: 3, cStart: 10, cVideos: 1,
  cGrowth: 0.3, cRepeat: 0.15, cRenew: 5, maxTest: 0.25, maxCreators: 100, growth: 0.3,
};

/** El motor no proyecta con menos de esta inversión mensual. */
export const INVERSION_MINIMA = 500;

const STRESS = { conservador: 0.9, optimista: 1 } as const;

export function supuestos(n: Numeros, stress: number): Supuestos {
  return {
    ...FIJOS,
    budget: Math.max(INVERSION_MINIMA, n.inversion),
    currentRoas: Math.max(0.3, n.roas),
    ticket: Math.max(1, n.ticket),
    margin: Math.min(0.95, Math.max(0.05, n.margen / 100)),
    currentVideos: Math.max(0, Math.round(n.videos)),
    stress,
  };
}

/** Redondeo a la centena. El margen evita que 3749.9999… (un 3750 con error de coma flotante) baje. */
const centena = (v: number) => Math.round(v / 100 + 1e-9) * 100;

export type Escenario = {
  hoy: number;
  con: number;
  ganancia: number;
  inversion: number;
  videos12: number;
  videosMes: number;
  creadores: number;
};

function escenario(n: Numeros, stress: number): Escenario {
  const { os, today } = simulate(supuestos(n, stress));
  const ultimo = os.rows[11];
  return {
    hoy: centena(today.rows[11].sales),
    con: centena(ultimo.sales),
    ganancia: centena(os.tot.op - today.tot.op),
    inversion: centena(ultimo.budget),
    videos12: Math.round(os.tot.tested),
    videosMes: Math.round(ultimo.tested),
    creadores: ultimo.creators,
  };
}

export type Proyeccion =
  | { rentable: true; conservador: Escenario; optimista: Escenario }
  | { rentable: false; roas: number; equilibrio: number; objetivo: number };

export function proyectar(n: Numeros): Proyeccion {
  const conservador = escenario(n, STRESS.conservador);
  const optimista = escenario(n, STRESS.optimista);
  if (optimista.con - optimista.hoy > 0 && optimista.ganancia > 0) {
    return { rentable: true, conservador, optimista };
  }
  const p = supuestos(n, 1);
  const motor = simulate(p);
  const programa = p.budget >= p.threshold ? "C" : "R";
  return {
    rentable: false,
    roas: p.currentRoas,
    equilibrio: motor.breakevenFor(programa),
    objetivo: motor.targetFor(programa),
  };
}

/** Mismo formato que la calculadora web: UGC-inversión-ROAS-ticket-margen-videos-ritmo. */
export function codigoCalculo(n: Numeros): string {
  const p = supuestos(n, 1);
  return [
    "UGC", Math.round(p.budget), p.currentRoas.toFixed(1), Math.round(p.ticket),
    Math.round(n.margen), p.currentVideos, "F",
  ].join("-");
}
