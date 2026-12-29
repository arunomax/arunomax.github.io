// Zero-server shareable scenario links for RealMarginCalc.
// Scenarios live ONLY in the URL fragment (#s=...). Browsers never send the fragment
// in HTTP requests, so shared inputs stay on the device. Pure module: no DOM access.

import { CURRENCIES, PLATFORM_PRESETS } from "./engine.js";

export const SHARE_VERSION = 1;
export const SHARE_HASH_PREFIX = "#s=";
export const MAX_HASH_LENGTH = 2048;
export const MAX_SKU_LENGTH = 80;

const MAX_MONEY = 10000000;
const MAX_FX = 1000000;
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const PLATFORM_IDS = ["etsy", "amazon", "shopify", "tiktok", "ebay"];

// Editable fee fields per platform with [min, max] bounds.
const FEE_FIELDS = {
  feePct: [0, 95],
  fixedFeeUsd: [0, 10000],
  fbaFeeUsd: [0, 10000],
  extraNumberPct: [0, 80],
};

const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function hasForbiddenKeys(value, depth = 0) {
  if (depth > 4) return true;
  if (!value || typeof value !== "object") return false;
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) return true;
    if (hasForbiddenKeys(value[key], depth + 1)) return true;
  }
  return false;
}

// Returns a finite non-negative number clamped to max, or null when invalid.
function readNumber(raw, max) {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return null;
  return Math.min(max, raw);
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(encoded) {
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function cleanSkuName(raw) {
  if (typeof raw !== "string") return "";
  // Strip control characters; the app renders this via .value / textContent only.
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, MAX_SKU_LENGTH);
}

// Collect only fee fields that differ from the shipped platform defaults.
function collectFeeOverrides(presets) {
  const fees = {};
  PLATFORM_IDS.forEach((id) => {
    const current = presets && presets[id];
    const base = PLATFORM_PRESETS[id];
    if (!current || !base) return;
    const diff = {};
    Object.keys(FEE_FIELDS).forEach((field) => {
      if (!own(base, field)) return;
      const val = Number(current[field]);
      if (Number.isFinite(val) && val >= 0 && round4(val) !== round4(Number(base[field]))) {
        diff[field] = round4(val);
      }
    });
    // Shopify 3rd-party gateway toggle (Etsy shock is carried separately as etsyShock).
    if (id === "shopify" && Boolean(current.extraEnabled) !== Boolean(base.extraEnabled)) {
      diff.extraEnabled = Boolean(current.extraEnabled);
    }
    if (Object.keys(diff).length) fees[id] = diff;
  });
  return fees;
}

/**
 * Build the versioned scenario object (v: 1) from calculator state.
 */
export function buildScenario(inputs, presets, fxRates) {
  const src = inputs || {};
  const currency = CURRENCIES[src.currency] ? src.currency : "USD";
  const fx = Number(fxRates && fxRates[currency]);
  const scenario = {
    v: SHARE_VERSION,
    mode: src.mode === "reverse" ? "reverse" : "forward",
    currency,
    fxRate: currency === "USD" ? 1 : Number.isFinite(fx) && fx > 0 ? round4(fx) : 1,
    skuName: cleanSkuName(src.skuName),
    sellingPrice: round4(Math.max(0, Number(src.sellingPrice) || 0)),
    targetMarginPct: round4(Math.min(95, Math.max(0, Number(src.targetMarginPct) || 0))),
    cogs: round4(Math.max(0, Number(src.cogs) || 0)),
    sellerShipping: round4(Math.max(0, Number(src.sellerShipping) || 0)),
    buyerShipping: round4(Math.max(0, Number(src.buyerShipping) || 0)),
    adSpend: round4(Math.max(0, Number(src.adSpend) || 0)),
    returnReservePct: round4(Math.min(50, Math.max(0, Number(src.returnReservePct) || 0))),
    etsyShock: Boolean(presets && presets.etsy && presets.etsy.extraEnabled),
    oaFlip: Boolean(src.oaFlip),
    prepInboundFee: round4(Math.max(0, Number(src.prepInboundFee) || 0)),
  };
  const fees = collectFeeOverrides(presets);
  if (Object.keys(fees).length) scenario.fees = fees;
  return scenario;
}

/**
 * Encode calculator state into a URL-safe base64 fragment payload (without the "#s=" prefix).
 */
export function encodeScenario(inputs, presets, fxRates) {
  return toBase64Url(JSON.stringify(buildScenario(inputs, presets, fxRates)));
}

/**
 * Validate a parsed object and return a clean, clamped scenario, or null when invalid.
 */
export function validateScenario(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (hasForbiddenKeys(raw)) return null;
  if (raw.v !== SHARE_VERSION) return null;
  if (raw.mode !== "forward" && raw.mode !== "reverse") return null;
  if (typeof raw.currency !== "string" || !own(CURRENCIES, raw.currency)) return null;

  const numericSpec = {
    sellingPrice: MAX_MONEY,
    targetMarginPct: 95,
    cogs: MAX_MONEY,
    sellerShipping: MAX_MONEY,
    buyerShipping: MAX_MONEY,
    adSpend: MAX_MONEY,
    returnReservePct: 50,
    prepInboundFee: MAX_MONEY,
  };
  const out = Object.create(null);
  out.v = SHARE_VERSION;
  out.mode = raw.mode;
  out.currency = raw.currency;

  for (const [key, max] of Object.entries(numericSpec)) {
    const val = readNumber(raw[key], max);
    if (val === null) return null;
    out[key] = val;
  }

  const fx = readNumber(raw.fxRate, MAX_FX);
  if (fx === null || fx <= 0) return null;
  out.fxRate = raw.currency === "USD" ? 1 : fx;

  if (typeof raw.skuName !== "string") return null;
  out.skuName = cleanSkuName(raw.skuName);
  if (typeof raw.etsyShock !== "boolean" || typeof raw.oaFlip !== "boolean") return null;
  out.etsyShock = raw.etsyShock;
  out.oaFlip = raw.oaFlip;

  const fees = Object.create(null);
  if (raw.fees !== undefined) {
    if (!raw.fees || typeof raw.fees !== "object" || Array.isArray(raw.fees)) return null;
    for (const id of Object.keys(raw.fees)) {
      if (!PLATFORM_IDS.includes(id)) return null;
      const entry = raw.fees[id];
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
      const clean = Object.create(null);
      for (const field of Object.keys(entry)) {
        if (field === "extraEnabled" && id === "shopify") {
          if (typeof entry.extraEnabled !== "boolean") return null;
          clean.extraEnabled = entry.extraEnabled;
          continue;
        }
        if (!own(FEE_FIELDS, field) || !own(PLATFORM_PRESETS[id], field)) return null;
        const val = readNumber(entry[field], FEE_FIELDS[field][1]);
        if (val === null) return null;
        clean[field] = val;
      }
      fees[id] = clean;
    }
  }
  out.fees = fees;
  return out;
}

/**
 * Decode a "#s=..." hash (or bare payload). Returns a validated scenario or null. Never throws.
 */
export function decodeScenario(hashOrPayload) {
  try {
    if (typeof hashOrPayload !== "string" || !hashOrPayload) return null;
    if (hashOrPayload.length > MAX_HASH_LENGTH) return null;
    const payload = hashOrPayload.startsWith(SHARE_HASH_PREFIX)
      ? hashOrPayload.slice(SHARE_HASH_PREFIX.length)
      : hashOrPayload.startsWith("s=")
        ? hashOrPayload.slice(2)
        : hashOrPayload;
    if (!payload) return null;
    const json = fromBase64Url(payload);
    if (json === null) return null;
    return validateScenario(JSON.parse(json));
  } catch {
    return null;
  }
}

/**
 * True when a location hash looks like a share fragment (valid or not).
 */
export function isShareHash(hash) {
  return typeof hash === "string" && hash.startsWith(SHARE_HASH_PREFIX);
}
