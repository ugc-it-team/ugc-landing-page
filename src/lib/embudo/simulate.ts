/**
 * Motor de proyección de UGConnect, portado de `landing-agenda/index.html` de la entrega.
 * Solo se añadieron tipos: NO cambiar fórmulas ni supuestos sin acordarlo con UGConnect.
 * `simulate.test.ts` lo compara con resultados del original.
 */
export type Programa = "R" | "C";

export type Supuestos = {
  months: number;
  margin: number;
  testCostPerVideo: number;
  fee: number;
  ticket: number;
  testRoasRatio: number;
  commission: number;
  winnerCapacity: number;
  maxFatigue: number;
  budget: number;
  decayFrom: number;
  roasDecay: number;
  qualityMax: number;
  qualityN: number;
  currentVideos: number;
  winRate: number;
  life: number;
  currentRoas: number;
  feeFrom: number;
  growthPlan: number;
  smartRate: number;
  safety: number;
  maxBudget: number;
  threshold: number;
  stress: number;
  growth: number;
  rCreators: number;
  keepOrganic: boolean;
  oCreators: number;
  rVideos: number;
  payPerVideo: number;
  cStart: number;
  maxTest: number;
  maxCreators: number;
  cGrowth: number;
  cRenew: number;
  cVideos: number;
  cRepeat: number;
  rMaxTest: number;
  topShare: number;
  cap: number;
  currentVideoCost: number;
  purchases: number;
};

export type Fila = {
  m: number;
  stage: Programa | null;
  budget: number;
  rCreators: number;
  cNew: number;
  cCreators: number;
  creators: number;
  videos: number;
  rVideos: number;
  cVideos: number;
  tested: number;
  winners: number;
  test: number;
  scale: number;
  sales: number;
  roas: number;
  orders: number;
  gross: number;
  commissions: number;
  retainer: number;
  canje: number;
  ugc: number;
  content: number;
  marketing: number;
  op: number;
  cumOp: number;
  target: number;
  creatorPay: number;
  perWinPay: number;
  topPay: number;
  topPaid: number;
  smartOn: boolean;
  smartExtra: number;
  smartTop: number;
};

type CampoNumerico = {
  [K in keyof Fila]: Fila[K] extends number ? K : never;
}[keyof Fila];

export function simulate(p: Supuestos) {
  const M = p.months, margin = p.margin, cvid = p.testCostPerVideo, fee = p.fee;
  const canjeCost = p.ticket * (1 - margin);
  const testRatio = p.testRoasRatio;
  const psp = p.commission;

  const fatigue = (scale: number, active: number) => {
    const needed = scale / p.winnerCapacity;
    if (needed <= 0) return 1;
    return 1 - p.maxFatigue * (1 - Math.min(1, active / needed));
  };
  const decayRef = Math.max(p.budget, p.decayFrom || 0);
  const decay = (b: number) => Math.pow(1 - p.roasDecay, Math.log2(Math.max(1, b / decayRef)));
  const quality = (tw: number) => 1 + p.qualityMax * (1 - Math.exp(-tw / p.qualityN));

  // Calibración: "Seguir igual" reproduce el ROAS actual
  const sqVideos = p.currentVideos;
  const sqTest = Math.min(p.budget * 0.5, sqVideos * cvid);
  const sqScale = p.budget - sqTest;
  const sqFat = fatigue(sqScale, sqVideos * p.winRate * p.life);
  const sqQ = quality(Math.min(p.budget * 0.5 / cvid, sqVideos) * p.life);
  const roasWin = p.currentRoas * p.budget / (sqTest * testRatio + sqScale * sqFat * sqQ);
  const roasTest = roasWin * testRatio;
  // Tarifa UGConnect: fija (Plan Growth) hasta que la venta mensual en Meta llega al piso; desde ahí, % de la venta.
  const feeFrom = p.feeFrom || 0;
  const ugcFee = (sales: number) => sales >= feeFrom ? sales * fee : p.growthPlan;
  // el objetivo de ROAS descuenta el % de UGConnect solo cuando ya se cobra (por defecto: en Comisión, prudente)
  const feeOf = (on: boolean) => on ? fee : 0;
  // Smart Retainer: el creador en retainer cobra el mayor entre su piso (S/ por video × videos) y un % de la inversión
  // que reciben sus videos. En el Programa Retainer, ese % entra al ROAS objetivo solo cuando la comisión ya supera el piso.
  const smartRate = p.smartRate || 0;
  const rateOf = (s: Programa, son: boolean) => s === 'C' ? Math.max(psp, smartRate) : (son ? smartRate : 0);
  const targetFor = (s: Programa, on = s === 'C', son = false) => (1 + rateOf(s, son)) / (margin - feeOf(on)) * p.safety;
  const breakevenFor = (s: Programa, on = s === 'C', son = false) => (1 + rateOf(s, son)) / (margin - feeOf(on));
  const cap = (v: number, b: number) => Math.min(v, Math.max(b, p.maxBudget || Infinity));

  function run(kind: 'today' | 'blind' | 'os') {
    const rows: Fila[] = [];
    let budget = p.budget, cumOp = 0, cCreators = 0, topPaid = 0, topBest = 0, topStart = -99;
    let program: Programa = p.budget >= p.threshold ? 'C' : 'R';
    const cohorts: { n: number; paid: number; age: number }[] = [];
    const cHist: number[] = [], vHist: number[] = [], rHist: number[] = [], aHist: number[] = [];
    const winHist: number[] = kind === 'os' ? [] : Array(Math.max(0, p.life - 1)).fill(sqVideos * p.winRate);
    const testHist: number[] = kind === 'os' ? [] : Array(Math.max(0, p.life - 1)).fill(Math.min(p.budget * 0.5 / cvid, sqVideos));
    const k = kind === 'today' ? 1 : p.stress;
    for (let m = 0; m < M; m++) {
      if (m > 0) {
        const prev = rows[m - 1];
        if (kind === 'blind') budget = cap(prev.budget * (1 + p.growth), prev.budget);
        if (kind === 'os') budget = prev.roas >= prev.target ? cap(prev.budget * (1 + p.growth), prev.budget) : prev.budget;
      }
      let videos = 0, rVideos = 0, cVideos = 0, cNew = 0, rCreators = 0, retainer = 0, moved = false, tested: number, test: number;
      if (kind === 'os') {
        if (program === 'R' && budget >= p.threshold) { program = 'C'; moved = true; }
        const budgetUp = m > 0 && budget > rows[m - 1].budget + 0.5;
        // Retainer: en arranque siempre; al escalar, solo si la marca lo mantiene como programa orgánico
        rCreators = program === 'R' ? p.rCreators : (p.keepOrganic ? p.oCreators : 0);
        rVideos = rCreators * p.rVideos;
        retainer = rVideos * p.payPerVideo;
        // Comisión: cada creador entrega 1 video al unirse (sin pago asegurado, no se le puede exigir más).
        // Arranca con 10 creadores y se suman nuevos en los meses en que la marca sube la inversión.
        // Una parte de los creadores puede entregar otro video al mes (por defecto 0%).
        if (program === 'C') {
          if (cCreators === 0) { cCreators = p.cStart; cNew = p.cStart; }
          else if (!moved) {
            const room = Math.max(0, Math.floor(budget * p.maxTest / cvid) - rVideos);
            // si la inversión sube: se suma un % más de creadores (hasta el máximo);
            // si se mantiene: igual entra una renovación mínima de creadores nuevos para que no falten videos frescos
            const grow = budgetUp ? Math.min(p.maxCreators, Math.max(cCreators + 1, Math.round(cCreators * (1 + p.cGrowth)))) - cCreators : 0;
            cNew = Math.max(0, Math.min(Math.max(grow, p.cRenew || 0), Math.floor(room / p.cVideos)));
            cCreators += cNew;
          }
          cVideos = cNew * p.cVideos + Math.round((cCreators - cNew) * p.cRepeat);
        }
        videos = rVideos + cVideos;
        test = Math.min(videos * cvid, budget * (program === 'R' ? p.rMaxTest : p.maxTest));
        tested = test / cvid;
      } else {
        videos = sqVideos; test = Math.min(budget * 0.5, videos * cvid); tested = test / cvid;
      }
      const scale = budget - test;
      const winners = tested * p.winRate;
      winHist.unshift(winners);
      const active = winHist.slice(0, p.life).reduce((a, b) => a + b, 0);
      const fat = fatigue(scale, active);
      testHist.unshift(tested);
      const q = quality(testHist.slice(0, p.life).reduce((a, b) => a + b, 0));
      const rS = roasWin * k * decay(budget) * fat * q;
      const sales = test * roasTest * k + scale * rS;
      const roas = budget > 0 ? sales / budget : 0;
      const orders = sales / p.ticket;
      const gross = sales * margin;
      let commissions = 0, canje = 0, ugc = 0, content = 0, perWinPay = 0, topPay = 0, smartOn = false, smartExtra = 0, smartTop = 0;
      if (kind === 'os') {
        // Smart Retainer: parte de la inversión que reciben los videos del retainer (según los videos activos)
        rHist.unshift(rVideos); aHist.unshift(videos);
        const sa = aHist.slice(0, p.life).reduce((a, b) => a + b, 0);
        const rShare = sa > 0 ? rHist.slice(0, p.life).reduce((a, b) => a + b, 0) / sa : 0;
        if (rCreators > 0 && smartRate > 0) {
          const floor = p.rVideos * p.payPerVideo;
          const spendR = (test + scale) * rShare;
          const topR = Math.min(scale * p.topShare * rShare, spendR); // el mejor video del retainer, en proporción
          const rest = (spendR - topR) / rCreators;
          let pay = 0;
          for (let i = 0; i < rCreators; i++) {
            const comm = smartRate * (i === 0 ? topR + rest : rest);
            if (comm > floor) smartOn = true;
            if (i === 0) smartTop = Math.max(floor, comm);
            pay += Math.max(floor, comm);
          }
          smartExtra = pay - retainer;
          retainer = pay;
        }
        if (program === 'C') {
          // la comisión se paga sobre la inversión que reciben los videos de los creadores del programa de comisión
          // parte de la inversión que va a videos de creadores de comisión (según los videos de los últimos meses activos)
          cHist.unshift(cVideos); vHist.unshift(videos);
          const sv = vHist.slice(0, p.life).reduce((a, b) => a + b, 0);
          const share = sv > 0 ? cHist.slice(0, p.life).reduce((a, b) => a + b, 0) / sv : 0;
          const cTest = test * share, cScale = scale * share;
          if (m - topStart >= p.life) { topStart = m; topPaid = Math.min(p.cap, cvid * psp); }
          const topSpend = Math.min(cScale, budget * p.topShare);
          topPay = Math.max(0, Math.min(topSpend * psp, p.cap - topPaid));
          topPaid += topPay; topBest = Math.max(topBest, topPaid);
          const cActive = active * share, others = Math.max(0, cActive - 1);
          const perWin = others > 0 ? ((cScale - topSpend) / others) * psp : 0;
          perWinPay = Math.min(p.cap, perWin);
          cohorts.push({ n: winners * share, paid: Math.min(p.cap, cvid * psp), age: 0 });
          let scalePaid = 0;
          cohorts.forEach(c => { if (c.age < p.life) { const pay = Math.max(0, Math.min(perWin, p.cap - c.paid)); c.paid += pay; scalePaid += c.n * pay; } c.age++; });
          scalePaid = Math.max(0, scalePaid - perWin);
          commissions = cTest * psp + topPay + scalePaid;
        }
        canje = (rCreators + cNew) * canjeCost; // el producto a creadores de comisión se envía una vez, al unirse
        // UGConnect: Plan Growth fijo hasta que la venta mensual en Meta llega al piso; desde ahí, % de la venta
        ugc = ugcFee(sales);
      } else {
        content = videos * p.currentVideoCost;
      }
      const marketing = budget + commissions + retainer + canje + ugc + content;
      const op = gross - marketing;
      cumOp += op;
      const target = kind === 'os' ? targetFor(program, sales >= feeFrom, smartOn) : 0;
      rows.push({ m: m + 1, stage: kind === 'os' ? program : null, budget, rCreators, cNew, cCreators: program === 'C' ? cCreators : 0,
        creators: rCreators + (program === 'C' ? cCreators : 0), videos, rVideos, cVideos, tested, winners, test, scale, sales, roas, orders,
        gross, commissions, retainer, canje, ugc, content, marketing, op, cumOp, target, creatorPay: commissions + retainer, perWinPay, topPay, topPaid, smartOn, smartExtra, smartTop });
    }
    const sum = (f: CampoNumerico) => rows.reduce((a, r) => a + r[f], 0);
    const base = { sales: sum('sales'), budget: sum('budget'), op: sum('op'), orders: sum('orders'), videos: sum('videos'), tested: sum('tested'),
      winners: sum('winners'), marketing: sum('marketing'), ugcR: rows.filter(r => r.stage === 'R').reduce((a, r) => a + r.ugc, 0), commissions: sum('commissions'), retainer: sum('retainer'), ugc: sum('ugc'), creatorPay: sum('creatorPay') };
    const cac = base.orders ? base.marketing / base.orders : 0;
    const ltv = p.ticket * p.purchases * margin;
    const tot = { ...base, roas: base.budget ? base.sales / base.budget : 0, cac, ltv, ltvcac: cac ? ltv / cac : 0 };
    return { rows, tot, topBest };
  }
  const os = run('os');
  const budgetFor = (earn: number) => earn / (psp * p.topShare * p.life);
  return { today: run('today'), blind: run('blind'), os, roasWin, roasTest, targetFor, breakevenFor, budgetFor };
}
