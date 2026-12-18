export const CURRENCIES = {
  USD: { code: "USD", symbol: "$", label: "USD ($)" },
  AUD: { code: "AUD", symbol: "A$", label: "AUD (A$)" }, // INTERNAL multi-currency option
  GBP: { code: "GBP", symbol: "£", label: "GBP (£)" },
  EUR: { code: "EUR", symbol: "€", label: "EUR (€)" },
  CAD: { code: "CAD", symbol: "C$", label: "CAD (C$)" },
  NZD: { code: "NZD", symbol: "NZ$", label: "NZD (NZ$)" },
  INR: { code: "INR", symbol: "₹", label: "INR (₹)" },
  SGD: { code: "SGD", symbol: "S$", label: "SGD (S$)" },
  JPY: { code: "JPY", symbol: "¥", label: "JPY (¥)" },
};

export const REGION_PRESETS = {
  GLOBAL: {
    region: "GLOBAL",
    label: "Global Baseline (USD)",
    currencyCode: "USD",
    desiredTakeHome: 80000,
    monthlyOverhead: 400,
    hoursPerWeek: 40,
    leaveWeeks: 4,
    nonBillablePct: 35,
    taxPct: 25,
    taxLabelNote: "Editable starting estimate for income + self-employment tax",
    retirementPct: 10,
    retirementNote: "Self-funded retirement, pension, or safety reserve set-aside",
    projectHours: 20,
  },
  US: {
    region: "US",
    label: "United States (USD)",
    currencyCode: "USD",
    desiredTakeHome: 100000,
    monthlyOverhead: 500,
    hoursPerWeek: 40,
    leaveWeeks: 3,
    nonBillablePct: 35,
    taxPct: 30,
    taxLabelNote: "Starting planning estimate (Federal + state + 15.3% SE tax baseline)",
    retirementPct: 6,
    retirementNote: "Self-funded retirement set-aside (Solo 401k / IRA)",
    projectHours: 20,
  },
  UK: {
    region: "UK",
    label: "United Kingdom (GBP)",
    currencyCode: "GBP",
    desiredTakeHome: 75000,
    monthlyOverhead: 400,
    hoursPerWeek: 40,
    leaveWeeks: 5,
    nonBillablePct: 35,
    taxPct: 26,
    taxLabelNote: "Starting planning estimate (Income tax + Class 4 NI baseline)",
    retirementPct: 8,
    retirementNote: "Self-funded pension / SIPP set-aside",
    projectHours: 20,
  },
  EU: {
    region: "EU",
    label: "Europe (EUR)",
    currencyCode: "EUR",
    desiredTakeHome: 70000,
    monthlyOverhead: 350,
    hoursPerWeek: 40,
    leaveWeeks: 5,
    nonBillablePct: 35,
    taxPct: 30,
    taxLabelNote: "Starting planning estimate (Income tax + social contributions baseline)",
    retirementPct: 8,
    retirementNote: "Self-funded pension / safety reserve",
    projectHours: 20,
  },
  AU: {
    region: "AU",
    label: "AU (AUD)", // INTERNAL multi-currency option
    currencyCode: "AUD", // INTERNAL multi-currency option
    desiredTakeHome: 100000,
    monthlyOverhead: 500,
    hoursPerWeek: 40,
    leaveWeeks: 6,
    nonBillablePct: 35,
    taxPct: 25,
    taxLabelNote: "Starting planning estimate (FY2026-27 resident brackets + 2% Medicare levy)",
    retirementPct: 12,
    retirementNote: "Voluntary for sole traders (benchmarked to 12% SG super rate)",
    projectHours: 20,
  },
  CA: {
    region: "CA",
    label: "Canada (CAD)",
    currencyCode: "CAD",
    desiredTakeHome: 95000,
    monthlyOverhead: 450,
    hoursPerWeek: 40,
    leaveWeeks: 4,
    nonBillablePct: 35,
    taxPct: 28,
    taxLabelNote: "Starting planning estimate (Federal + provincial + CPP baseline)",
    retirementPct: 8,
    retirementNote: "Self-funded RRSP / retirement set-aside",
    projectHours: 20,
  },
  IN: {
    region: "IN",
    label: "India (INR)",
    currencyCode: "INR",
    desiredTakeHome: 2400000,
    monthlyOverhead: 15000,
    hoursPerWeek: 40,
    leaveWeeks: 4,
    nonBillablePct: 30,
    taxPct: 20,
    taxLabelNote: "Starting planning estimate (adjust for Section 44ADA / slab regime)",
    retirementPct: 10,
    retirementNote: "Self-funded PPF / NPS / investment set-aside",
    projectHours: 20,
  },
};

export function calculateFreelancerRates(inputs) {
  const Inet = Math.max(0, Number(inputs.desiredTakeHome) || 0);
  const Omo = Math.max(0, Number(inputs.monthlyOverhead) || 0);
  const Hweek = Math.max(0, Number(inputs.hoursPerWeek) || 0);
  const Wleave = Math.max(0, Math.min(52, Number(inputs.leaveWeeks) || 0));
  const uNonbill = Math.max(0, Math.min(0.99, (Number(inputs.nonBillablePct) || 0) / 100));
  const t = Math.max(0, (Number(inputs.taxPct) || 0) / 100);
  const s = Math.max(0, (Number(inputs.retirementPct) || 0) / 100);
  const Hproj = Math.max(1, Number(inputs.projectHours) || 1);

  if (1 - t - s <= 0) {
    return {
      status: "impossible",
      error: "Impossible: Effective Tax % + Self-funded retirement set-aside % must be under 100%.",
    };
  }

  const Wwork = 52 - Wleave;
  const Hwork = Wwork * Hweek;
  const Hbill = Hwork * (1 - uNonbill);

  if (Hbill <= 0) {
    return {
      status: "impossible",
      error: "Impossible: Billable hours must be greater than 0 (increase Work Hours/Week or reduce Leave/Non-Billable %).",
    };
  }

  const Oannual = Omo * 12;
  const Pgross = Inet / (1 - t - s);
  const taxSetAside = Pgross * t;
  const retirementSetAside = Pgross * s;
  const Rannual = Pgross + Oannual;

  const Rhr = Rannual / Hbill;
  const Rday = Rhr * 8;
  const Rproj = Rhr * Hproj;

  const Rnaive = Inet / 2080;
  const deltaR = Rhr - Rnaive;
  const upliftPct = Rnaive > 0 ? ((Rhr - Rnaive) / Rnaive) * 100 : 0;
  const IactualNaive = ((Rnaive * Hbill) - Oannual) * (1 - t - s);
  const shortfall = Inet - IactualNaive;

  const showAuGstFlag = inputs.region === "AU" && inputs.currencyCode === "AUD" && Rannual > 75000; // INTERNAL multi-currency option

  return {
    status: "ok",
    region: inputs.region,
    currencyCode: inputs.currencyCode || "USD",
    annualOverhead: Oannual,
    preTaxProfit: Pgross,
    taxSetAside,
    retirementSetAside,
    requiredAnnualGross: Rannual,
    workingWeeks: Wwork,
    totalWorkedHours: Hwork,
    billableHours: Hbill,
    trueHourlyRate: Rhr,
    trueHourlyRateIncGst: Rhr * 1.1,
    dayRate: Rday,
    projectRate: Rproj,
    naiveHourlyRate: Rnaive,
    underchargeGapHr: deltaR,
    upliftPct,
    actualTakeHomeAtNaive: IactualNaive,
    shortfallAtNaive: shortfall,
    showAuGstFlag,
  };
}
