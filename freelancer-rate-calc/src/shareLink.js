// Zero-server shareable rate scenario links for Freelancer Rate Calc.
// Scenarios live ONLY in the URL fragment (#s=...). Browsers never send the fragment
// in HTTP requests, so shared inputs stay on the device. Pure module: no DOM access.

import { CURRENCIES, REGION_PRESETS } from "./engine.js";
import { STARTER_PRESETS } from "./presets.js";

export const SHARE_VERSION = 1;
export const SHARE_HASH_PREFIX = "#s=";
export const MAX_HASH_LENGTH = 2048;
export const MAX_LABEL_LENGTH = 120;

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const PRESET_IDS = STARTER_PRESETS.map((p) => p.id);

// Numeric fields with [min, max] bounds matching app.js bindNum / sanitizeSavedScenario.
export const NUMERIC_SPEC = {
  desiredTakeHome: [0, 1e9],
  monthlyOverhead: [0, 1e9],
  hoursPerWeek: [0, 120],
  leaveWeeks: [0, 52],
  nonBillablePct: [0, 95],
  taxPct: [0, 95],
  retirementPct: [0, 95],
  projectHours: [1, 5000],
};

const ALLOWED_KEYS = new Set(["v", "region", "currency", "preset", "label", ...Object.keys(NUMERIC_SPEC)]);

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

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

// Finite, non-negative number clamped into [min, max], or null when invalid.
function readNumber(raw, min, max) {
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0) return null;
  return Math.max(min, Math.min(max, raw));
}

function clampForEncode(raw, min, max) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return min;
  return round4(Math.max(min, Math.min(max, n)));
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
  if (encoded.length % 4 === 1) return null;
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((encoded.length + 3) % 4);
  try {
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function cleanLabel(raw) {
  if (typeof raw !== "string") return "";
  // Strip control characters; the app renders this via .value / textContent only.
  return raw.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, MAX_LABEL_LENGTH);
}

/**
 * Build the versioned scenario object (v: 1) from calculator state.
 */
export function buildScenario(inputs, activePresetId) {
  const src = inputs || {};
  const region = typeof src.region === "string" && own(REGION_PRESETS, src.region) ? src.region : "GLOBAL";
  const currency =
    typeof src.currencyCode === "string" && own(CURRENCIES, src.currencyCode)
      ? src.currencyCode
      : REGION_PRESETS[region].currencyCode;
  const scenario = {
    v: SHARE_VERSION,
    region,
    currency,
    preset: PRESET_IDS.includes(activePresetId) ? activePresetId : null,
    label: cleanLabel(src.scenarioName),
  };
  for (const [key, [min, max]] of Object.entries(NUMERIC_SPEC)) {
    scenario[key] = clampForEncode(src[key], min, max);
  }
  return scenario;
}

/**
 * Encode calculator state into a URL-safe base64 payload (without the "#s=" prefix).
 */
export function encodeScenario(inputs, activePresetId) {
  return toBase64Url(JSON.stringify(buildScenario(inputs, activePresetId)));
}

/**
 * Validate a parsed object and return a clean, clamped, null-prototype scenario, or null.
 */
export function validateScenario(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (hasForbiddenKeys(raw)) return null;
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) return null;
  }
  if (raw.v !== SHARE_VERSION) return null;
  if (typeof raw.region !== "string" || !own(REGION_PRESETS, raw.region)) return null;
  if (typeof raw.currency !== "string" || !own(CURRENCIES, raw.currency)) return null;
  if (raw.preset !== null && raw.preset !== undefined) {
    if (typeof raw.preset !== "string" || !PRESET_IDS.includes(raw.preset)) return null;
  }
  if (raw.label !== undefined && typeof raw.label !== "string") return null;

  const out = Object.create(null);
  out.v = SHARE_VERSION;
  out.region = raw.region;
  out.currency = raw.currency;
  out.preset = typeof raw.preset === "string" ? raw.preset : null;
  out.label = cleanLabel(raw.label || "");

  for (const [key, [min, max]] of Object.entries(NUMERIC_SPEC)) {
    const val = readNumber(raw[key], min, max);
    if (val === null) return null;
    out[key] = val;
  }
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
