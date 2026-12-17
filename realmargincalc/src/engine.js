export const CURRENCIES = {
  USD: { symbol: "$", code: "USD", label: "USD ($)" },
  AUD: { symbol: "A$", code: "AUD", label: "AUD (A$)" }, // INTERNAL multi-currency calculator option
  GBP: { symbol: "£", code: "GBP", label: "GBP (£)" },
  EUR: { symbol: "€", code: "EUR", label: "EUR (€)" },
  CAD: { symbol: "C$", code: "CAD", label: "CAD (C$)" },
  NZD: { symbol: "NZ$", code: "NZD", label: "NZD (NZ$)" },
  INR: { symbol: "₹", code: "INR", label: "INR (₹)" },
  SGD: { symbol: "S$", code: "SGD", label: "SGD (S$)" },
  JPY: { symbol: "¥", code: "JPY", label: "JPY (¥)" },
};

// Static v1 reference FX rates (1 USD = X currency). Editable by user in UI.
export const DEFAULT_FX_RATES = {
  USD: 1.0,
  AUD: 1.54, // INTERNAL multi-currency calculator option
  GBP: 0.79,
  EUR: 0.92,
  CAD: 1.39,
  NZD: 1.68,
  INR: 84.5,
  SGD: 1.34,
  JPY: 152.0,
};

// Baseline USD-denominated platform fee schedules (verified Nov 2026)
export const PLATFORM_PRESETS = {
  etsy: {
    id: "etsy",
    name: "Etsy",
    subtitle: "6.5% tx + 3.0% proc + $0.20 list + $0.25 proc",
    feePct: 9.5,
    fixedFeeUsd: 0.45,
    minFeeUsd: 0,
    fbaFeeUsd: 0,
    extraToggleLabel: "Offsite Ads (+15.0%)",
    extraPct: 15.0,
    extraEnabled: false,
    extraNumberLabel: null,
    extraNumberPct: 0,
  },
  amazon: {
    id: "amazon",
    name: "Amazon FBA",
    subtitle: "15.0% referral (min $0.30) + FBA fee",
    feePct: 15.0,
    fixedFeeUsd: 0.0,
    minFeeUsd: 0.30,
    fbaFeeUsd: 3.50,
    fbaPresetsUsd: [
      { label: "Small ($3.22)", value: 3.22 },
      { label: "Default ($3.50)", value: 3.50 },
      { label: "Large ($4.75)", value: 4.75 },
    ],
    extraToggleLabel: null,
    extraPct: 0,
    extraEnabled: false,
    extraNumberLabel: null,
    extraNumberPct: 0,
  },
  shopify: {
    id: "shopify",
    name: "Shopify",
    subtitle: "2.9% + $0.30 Shopify Payments Basic",
    feePct: 2.9,
    fixedFeeUsd: 0.30,
    minFeeUsd: 0,
    fbaFeeUsd: 0,
    extraToggleLabel: "3rd-Party Gateway (+2.0%)",
    extraPct: 2.0,
    extraEnabled: false,
    extraNumberLabel: null,
    extraNumberPct: 0,
  },
  tiktok: {
    id: "tiktok",
    name: "TikTok Shop",
    subtitle: "6.0% referral + optional creator affiliate %",
    feePct: 6.0,
    fixedFeeUsd: 0.0,
    minFeeUsd: 0,
    fbaFeeUsd: 0,
    extraToggleLabel: null,
    extraPct: 0,
    extraEnabled: false,
    extraNumberLabel: "Creator Affiliate %",
    extraNumberPct: 0.0,
  },
  ebay: {
    id: "ebay",
    name: "eBay",
    subtitle: "13.25% final value fee + $0.30 order fee",
    feePct: 13.25,
    fixedFeeUsd: 0.30,
    minFeeUsd: 0,
    fbaFeeUsd: 0,
    extraToggleLabel: null,
    extraPct: 0,
    extraEnabled: false,
    extraNumberLabel: null,
    extraNumberPct: 0,
  },
};

export const DEFAULT_SAMPLE_INPUTS = {
  skuName: "Handmade Ceramic Mug",
  mode: "forward",
  currency: "USD",
  sellingPrice: 39.99,
  targetMarginPct: 30,
  buyerShipping: 0.0,
  cogs: 9.50,
  sellerShipping: 4.50,
  adSpend: 5.00,
  returnReservePct: 4.0,
  oaFlip: false,
  prepInboundFee: 2.0, // per unit, in selected currency; only applied to Amazon when oaFlip is on
};

// Amazon OA (online arbitrage) flip example: $15 buy cost -> $39 sale.
export const OA_FLIP_EXAMPLE = {
  skuName: "OA Flip Example (sample)",
  mode: "forward",
  oaFlip: true,
  sellingPrice: 39,
  cogs: 15,
  prepInboundFee: 2.0,
  buyerShipping: 0,
  sellerShipping: 0,
  adSpend: 0,
  returnReservePct: 4,
};

export const OA_PREP_PRESETS_USD = [1.5, 2.0, 2.5, 3.0];

// Per-unit prep/inbound cost: only for the Amazon column while OA Flip mode is on.
export function getPrepInbound(inputs, platform) {
  if (!inputs.oaFlip || !platform || platform.id !== "amazon") return 0;
  return Math.max(0, Number(inputs.prepInboundFee) || 0);
}

export function clonePresets() {
  return JSON.parse(JSON.stringify(PLATFORM_PRESETS));
}

export function round2(val) {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function getEffectivePct(platform) {
  let pct = Number(platform.feePct) || 0;
  if (platform.extraEnabled && platform.extraPct) {
    pct += Number(platform.extraPct) || 0;
  }
  if (platform.extraNumberLabel && platform.extraNumberPct) {
    pct += Number(platform.extraNumberPct) || 0;
  }
  return pct / 100;
}

export function getScaledFees(platform, fxRate) {
  const rate = Math.max(0.0001, Number(fxRate) || 1);
  return {
    fTotalPct: getEffectivePct(platform),
    fFixed: (Number(platform.fixedFeeUsd) || 0) * rate,
    fMin: (Number(platform.minFeeUsd) || 0) * rate,
    fFba: (Number(platform.fbaFeeUsd) || 0) * rate,
  };
}

export function calculateForwardForPlatform(inputs, platform, fxRate) {
  const P = Math.max(0, Number(inputs.sellingPrice) || 0);
  const Sbuyer = Math.max(0, Number(inputs.buyerShipping) || 0);
  const Ccogs = Math.max(0, Number(inputs.cogs) || 0);
  const Cship = Math.max(0, Number(inputs.sellerShipping) || 0);
  const Cad = Math.max(0, Number(inputs.adSpend) || 0);
  const rRet = Math.max(0, Math.min(0.99, (Number(inputs.returnReservePct) || 0) / 100));

  const R = P + Sbuyer;
  const { fTotalPct, fFixed, fMin, fFba } = getScaledFees(platform, fxRate);
  const Cprep = getPrepInbound(inputs, platform);

  const percentageFee = R > 0 && fMin > 0 ? Math.max(R * fTotalPct, fMin) : R * fTotalPct;
  const Fplatform = percentageFee + fFixed + fFba;
  const Lreturn = R * rRet;
  const PbeforeAds = R - (Ccogs + Cship + Cprep + Fplatform + Lreturn);
  const netProfit = PbeforeAds - Cad;
  const netMarginPct = R > 0 ? (netProfit / R) * 100 : 0;
  const breakEvenRoas = PbeforeAds > 0 ? R / PbeforeAds : null;
  const breakEvenCpa = PbeforeAds > 0 ? PbeforeAds : null;
  // Cash ROI% = profit / cash you put in up front (buy cost + prep/inbound). Only meaningful in OA mode.
  const cashOutlay = Ccogs + Cprep;
  const cashRoiPct = platform.id === "amazon" && inputs.oaFlip && cashOutlay > 0 ? (netProfit / cashOutlay) * 100 : null;

  return {
    platformId: platform.id,
    platformName: platform.name,
    totalRevenue: R,
    sellingPrice: P,
    platformFees: Fplatform,
    prepInbound: Cprep,
    cashOutlay,
    cashRoiPct,
    returnReserve: Lreturn,
    profitBeforeAds: PbeforeAds,
    netProfit,
    netMarginPct,
    breakEvenRoas,
    breakEvenCpa,
    status: "ok",
  };
}

export function calculateReverseForPlatform(inputs, platform, fxRate) {
  const Sbuyer = Math.max(0, Number(inputs.buyerShipping) || 0);
  const Ccogs = Math.max(0, Number(inputs.cogs) || 0);
  const Cship = Math.max(0, Number(inputs.sellerShipping) || 0);
  const Cad = Math.max(0, Number(inputs.adSpend) || 0);
  const rRet = Math.max(0, Math.min(0.99, (Number(inputs.returnReservePct) || 0) / 100));
  const mTarget = Math.max(0, (Number(inputs.targetMarginPct) || 0) / 100);

  const { fTotalPct, fFixed, fMin, fFba } = getScaledFees(platform, fxRate);
  const fixedCostSum = Ccogs + Cship + Cad + fFixed + fFba + getPrepInbound(inputs, platform);
  const D = 1 - fTotalPct - rRet - mTarget;

  if (D <= 0) {
    return {
      platformId: platform.id,
      platformName: platform.name,
      status: "impossible",
      reason: "Fees % + Return Reserve % + Target Margin % >= 100%",
      requiredPrice: null,
      totalRevenue: null,
      platformFees: null,
      returnReserve: null,
      profitBeforeAds: null,
      netProfit: null,
      netMarginPct: null,
      breakEvenRoas: null,
      breakEvenCpa: null,
    };
  }

  let Rstar = fixedCostSum / D;

  // Amazon minimum referral fee branch check
  if (fMin > 0 && Rstar * fTotalPct < fMin) {
    const Dmin = 1 - rRet - mTarget;
    if (Dmin <= 0) {
      return {
        platformId: platform.id,
        platformName: platform.name,
        status: "impossible",
        reason: "Return Reserve % + Target Margin % >= 100%",
        requiredPrice: null,
        totalRevenue: null,
        platformFees: null,
        returnReserve: null,
        profitBeforeAds: null,
        netProfit: null,
        netMarginPct: null,
        breakEvenRoas: null,
        breakEvenCpa: null,
      };
    }
    const RminBranch = (fixedCostSum + fMin) / Dmin;
    if (RminBranch * fTotalPct <= fMin) {
      Rstar = RminBranch;
    }
  }

  const Pstar = Math.max(0, Rstar - Sbuyer);
  const forwardCheck = calculateForwardForPlatform(
    { ...inputs, sellingPrice: Pstar },
    platform,
    fxRate
  );

  return {
    ...forwardCheck,
    requiredPrice: Pstar,
    status: "ok",
  };
}

export function calculateAllPlatforms(inputs, presets, fxRates) {
  const fxRate = Number(fxRates[inputs.currency]) || 1;
  const ids = ["etsy", "amazon", "shopify", "tiktok", "ebay"];
  const results = ids.map((id) => {
    const platform = presets[id];
    return inputs.mode === "reverse"
      ? calculateReverseForPlatform(inputs, platform, fxRate)
      : calculateForwardForPlatform(inputs, platform, fxRate);
  });

  // Identify highest-margin (or lowest required price in reverse mode) profitable platform
  let bestId = null;
  if (inputs.mode === "forward") {
    let maxMargin = -Infinity;
    for (const r of results) {
      if (r.status === "ok" && r.netProfit > 0 && r.netMarginPct > maxMargin) {
        maxMargin = r.netMarginPct;
        bestId = r.platformId;
      }
    }
  } else {
    let minPrice = Infinity;
    for (const r of results) {
      if (r.status === "ok" && r.requiredPrice !== null && r.requiredPrice < minPrice) {
        minPrice = r.requiredPrice;
        bestId = r.platformId;
      }
    }
  }

  return { results, bestId, fxRate };
}
