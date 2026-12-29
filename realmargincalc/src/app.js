import { CHECKOUT_CONFIG } from "./config/checkout.js";
import { SELLER_STARTER_PRESETS, DEFAULT_PRESET_ID, getSellerPresetById } from "./presets.js";
import { buildMarginBriefHtml } from "./exporter.js";
import {
  SHARE_HASH_PREFIX,
  encodeScenario,
  decodeScenario,
  isShareHash,
} from "./shareLink.js";
import {
  CURRENCIES,
  DEFAULT_FX_RATES,
  DEFAULT_SAMPLE_INPUTS,
  OA_FLIP_EXAMPLE,
  OA_PREP_PRESETS_USD,
  clonePresets,
  calculateAllPlatforms,
  calculateReverseForPlatform,
  round2,
} from "./engine.js";

const STORAGE_PRO_KEY = "rmc_pro_unlocked";
const STORAGE_SKUS_KEY = "rmc_saved_skus";

let state = {
  activePresetId: DEFAULT_PRESET_ID,
  inputs: { ...DEFAULT_SAMPLE_INPUTS },
  fxRates: { ...DEFAULT_FX_RATES },
  presets: clonePresets(),
  proUnlocked: false,
  savedSkus: [],
};

function sanitizeSavedSku(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const allowedCurrencies = ["USD", "AUD", "GBP", "EUR", "CAD", "NZD", "INR", "SGD", "JPY"]; // INTERNAL multi-currency option
  const num = (v, fallback, min = 0, max = 1e7) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  return {
    skuName: typeof raw.skuName === "string" ? raw.skuName.slice(0, 120) : DEFAULT_SAMPLE_INPUTS.skuName,
    mode: raw.mode === "reverse" ? "reverse" : "forward",
    currency: allowedCurrencies.includes(raw.currency) ? raw.currency : "USD",
    sellingPrice: num(raw.sellingPrice, DEFAULT_SAMPLE_INPUTS.sellingPrice),
    targetMarginPct: num(raw.targetMarginPct, DEFAULT_SAMPLE_INPUTS.targetMarginPct, 0, 95),
    buyerShipping: num(raw.buyerShipping, DEFAULT_SAMPLE_INPUTS.buyerShipping),
    cogs: num(raw.cogs, DEFAULT_SAMPLE_INPUTS.cogs),
    sellerShipping: num(raw.sellerShipping, DEFAULT_SAMPLE_INPUTS.sellerShipping),
    adSpend: num(raw.adSpend, DEFAULT_SAMPLE_INPUTS.adSpend),
    returnReservePct: num(raw.returnReservePct, DEFAULT_SAMPLE_INPUTS.returnReservePct, 0, 50),
    oaFlip: raw.oaFlip === true,
    prepInboundFee: num(raw.prepInboundFee, DEFAULT_SAMPLE_INPUTS.prepInboundFee),
  };
}

function loadPersistence() {
  try {
    state.proUnlocked = localStorage.getItem(STORAGE_PRO_KEY) === "true";
    const raw = localStorage.getItem(STORAGE_SKUS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.savedSkus = parsed.map(sanitizeSavedSku).filter(Boolean).slice(0, 200);
      }
    }
  } catch {
    state.proUnlocked = false;
    state.savedSkus = [];
  }
}

function saveSkus() {
  try {
    localStorage.setItem(STORAGE_SKUS_KEY, JSON.stringify(state.savedSkus));
  } catch {
    showToast("Could not persist SKU to localStorage.");
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

function fmtMoney(val, currencyCode) {
  const sym = CURRENCIES[currencyCode]?.symbol || "$";
  if (!Number.isFinite(val)) return `${sym}0.00`;
  const rounded = round2(val);
  const abs = Math.abs(rounded).toFixed(2);
  return rounded < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function renderSavedSkus() {
  const list = document.getElementById("skuList");
  list.replaceChildren();
  const limitLabel = document.getElementById("skuLimitBadge");
  limitLabel.textContent = state.proUnlocked
    ? `${state.savedSkus.length} saved (Pro Unlimited)`
    : `${state.savedSkus.length}/1 Free SKU`;

  if (state.savedSkus.length === 0) {
    list.appendChild(createEl("div", "p-sub", "No saved SKUs yet. Click Save SKU to store this item locally."));
    return;
  }

  state.savedSkus.forEach((sku, idx) => {
    const row = createEl("div", "sku-item");
    const loadBtn = createEl("button", "load", `${sku.skuName || "Untitled SKU"} (${sku.currency} ${Number(sku.sellingPrice).toFixed(2)})`);
    loadBtn.type = "button";
    loadBtn.addEventListener("click", () => {
      state.activePresetId = null;
      state.inputs = { ...DEFAULT_SAMPLE_INPUTS, ...sku };
      syncInputsToDom();
      renderStarterPresets();
      renderResults();
      showToast(`Loaded "${sku.skuName || "SKU"}"`);
    });
    const delBtn = createEl("button", "btn btn-ghost btn-sm", "Remove");
    delBtn.type = "button";
    delBtn.addEventListener("click", () => {
      state.savedSkus.splice(idx, 1);
      saveSkus();
      renderSavedSkus();
    });
    row.append(loadBtn, delBtn);
    list.appendChild(row);
  });
}

const PLATFORM_IDS = ["etsy", "amazon", "shopify", "tiktok", "ebay"];
const cardRefs = {};

// Build each platform card ONCE. The fee drawer (<details> + inputs) is never rebuilt,
// so typing in it keeps focus, caret and open state. Only head badges / hero / metrics update.
function buildCard(id) {
  const preset = state.presets[id];
  const card = createEl("article", "p-card");
  card.dataset.platform = id;

  const head = createEl("div", "p-head");
  const titleWrap = createEl("div");
  titleWrap.appendChild(createEl("div", "p-name", preset.name));
  titleWrap.appendChild(createEl("div", "p-sub", preset.subtitle));
  const badges = createEl("div", "p-badges");
  head.append(titleWrap, badges);
  card.appendChild(head);

  const hero = createEl("div", "hero-metric");
  card.appendChild(hero);
  const list = createEl("div", "metrics-list");
  card.appendChild(list);

  const drawer = createEl("details", "fee-drawer");
  drawer.appendChild(createEl("summary", "", "Edit Platform Fees"));
  const body = createEl("div", "fee-drawer-body");
  const syncers = [];

  // Handlers read state.presets[id] at event time so they survive Reset / OA example (which replace presets).
  const addNumber = (labelText, key, { step, min = "0", max }) => {
    const label = createEl("label", "", labelText);
    const input = createEl("input");
    input.type = "number";
    input.step = step;
    input.min = min;
    if (max !== undefined) input.max = max;
    input.value = state.presets[id][key];
    input.addEventListener("input", (e) => {
      state.presets[id][key] = Math.max(0, Number(e.target.value) || 0);
      renderResults();
    });
    label.appendChild(input);
    body.appendChild(label);
    // Never overwrite the field the user is typing in.
    syncers.push(() => {
      if (document.activeElement !== input) input.value = state.presets[id][key];
    });
    return input;
  };

  addNumber("Variable Fee %", "feePct", { step: "0.05", max: "95" });
  addNumber("Fixed Fee (USD equiv.)", "fixedFeeUsd", { step: "0.05" });

  if (id === "amazon") {
    addNumber("FBA Fulfillment Fee (USD equiv.)", "fbaFeeUsd", { step: "0.01" });
    const chipBar = createEl("div", "preset-chips");
    preset.fbaPresetsUsd.forEach((p) => {
      const chip = createEl("button", "btn btn-sm", p.label);
      chip.type = "button";
      chip.addEventListener("click", () => {
        state.presets[id].fbaFeeUsd = p.value;
        renderResults();
      });
      chipBar.appendChild(chip);
    });
    body.appendChild(chipBar);
  }

  if (preset.extraToggleLabel) {
    const togLabel = createEl("label", "toggle-line");
    const cb = createEl("input");
    cb.type = "checkbox";
    cb.checked = Boolean(preset.extraEnabled);
    cb.addEventListener("change", (e) => {
      state.presets[id].extraEnabled = e.target.checked;
      renderResults();
    });
    togLabel.append(cb, document.createTextNode(preset.extraToggleLabel));
    body.appendChild(togLabel);
    syncers.push(() => {
      cb.checked = Boolean(state.presets[id].extraEnabled);
    });
  }

  if (preset.extraNumberLabel) {
    addNumber(preset.extraNumberLabel, "extraNumberPct", { step: "0.5", max: "80" });
  }

  drawer.appendChild(body);
  card.appendChild(drawer);
  cardRefs[id] = { card, badges, hero, list, syncDrawer: () => syncers.forEach((fn) => fn()) };
  return card;
}

function renderStarterPresets() {
  const list = document.getElementById("starterPresetsList");
  if (!list) return;
  list.replaceChildren();
  SELLER_STARTER_PRESETS.forEach((preset) => {
    const isActive = preset.id === state.activePresetId;
    const chip = createEl("button", isActive ? "preset-chip active" : "preset-chip", preset.label);
    chip.type = "button";
    chip.dataset.presetId = preset.id;
    chip.setAttribute("aria-pressed", isActive ? "true" : "false");
    chip.addEventListener("click", () => applyStarterPreset(preset.id));
    list.appendChild(chip);
  });
}

function applyStarterPreset(presetId, { notify = true } = {}) {
  const preset = getSellerPresetById(presetId);
  if (!preset) return;
  state.activePresetId = preset.id;
  state.inputs = {
    ...state.inputs,
    skuName: preset.skuName,
    sellingPrice: preset.sellingPrice,
    cogs: preset.cogs,
    sellerShipping: preset.sellerShipping,
    buyerShipping: preset.buyerShipping,
    adSpend: preset.adSpend,
    returnReservePct: preset.returnReservePct,
  };
  syncInputsToDom();
  renderStarterPresets();
  renderResults();
  if (notify) {
    showToast(`Loaded "${preset.label}" starter preset (${preset.skuName}).`);
  }
}

function computeMarginRescueSummary(results, fxRate) {
  const cur = state.inputs.currency;
  const okResults = results.filter((r) => r.status === "ok" && Number.isFinite(r.netProfit));
  const sorted = [...results].sort((a, b) => {
    const aOk = a.status === "ok" && Number.isFinite(a.netProfit);
    const bOk = b.status === "ok" && Number.isFinite(b.netProfit);
    if (!aOk && !bOk) return 0;
    if (!aOk) return 1;
    if (!bOk) return -1;
    return b.netProfit - a.netProfit;
  });

  const hasLoss = results.some(
    (r) => r.status === "impossible" || (Number.isFinite(r.netProfit) && r.netProfit < 0)
  );
  const bestMargin = okResults.length
    ? Math.max(...okResults.map((r) => (Number.isFinite(r.netMarginPct) ? r.netMarginPct : 0)))
    : 0;
  const allHealthy =
    okResults.length === results.length &&
    okResults.every((r) => Number.isFinite(r.netMarginPct) && r.netMarginPct >= 20);
  const needsRescue = hasLoss || bestMargin < 20;

  const statusText = hasLoss
    ? "Margin Rescue: Loss Detected"
    : needsRescue
      ? "Margin Rescue: Below 20% Margin"
      : allHealthy
        ? "All Channels >= 20% Margin"
        : "Best Channel >= 20% Margin";
  const tone = hasLoss ? "bad" : needsRescue ? "warn" : "good";

  const fixes = [];
  if (needsRescue) {
    if (state.inputs.mode === "forward") {
      const totalRev = okResults.length ? okResults[0].totalRevenue : 0;
      if (totalRev <= 0) {
        const rev25 = calculateReverseForPlatform(
          { ...state.inputs, targetMarginPct: 25 },
          state.presets.shopify,
          fxRate
        );
        if (rev25.status === "ok" && Number.isFinite(rev25.requiredPrice) && rev25.requiredPrice > 0) {
          fixes.push({
            lead: "Starting price:",
            text: `Price at ${fmtMoney(rev25.requiredPrice, cur)} on Shopify (lowest fee channel) to hit a 25% net margin.`,
          });
        } else {
          fixes.push({
            lead: "Add selling price:",
            text: `Enter a selling price above ${fmtMoney(0, cur)} to compute platform profit and margin fixes.`,
          });
        }
        if (state.inputs.adSpend > 0) {
          fixes.push({
            lead: "Ad-spend stop:",
            text: `Hold ad spend (${fmtMoney(state.inputs.adSpend, cur)}/unit) until your selling price covers unit costs.`,
          });
        }
      } else if (okResults.length) {
        const best = sorted.find((r) => r.status === "ok" && Number.isFinite(r.netProfit));
        const worst = [...sorted].reverse().find((r) => r.status === "ok" && Number.isFinite(r.netProfit));

        if (worst) {
          const rev25 = calculateReverseForPlatform(
            { ...state.inputs, targetMarginPct: 25 },
            state.presets[worst.platformId],
            fxRate
          );
          if (
            rev25.status === "ok" &&
            Number.isFinite(rev25.requiredPrice) &&
            rev25.requiredPrice > state.inputs.sellingPrice
          ) {
            const lift = rev25.requiredPrice - state.inputs.sellingPrice;
            fixes.push({
              lead: "Price lift:",
              text: `Raise ${worst.platformName} price by +${fmtMoney(lift, cur)} (to ${fmtMoney(rev25.requiredPrice, cur)}) to reach a 25% net margin.`,
            });
          } else if (rev25.status === "impossible") {
            fixes.push({
              lead: "Fee ceiling:",
              text: `${worst.platformName} fees + return reserve block a 25% margin; disable extra fee toggles or trim return drag.`,
            });
          }

          if (state.inputs.adSpend > 0) {
            if (worst.profitBeforeAds <= 0) {
              fixes.push({
                lead: "Ad-spend stop:",
                text: `Cut ${worst.platformName} ad spend (${fmtMoney(state.inputs.adSpend, cur)}/unit) and trim ${fmtMoney(Math.abs(worst.profitBeforeAds), cur)} from COGS/shipping; this SKU loses money before ads.`,
              });
            } else if (worst.netProfit < 0) {
              const maxAd = Math.max(0, worst.profitBeforeAds);
              const cut = Math.max(0, state.inputs.adSpend - maxAd);
              fixes.push({
                lead: "Ad-spend cap:",
                text: `Cap ${worst.platformName} ad spend at ${fmtMoney(maxAd, cur)}/unit (cut ${fmtMoney(cut, cur)}) to stop losing money per order.`,
              });
            } else {
              const maxAd20 = Math.max(0, worst.profitBeforeAds - worst.totalRevenue * 0.2);
              fixes.push({
                lead: "Ad-spend cap:",
                text: `Cap ${worst.platformName} ad spend at ${fmtMoney(maxAd20, cur)}/unit (down from ${fmtMoney(state.inputs.adSpend, cur)}) to clear 20% net margin.`,
              });
            }
          } else {
            const shortfall20 = Math.max(0, worst.totalRevenue * 0.2 - worst.netProfit);
            if (shortfall20 > 0) {
              const targetCogs = Math.max(0, state.inputs.cogs - shortfall20);
              fixes.push({
                lead: "Unit-cost cap:",
                text: `Trim ${fmtMoney(shortfall20, cur)} from unit cost/shipping (COGS target ${fmtMoney(targetCogs, cur)}) to clear 20% margin on ${worst.platformName}.`,
              });
            }
          }

          if (best && best.platformId !== worst.platformId && best.netProfit > worst.netProfit) {
            const gain = best.netProfit - worst.netProfit;
            fixes.push({
              lead: "Channel shift:",
              text: `Shift orders from ${worst.platformName} to ${best.platformName} for +${fmtMoney(gain, cur)}/unit (${best.netMarginPct.toFixed(1)}% vs ${worst.netMarginPct.toFixed(1)}% margin).`,
            });
          }
        }
      }
    } else {
      const impossible = results.filter((r) => r.status === "impossible");
      if (impossible.length) {
        const names = impossible.map((r) => r.platformName).join(", ");
        fixes.push({
          lead: "Unreachable margin:",
          text: `${names} cannot hit ${state.inputs.targetMarginPct}% net margin under current fees + return reserve; lower target margin or disable extra fee toggles.`,
        });
      }
      if (bestMargin < 20 && okResults.length) {
        fixes.push({
          lead: "Thin target:",
          text: `Target margin is under 20%; raise Target Net Margin % to 20-25% to leave buffer for ad swings and returns.`,
        });
      }
      if (okResults.length) {
        const lowestPrice = [...okResults].sort((a, b) => a.requiredPrice - b.requiredPrice)[0];
        fixes.push({
          lead: "Lowest price channel:",
          text: `${lowestPrice.platformName} hits your target at ${fmtMoney(lowestPrice.requiredPrice, cur)} (${fmtMoney(lowestPrice.netProfit, cur)}/unit net).`,
        });
      }
    }
  }

  return { okResults, sorted, hasLoss, bestMargin, allHealthy, needsRescue, statusText, tone, fixes: fixes.slice(0, 3) };
}

function renderMarginRescue(results, fxRate) {
  const panel = document.getElementById("marginRescuePanel");
  if (!panel) return;
  panel.replaceChildren();

  const cur = state.inputs.currency;
  const { okResults, sorted, hasLoss, needsRescue, statusText, fixes } = computeMarginRescueSummary(results, fxRate);

  panel.className = "rescue-panel";
  if (hasLoss) {
    panel.classList.add("rescue-danger");
  } else if (needsRescue) {
    panel.classList.add("rescue-alert");
  }

  const head = createEl("div", "rescue-head");
  head.appendChild(createEl("span", "rescue-title", "5-Platform Net Profit / Unit"));
  const statusBadge = createEl(
    "span",
    hasLoss ? "badge badge-bad" : needsRescue ? "badge badge-warn" : "badge",
    statusText
  );
  head.appendChild(statusBadge);
  panel.appendChild(head);

  const maxAbs = Math.max(...okResults.map((r) => Math.abs(r.netProfit)), 0.01);
  const bars = createEl("div", "profit-bars");

  sorted.forEach((res) => {
    const row = createEl("div", "pbar-row");
    row.appendChild(createEl("span", "pbar-name", res.platformName));

    const track = createEl("div", "pbar-track");
    const fill = createEl("div", "pbar-fill");
    let tone = "flat";
    let widthPct = 0;
    let valText = "Impossible";

    if (res.status === "ok" && Number.isFinite(res.netProfit)) {
      const margin = Number.isFinite(res.netMarginPct) ? res.netMarginPct : 0;
      if (res.netProfit > 0) {
        tone = margin >= 20 ? "good" : "warn";
        widthPct = Math.max(4, Math.min(100, (res.netProfit / maxAbs) * 100));
      } else if (res.netProfit < 0) {
        tone = "bad";
        widthPct = Math.max(4, Math.min(100, (Math.abs(res.netProfit) / maxAbs) * 100));
      } else {
        tone = "flat";
        widthPct = 0;
      }
      valText = `${fmtMoney(res.netProfit, cur)} (${margin.toFixed(1)}%)`;
    } else {
      tone = "bad";
      widthPct = 0;
    }

    fill.classList.add(tone);
    fill.style.width = `${widthPct.toFixed(1)}%`;
    track.appendChild(fill);
    row.appendChild(track);

    const valEl = createEl("span", `pbar-val ${tone}`, valText);
    row.appendChild(valEl);
    bars.appendChild(row);
  });

  panel.appendChild(bars);

  if (!needsRescue || !fixes.length) return;

  const box = createEl("div", "rescue-fixes");
  box.appendChild(createEl("div", "rescue-fixes-label", "Margin Rescue Actions"));
  const ul = createEl("ul", "rescue-list");
  fixes.forEach((fix) => {
    const li = document.createElement("li");
    li.append(createEl("strong", "", `${fix.lead} `), document.createTextNode(fix.text));
    ul.appendChild(li);
  });
  box.appendChild(ul);
  panel.appendChild(box);
}

function renderDynamicProCopy(results, fxRate) {
  const cur = state.inputs.currency;
  const note = document.getElementById("proBreakEvenNote");
  const validPositive = results
    .filter((r) => r.status === "ok" && Number.isFinite(r.netProfit) && r.netProfit > 0)
    .sort((a, b) => b.netProfit - a.netProfit);

  if (note) {
    if (validPositive.length) {
      const top = validPositive[0];
      const safeFx = Number.isFinite(fxRate) && fxRate > 0 ? fxRate : 1;
      const lifetimeInCur = 48 * safeFx;
      const units = Math.max(1, Math.ceil(lifetimeInCur / top.netProfit));
      const salesPhrase = units === 1 ? "1 sale pays" : `${units} sales pay`;
      note.textContent = `At ${fmtMoney(top.netProfit, cur)} net profit/unit (${top.platformName}), ${salesPhrase} for Lifetime ($48 USD).`;
      note.classList.remove("hidden");
    } else {
      note.textContent = "";
      note.classList.add("hidden");
    }
  }

  const upsellSub = document.getElementById("upsellSubtext");
  if (upsellSub) {
    const worstLoss = results
      .filter(
        (r) =>
          state.inputs.mode === "forward" &&
          r.status === "ok" &&
          r.totalRevenue > 0 &&
          Number.isFinite(r.netProfit) &&
          r.netProfit < 0
      )
      .sort((a, b) => a.netProfit - b.netProfit)[0];

    if (worstLoss) {
      upsellSub.textContent = `Losing ${fmtMoney(Math.abs(worstLoss.netProfit), cur)}/unit on ${worstLoss.platformName}. Free Offline Margin Brief (.html) included; unlock unlimited SKUs & 5-platform CSV export — $48 USD Lifetime or $18 USD/mo (14-day guarantee).`;
    } else {
      upsellSub.textContent = "Free Offline Margin Brief (.html) included. Unlock unlimited local SKUs & 5-platform CSV export — $48 USD Lifetime or $18 USD/mo (14-day guarantee).";
    }
  }
}

function renderResults() {
  const { results, bestId, fxRate } = calculateAllPlatforms(state.inputs, state.presets, state.fxRates);
  const grid = document.getElementById("cardsGrid");
  if (!grid.children.length) {
    PLATFORM_IDS.forEach((id) => grid.appendChild(buildCard(id)));
  }
  const cur = state.inputs.currency;

  results.forEach((res) => {
    const refs = cardRefs[res.platformId];
    const preset = state.presets[res.platformId];
    refs.card.className = res.platformId === bestId ? "p-card best" : "p-card";

    // Badges
    refs.badges.replaceChildren();
    if (res.platformId === bestId) {
      refs.badges.appendChild(createEl("span", "badge", state.inputs.mode === "reverse" ? "Lowest Price" : "Best Margin"));
    }
    const isOaCard = res.platformId === "amazon" && state.inputs.oaFlip;
    if (isOaCard) {
      refs.badges.appendChild(createEl("span", "badge badge-oa", "OA Flip"));
    }

    // Hero Metric
    const hero = refs.hero;
    hero.replaceChildren();
    if (res.status === "impossible") {
      hero.appendChild(createEl("div", "hero-label", "Required Selling Price"));
      hero.appendChild(createEl("div", "hero-val neg", "Impossible"));
      hero.appendChild(createEl("div", "p-sub", res.reason));
    } else if (state.inputs.mode === "reverse") {
      hero.appendChild(createEl("div", "hero-label", `Required Selling Price (${state.inputs.targetMarginPct}% margin)`));
      hero.appendChild(createEl("div", "hero-val info", fmtMoney(res.requiredPrice, cur)));
      hero.appendChild(createEl("div", "p-sub", `Net Profit: ${fmtMoney(res.netProfit, cur)}/unit`));
    } else {
      hero.appendChild(createEl("div", "hero-label", "Net Profit / Unit"));
      const profitClass = res.netProfit > 0 ? "hero-val pos" : "hero-val neg";
      hero.appendChild(createEl("div", profitClass, fmtMoney(res.netProfit, cur)));
      const roiSuffix = isOaCard && res.cashRoiPct !== null ? ` · Cash ROI: ${res.cashRoiPct.toFixed(1)}%` : "";
      hero.appendChild(createEl("div", "p-sub", `Net Margin: ${res.netMarginPct.toFixed(1)}%${roiSuffix}`));
    }

    // Metrics breakdown
    const list = refs.list;
    list.replaceChildren();
    const addRow = (label, val, extraClass = "") => {
      const r = createEl("div", extraClass ? `m-row ${extraClass}` : "m-row");
      r.append(createEl("span", "", label), createEl("strong", "", val));
      list.appendChild(r);
    };

    if (res.status === "ok") {
      addRow("Total Revenue", fmtMoney(res.totalRevenue, cur));
      addRow("Platform Fees", fmtMoney(res.platformFees, cur));
      if (res.platformId === "etsy" && preset.extraEnabled) {
        addRow(`  incl. Offsite Ads shock (${preset.extraPct}%)`, fmtMoney((res.totalRevenue * preset.extraPct) / 100, cur), "shock");
      }
      if (isOaCard) {
        addRow("Prep / Inbound", fmtMoney(res.prepInbound, cur), "oa");
      }
      addRow("Return Reserve", fmtMoney(res.returnReserve, cur));
      addRow("Profit Before Ads", fmtMoney(res.profitBeforeAds, cur));
      if (isOaCard) {
        addRow("Cash Outlay (buy + prep)", fmtMoney(res.cashOutlay, cur), "oa");
        addRow("Cash ROI %", res.cashRoiPct !== null ? `${res.cashRoiPct.toFixed(1)}%` : "N/A", "oa");
      }
      addRow("Break-Even ROAS", res.breakEvenRoas !== null ? `${res.breakEvenRoas.toFixed(2)}x` : "N/A (Unprofitable)");
      addRow("Break-Even CPA", res.breakEvenCpa !== null ? fmtMoney(res.breakEvenCpa, cur) : "N/A");
    } else {
      addRow("Status", "Reduce target margin or fees");
    }

    refs.syncDrawer();
  });

  renderMarginRescue(results, fxRate);
  renderDynamicProCopy(results, fxRate);
  updateProBadge();
  syncScenarioToggles();
}

function syncScenarioToggles() {
  document.getElementById("etsyShockToggle").checked = Boolean(state.presets.etsy.extraEnabled);
}

function renderPrepChips() {
  const bar = document.getElementById("prepChips");
  bar.replaceChildren();
  const fx = Number(state.fxRates[state.inputs.currency]) || 1;
  OA_PREP_PRESETS_USD.forEach((usd) => {
    const value = round2(usd * fx);
    const chip = createEl("button", "btn btn-sm", `$${usd.toFixed(2)} prep`);
    chip.type = "button";
    chip.addEventListener("click", () => {
      state.inputs.prepInboundFee = value;
      document.getElementById("prepInboundFee").value = value;
      renderResults();
    });
    bar.appendChild(chip);
  });
}

function renderCrossLink() {
  const cfg = CHECKOUT_CONFIG.crossLink;
  const bar = document.getElementById("crossLinkBar");
  if (!cfg || !cfg.enabled || !cfg.url) {
    bar.classList.add("hidden");
    return;
  }
  bar.replaceChildren();
  const text = createEl("div");
  text.appendChild(createEl("strong", "", cfg.title));
  text.appendChild(createEl("span", "", cfg.body));
  const link = createEl("a", "btn btn-primary", cfg.cta);
  link.href = cfg.url;
  link.id = "crossLinkCta";
  if (cfg.newTab) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  bar.append(text, link);
  bar.classList.remove("hidden");
}

function updateProBadge() {
  const proBtn = document.getElementById("openProBtn");
  const bundleLinks = document.getElementById("proBundleLinks");
  if (state.proUnlocked) {
    proBtn.textContent = "Pro Unlocked ✓";
    bundleLinks.classList.remove("hidden");
  } else {
    proBtn.textContent = "★ Pro / Export";
    bundleLinks.classList.add("hidden");
  }
}

function syncInputsToDom() {
  document.getElementById("skuName").value = state.inputs.skuName;
  document.getElementById("sellingPrice").value = state.inputs.sellingPrice;
  document.getElementById("targetMarginPct").value = state.inputs.targetMarginPct;
  document.getElementById("buyerShipping").value = state.inputs.buyerShipping;
  document.getElementById("cogs").value = state.inputs.cogs;
  document.getElementById("sellerShipping").value = state.inputs.sellerShipping;
  document.getElementById("adSpend").value = state.inputs.adSpend;
  document.getElementById("returnReservePct").value = state.inputs.returnReservePct;
  document.getElementById("currencySelect").value = state.inputs.currency;
  document.getElementById("fxRateInput").value = state.fxRates[state.inputs.currency];
  document.getElementById("prepInboundFee").value = state.inputs.prepInboundFee;
  document.getElementById("oaFlipToggle").checked = Boolean(state.inputs.oaFlip);
  document.getElementById("oaFlipFields").classList.toggle("hidden", !state.inputs.oaFlip);
  document.querySelector('label[for="cogs"]').textContent = state.inputs.oaFlip ? "Buy Cost (OA, per unit)" : "Product COGS";
  syncScenarioToggles();
  renderPrepChips();

  const isReverse = state.inputs.mode === "reverse";
  document.getElementById("btnForward").classList.toggle("active", !isReverse);
  document.getElementById("btnReverse").classList.toggle("active", isReverse);
  document.getElementById("sellingPriceField").classList.toggle("hidden", isReverse);
  document.getElementById("targetMarginField").classList.toggle("hidden", !isReverse);
  document.getElementById("fxRateRow").classList.toggle("hidden", state.inputs.currency === "USD");
}

function openProModal() {
  document.getElementById("proModal").classList.add("open");
}

function closeProModal() {
  document.getElementById("proModal").classList.remove("open");
}

function exportMarginBrief() {
  const { results, bestId, fxRate } = calculateAllPlatforms(state.inputs, state.presets, state.fxRates);
  const rescueSummary = computeMarginRescueSummary(results, fxRate);
  const html = buildMarginBriefHtml({
    inputs: state.inputs,
    results,
    bestId,
    fxRate,
    presets: state.presets,
    rescueSummary,
  });
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const slug = (state.inputs.skuName || "sku").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "sku";
  const a = document.createElement("a");
  a.href = url;
  a.download = `realmargincalc-${slug}-margin-brief.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported offline 5-platform Margin Brief (.html).");
}

function exportCsv() {
  if (!state.proUnlocked) {
    openProModal();
    return;
  }
  const { results } = calculateAllPlatforms(state.inputs, state.presets, state.fxRates);
  const cur = state.inputs.currency;
  const headers = [
    "SKU",
    "Mode",
    "Currency",
    "Platform",
    "Status",
    "SellingPrice",
    "TotalRevenue",
    "PlatformFees",
    "ReturnReserve",
    "ProfitBeforeAds",
    "NetProfit",
    "NetMarginPct",
    "BreakEvenROAS",
    "BreakEvenCPA",
    "PrepInbound",
    "CashROIPct",
  ];
  const escapeCsv = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = results.map((r) => [
    state.inputs.skuName,
    state.inputs.mode,
    cur,
    r.platformName,
    r.status,
    r.sellingPrice !== null ? r.sellingPrice.toFixed(2) : "Impossible",
    r.totalRevenue !== null ? r.totalRevenue.toFixed(2) : "",
    r.platformFees !== null ? r.platformFees.toFixed(2) : "",
    r.returnReserve !== null ? r.returnReserve.toFixed(2) : "",
    r.profitBeforeAds !== null ? r.profitBeforeAds.toFixed(2) : "",
    r.netProfit !== null ? r.netProfit.toFixed(2) : "",
    r.netMarginPct !== null ? r.netMarginPct.toFixed(2) : "",
    r.breakEvenRoas !== null ? r.breakEvenRoas.toFixed(2) : "N/A",
    r.breakEvenCpa !== null ? r.breakEvenCpa.toFixed(2) : "N/A",
    r.prepInbound ? r.prepInbound.toFixed(2) : "",
    r.cashRoiPct !== null && r.cashRoiPct !== undefined ? r.cashRoiPct.toFixed(2) : "",
  ]);
  const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `realmargincalc-${(state.inputs.skuName || "sku").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported 5-platform comparison CSV.");
}

function buildCurrentShareUrl() {
  const encoded = encodeScenario(state.inputs, state.presets, state.fxRates);
  const base =
    window.location.origin && window.location.origin !== "null"
      ? `${window.location.origin}${window.location.pathname}`
      : window.location.href.split("#")[0].split("?")[0];
  return `${base}${SHARE_HASH_PREFIX}${encoded}`;
}

function setShareLinkStatus(message, fallbackUrl = "") {
  const statusEl = document.getElementById("shareLinkStatus");
  if (!statusEl) return;
  statusEl.replaceChildren();
  if (!message) {
    statusEl.classList.add("hidden");
    return;
  }
  statusEl.appendChild(createEl("div", "", message));
  if (fallbackUrl) {
    const input = document.createElement("input");
    input.type = "text";
    input.readOnly = true;
    input.className = "share-fallback-input";
    input.value = fallbackUrl;
    input.setAttribute("aria-label", "Shareable scenario URL");
    statusEl.appendChild(input);
    input.focus();
    input.select();
  }
  statusEl.classList.remove("hidden");
}

function copyTextViaTempInput(text) {
  try {
    const temp = document.createElement("input");
    temp.type = "text";
    temp.readOnly = true;
    temp.value = text;
    temp.style.position = "fixed";
    temp.style.opacity = "0";
    temp.style.pointerEvents = "none";
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    const ok = document.execCommand("copy");
    temp.remove();
    return Boolean(ok);
  } catch {
    return false;
  }
}

async function copyShareLink() {
  const url = buildCurrentShareUrl();
  let copied = false;
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(url);
      copied = true;
    } catch {
      copied = false;
    }
  }
  if (!copied) {
    copied = copyTextViaTempInput(url);
  }
  if (copied) {
    const msg = "Share link copied. Scenario stays in the URL hash and is never sent to a server.";
    setShareLinkStatus(msg);
    showToast(msg);
  } else {
    setShareLinkStatus("Copy this link manually. Scenario stays in the URL hash and is never sent to a server:", url);
    showToast("Share link ready below (stays in the URL hash, never sent to a server).");
  }
}

function showSharedScenarioBanner(skuName) {
  const banner = document.getElementById("sharedScenarioBanner");
  const textEl = document.getElementById("sharedScenarioText");
  if (!banner || !textEl) return;
  textEl.textContent = skuName
    ? `Loaded shared scenario locally: ${skuName}`
    : "Loaded shared scenario locally";
  banner.classList.remove("hidden");
}

function hideSharedScenarioBanner() {
  const banner = document.getElementById("sharedScenarioBanner");
  if (banner) banner.classList.add("hidden");
}

function applySharedScenario(scenario) {
  state.activePresetId = null;
  state.presets = clonePresets();
  state.fxRates = { ...DEFAULT_FX_RATES };
  state.inputs = {
    ...DEFAULT_SAMPLE_INPUTS,
    mode: scenario.mode,
    currency: scenario.currency,
    skuName: scenario.skuName,
    sellingPrice: scenario.sellingPrice,
    targetMarginPct: scenario.targetMarginPct,
    cogs: scenario.cogs,
    sellerShipping: scenario.sellerShipping,
    buyerShipping: scenario.buyerShipping,
    adSpend: scenario.adSpend,
    returnReservePct: scenario.returnReservePct,
    oaFlip: scenario.oaFlip,
    prepInboundFee: scenario.prepInboundFee,
  };
  if (scenario.currency !== "USD") {
    state.fxRates[scenario.currency] = scenario.fxRate;
  }
  state.presets.etsy.extraEnabled = Boolean(scenario.etsyShock);
  if (scenario.fees) {
    Object.keys(scenario.fees).forEach((id) => {
      if (!state.presets[id]) return;
      const overrides = scenario.fees[id];
      Object.keys(overrides).forEach((field) => {
        state.presets[id][field] = overrides[field];
      });
    });
  }
  syncInputsToDom();
  renderStarterPresets();
  renderResults();
  showSharedScenarioBanner(scenario.skuName);
}

function hydrateFromHash() {
  const hash = window.location.hash || "";
  if (!isShareHash(hash)) {
    hideSharedScenarioBanner();
    return false;
  }
  const scenario = decodeScenario(hash);
  if (!scenario) {
    hideSharedScenarioBanner();
    return false;
  }
  applySharedScenario(scenario);
  return true;
}

function clearShareLink() {
  try {
    const cleanUrl = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", cleanUrl);
  } catch {
    // ignore history errors on restricted origins
  }
  hideSharedScenarioBanner();
  setShareLinkStatus("");
  showToast("Cleared share link from URL.");
}

function handleCheckoutClick(url, label) {
  if (!url || url.includes("PLACEHOLDER_")) {
    showToast(`${label}: Checkout placeholder — live payment link pending founder setup.`);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

function bindEvents() {
  document.getElementById("btnForward").addEventListener("click", () => {
    state.inputs.mode = "forward";
    syncInputsToDom();
    renderResults();
  });

  document.getElementById("btnReverse").addEventListener("click", () => {
    state.inputs.mode = "reverse";
    syncInputsToDom();
    renderResults();
  });

  document.getElementById("currencySelect").addEventListener("change", (e) => {
    state.inputs.currency = e.target.value;
    syncInputsToDom();
    renderResults();
  });

  document.getElementById("fxRateInput").addEventListener("input", (e) => {
    const val = Number(e.target.value);
    if (val > 0) {
      state.fxRates[state.inputs.currency] = val;
      renderResults();
    }
  });

  const numMap = [
    ["sellingPrice", "sellingPrice"],
    ["targetMarginPct", "targetMarginPct"],
    ["buyerShipping", "buyerShipping"],
    ["cogs", "cogs"],
    ["sellerShipping", "sellerShipping"],
    ["adSpend", "adSpend"],
    ["returnReservePct", "returnReservePct"],
  ];

  numMap.forEach(([domId, key]) => {
    document.getElementById(domId).addEventListener("input", (e) => {
      let val = Number(e.target.value);
      if (Number.isNaN(val) || val < 0) val = 0;
      if (key === "targetMarginPct") val = Math.min(95, val);
      if (key === "returnReservePct") val = Math.min(50, val);
      state.inputs[key] = val;
      renderResults();
    });
  });

  document.getElementById("skuName").addEventListener("input", (e) => {
    state.inputs.skuName = e.target.value;
  });

  document.getElementById("etsyShockToggle").addEventListener("change", (e) => {
    state.presets.etsy.extraEnabled = e.target.checked;
    renderResults();
  });

  document.getElementById("oaFlipToggle").addEventListener("change", (e) => {
    state.inputs.oaFlip = e.target.checked;
    syncInputsToDom();
    renderResults();
  });

  document.getElementById("prepInboundFee").addEventListener("input", (e) => {
    let val = Number(e.target.value);
    if (Number.isNaN(val) || val < 0) val = 0;
    state.inputs.prepInboundFee = val;
    renderResults();
  });

  document.getElementById("oaExampleBtn").addEventListener("click", () => {
    state.activePresetId = null;
    state.inputs = { ...state.inputs, ...OA_FLIP_EXAMPLE, currency: "USD" };
    state.presets.amazon = clonePresets().amazon;
    syncInputsToDom();
    renderStarterPresets();
    renderResults();
    showToast("Loaded OA example (sample): $15 buy → $39 sale, $2.00 prep, default FBA fee.");
  });

  document.getElementById("resetSampleBtn").addEventListener("click", () => {
    const preset = getSellerPresetById(state.activePresetId) || getSellerPresetById(DEFAULT_PRESET_ID);
    state.activePresetId = preset.id;
    state.inputs = {
      ...state.inputs,
      skuName: preset.skuName,
      sellingPrice: preset.sellingPrice,
      cogs: preset.cogs,
      sellerShipping: preset.sellerShipping,
      buyerShipping: preset.buyerShipping,
      adSpend: preset.adSpend,
      returnReservePct: preset.returnReservePct,
    };
    syncInputsToDom();
    renderStarterPresets();
    renderResults();
    showToast(`Reset to "${preset.label}" baseline (mode, scenario toggles & fee overrides kept).`);
  });

  document.getElementById("saveSkuBtn").addEventListener("click", () => {
    if (!state.proUnlocked && state.savedSkus.length >= 1) {
      openProModal();
      showToast("Free tier stores 1 SKU. Unlock Pro for unlimited saved SKUs.");
      return;
    }
    state.savedSkus.push({ ...state.inputs });
    saveSkus();
    renderSavedSkus();
    showToast(`Saved "${state.inputs.skuName || "SKU"}" locally.`);
  });

  document.getElementById("exportBriefBtn").addEventListener("click", exportMarginBrief);
  document.getElementById("copyShareLinkBtn").addEventListener("click", copyShareLink);
  document.getElementById("clearShareLinkBtn").addEventListener("click", clearShareLink);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  window.addEventListener("hashchange", () => {
    hydrateFromHash();
  });
  document.getElementById("openProBtn").addEventListener("click", openProModal);
  document.getElementById("upsellOpenBtn").addEventListener("click", openProModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeProModal);
  document.getElementById("proModal").addEventListener("click", (e) => {
    if (e.target.id === "proModal") closeProModal();
  });

  document.getElementById("stripeMonthlyBtn").addEventListener("click", () =>
    handleCheckoutClick(CHECKOUT_CONFIG.plans.monthly.stripePaymentLink, CHECKOUT_CONFIG.plans.monthly.label)
  );
  document.getElementById("stripeLifetimeBtn").addEventListener("click", () =>
    handleCheckoutClick(CHECKOUT_CONFIG.plans.lifetime.stripePaymentLink, CHECKOUT_CONFIG.plans.lifetime.label)
  );

  async function sha256Hex(text) {
    if (!window.crypto || !window.crypto.subtle) return null;
    const data = new TextEncoder().encode(text);
    const digest = await window.crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  document.getElementById("applyUnlockBtn").addEventListener("click", async () => {
    const rawCode = document.getElementById("unlockCodeInput").value.trim();
    const normalized = rawCode.toUpperCase();
    const isLocalDev =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    const enteredHash = normalized ? await sha256Hex(normalized) : null;
    const isLiveCodeValid =
      Boolean(CHECKOUT_CONFIG.proUnlockCodeHash) &&
      enteredHash === CHECKOUT_CONFIG.proUnlockCodeHash;
    const isDevCodeValid = isLocalDev && rawCode === CHECKOUT_CONFIG.devUnlockCode;

    if (isLiveCodeValid || isDevCodeValid) {
      state.proUnlocked = true;
      try {
        localStorage.setItem(STORAGE_PRO_KEY, "true");
      } catch {
        // ignore storage errors
      }
      updateProBadge();
      renderSavedSkus();
      closeProModal();
      showToast("Pro unlocked! Unlimited SKUs, CSV export, and template downloads enabled.");
    } else if (normalized && !enteredHash) {
      showToast("Please open the live HTTPS site to verify your Pro unlock code.");
    } else {
      showToast("Invalid unlock code. Check your post-checkout confirmation message.");
    }
  });
}

loadPersistence();
syncInputsToDom();
bindEvents();
renderCrossLink();
renderStarterPresets();
renderSavedSkus();
if (!hydrateFromHash()) {
  renderResults();
}
