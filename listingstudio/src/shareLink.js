// Zero-server shareable listing audit links for ListingStudio.
// Listings live ONLY in the URL fragment (#s=...). Browsers never send the fragment
// in HTTP requests, so shared listing text stays on the device. Pure module: no DOM access.

import { PLATFORM_RULES } from "./engine.js";
import { STARTER_PRESETS } from "./presets.js";

export const SHARE_VERSION = 1;
export const SHARE_HASH_PREFIX = "#s=";
export const MAX_HASH_LENGTH = 4096;

// Compact payload keys -> listing fields, with per-field max string length.
export const FIELD_SPEC = {
  t: { field: "title", max: 300 },
  pr: { field: "priceDisplay", max: 32 },
  tg: { field: "rawTags", max: 1200 },
  b: { field: "bullets", max: 2000 },
  d: { field: "description", max: 3000 },
};

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const PLATFORM_IDS = Object.keys(PLATFORM_RULES);
const PRESET_IDS = STARTER_PRESETS.map((p) => p.id);
const ALLOWED_KEYS = new Set(["v", "p", "k", ...Object.keys(FIELD_SPEC)]);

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

// Keep newlines/tabs (bullets and description are multi-line); drop other control chars.
function cleanText(raw) {
  return String(raw).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "");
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

/**
 * Build the versioned compact payload (v: 1) from listing state.
 */
export function buildPayload(input, presetId) {
  const src = input || {};
  const payload = {
    v: SHARE_VERSION,
    p: typeof src.platform === "string" && PLATFORM_IDS.includes(src.platform) ? src.platform : "etsy",
    k: PRESET_IDS.includes(presetId) ? presetId : null,
  };
  for (const [key, { field }] of Object.entries(FIELD_SPEC)) {
    payload[key] = cleanText(src[field] ?? "");
  }
  return payload;
}

/**
 * Encode listing state. Never truncates silently.
 * Returns { ok: true, payload, hashLength } or { ok: false, reason, field?, hashLength?, max }.
 */
export function encodeListing(input, presetId) {
  const data = buildPayload(input, presetId);
  for (const [key, { field, max }] of Object.entries(FIELD_SPEC)) {
    if (data[key].length > max) return { ok: false, reason: "field_too_long", field, max };
  }
  const payload = toBase64Url(JSON.stringify(data));
  const hashLength = SHARE_HASH_PREFIX.length + payload.length;
  if (hashLength > MAX_HASH_LENGTH) {
    return { ok: false, reason: "too_long", hashLength, max: MAX_HASH_LENGTH };
  }
  return { ok: true, payload, hashLength };
}

/**
 * Validate a parsed object; return a null-prototype listing scenario, or null.
 */
export function validatePayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (hasForbiddenKeys(raw)) return null;
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) return null;
  }
  if (raw.v !== SHARE_VERSION) return null;
  if (typeof raw.p !== "string" || !PLATFORM_IDS.includes(raw.p)) return null;
  if (raw.k !== null && raw.k !== undefined) {
    if (typeof raw.k !== "string" || !PRESET_IDS.includes(raw.k)) return null;
  }

  const out = Object.create(null);
  out.platform = raw.p;
  out.presetId = typeof raw.k === "string" ? raw.k : null;
  for (const [key, { field, max }] of Object.entries(FIELD_SPEC)) {
    const val = raw[key] === undefined ? "" : raw[key];
    if (typeof val !== "string" || val.length > max) return null;
    out[field] = cleanText(val);
  }
  return out;
}

/**
 * Decode a "#s=..." hash (or bare payload). Returns a validated listing or null. Never throws.
 */
export function decodeListing(hashOrPayload) {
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
    return validatePayload(JSON.parse(json));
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
