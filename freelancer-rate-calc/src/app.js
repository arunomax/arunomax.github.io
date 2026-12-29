import { CHECKOUT_CONFIG } from "./config/checkout.js";
import { CURRENCIES, REGION_PRESETS, calculateFreelancerRates } from "./engine.js";
import { buildRateCardHtml } from "./exporter.js";
import { STARTER_PRESETS, getStarterPresetById } from "./presets.js";
import { SHARE_HASH_PREFIX, decodeScenario, encodeScenario, isShareHash } from "./shareLink.js";

const STORAGE_PRO_KEY = "frc_pro_unlocked";
const STORAGE_SCENARIOS_KEY = "frc_saved_scenarios";

let state = {
  inputs: { ...REGION_PRESETS.GLOBAL, scenarioName: "Global Freelancer Target" },
  activePresetId: null,
  proUnlocked: false,
  savedScenarios: [],
};

function sanitizeSavedScenario(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const region = REGION_PRESETS[raw.region]
    ? raw.region
    : REGION_PRESETS[raw.country]
      ? raw.country
      : "GLOBAL";
  const base = REGION_PRESETS[region];
  const currencyCode = CURRENCIES[raw.currencyCode] ? raw.currencyCode : base.currencyCode;
  const num = (v, fallback, min = 0, max = 1e9) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  return {
    ...base,
    region,
    currencyCode,
    scenarioName: typeof raw.scenarioName === "string" ? raw.scenarioName.slice(0, 120) : `${region} Saved`,
    desiredTakeHome: num(raw.desiredTakeHome, base.desiredTakeHome),
    monthlyOverhead: num(raw.monthlyOverhead, base.monthlyOverhead),
    hoursPerWeek: num(raw.hoursPerWeek, base.hoursPerWeek, 0, 120),
    leaveWeeks: num(raw.leaveWeeks, base.leaveWeeks, 0, 52),
    nonBillablePct: num(raw.nonBillablePct, base.nonBillablePct, 0, 95),
    taxPct: num(raw.taxPct, base.taxPct, 0, 95),
    retirementPct: num(raw.retirementPct, base.retirementPct, 0, 95),
    projectHours: num(raw.projectHours, base.projectHours, 1, 5000),
  };
}

function loadPersistence() {
  try {
    state.proUnlocked = localStorage.getItem(STORAGE_PRO_KEY) === "true";
    const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        state.savedScenarios = parsed.map(sanitizeSavedScenario).filter(Boolean);
      }
    }
  } catch {
    state.proUnlocked = false;
    state.savedScenarios = [];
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

function fmtCurrency(val, currencyCode) {
  const sym = CURRENCIES[currencyCode]?.symbol || "$";
  const isZeroDec = currencyCode === "JPY";
  const abs = Math.abs(val).toLocaleString("en-US", {
    minimumFractionDigits: isZeroDec ? 0 : 2,
    maximumFractionDigits: isZeroDec ? 0 : 2,
  });
  return val < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

function fmtCurrencyRound(val, currencyCode) {
  const sym = CURRENCIES[currencyCode]?.symbol || "$";
  const abs = Math.round(Math.abs(val)).toLocaleString("en-US");
  return val < 0 ? `-${sym}${abs}` : `${sym}${abs}`;
}

function applyStarterPreset(preset, { silent = false } = {}) {
  const regionBase = REGION_PRESETS[preset.region] || REGION_PRESETS.GLOBAL;
  state.activePresetId = preset.id;
  state.inputs = {
    ...regionBase,
    region: preset.region,
    currencyCode: preset.currencyCode,
    scenarioName: preset.name,
    desiredTakeHome: preset.desiredTakeHome,
    monthlyOverhead: preset.monthlyOverhead,
    hoursPerWeek: preset.hoursPerWeek,
    leaveWeeks: preset.leaveWeeks,
    nonBillablePct: preset.nonBillablePct,
    taxPct: preset.taxPct,
    retirementPct: preset.retirementPct,
    projectHours: preset.projectHours,
  };
  syncInputsToDom();
  renderStarterPresets();
  render();
  if (!silent) {
    showToast(`Loaded "${preset.name}" starter preset.`);
  }
}

function renderStarterPresets() {
  const container = document.getElementById("starterPresetsList");
  if (!container) return;
  container.replaceChildren();
  STARTER_PRESETS.forEach((preset) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-chip" + (state.activePresetId === preset.id ? " active" : "");
    btn.dataset.presetId = preset.id;
    btn.setAttribute("aria-pressed", state.activePresetId === preset.id ? "true" : "false");
    btn.textContent = preset.name;
    btn.addEventListener("click", () => applyStarterPreset(preset));
    container.appendChild(btn);
  });
}

function renderSavedScenarios() {
  const container = document.getElementById("savedScenariosList");
  container.replaceChildren();
  const badge = document.getElementById("scenarioLimitBadge");
  badge.textContent = state.proUnlocked
    ? `${state.savedScenarios.length} saved (Pro Unlimited)`
    : `${state.savedScenarios.length}/1 Free`;

  if (state.savedScenarios.length === 0) {
    const empty = document.createElement("div");
    empty.className = "stat-sub";
    empty.textContent = "No saved scenarios yet.";
    container.appendChild(empty);
    return;
  }

  state.savedScenarios.forEach((sc, idx) => {
    const row = document.createElement("div");
    row.className = "saved-item";
    const loadBtn = document.createElement("button");
    loadBtn.type = "button";
    loadBtn.className = "load";
    loadBtn.textContent = `${sc.scenarioName || sc.region} (${sc.currencyCode} ${Number(sc.desiredTakeHome).toLocaleString()})`;
    loadBtn.addEventListener("click", () => {
      state.activePresetId = null;
      state.inputs = { ...REGION_PRESETS[sc.region || "GLOBAL"], ...sc };
      syncInputsToDom();
      renderStarterPresets();
      render();
      showToast(`Loaded "${sc.scenarioName || sc.region}"`);
    });
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn btn-ghost btn-sm";
    delBtn.textContent = "Remove";
    delBtn.addEventListener("click", () => {
      state.savedScenarios.splice(idx, 1);
      try {
        localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(state.savedScenarios));
      } catch {
        // ignore
      }
      renderSavedScenarios();
    });
    row.append(loadBtn, delBtn);
    container.appendChild(row);
  });
}

function render() {
  const res = calculateFreelancerRates(state.inputs);
  const cur = state.inputs.currencyCode || "USD";

  const errorBanner = document.getElementById("errorBanner");
  const gstBanner = document.getElementById("gstBanner");
  const resultsWrap = document.getElementById("resultsWrap");

  if (res.status === "impossible") {
    errorBanner.textContent = res.error;
    errorBanner.classList.remove("hidden");
    gstBanner.classList.add("hidden");
    resultsWrap.classList.add("hidden");
    return;
  }

  errorBanner.classList.add("hidden");
  resultsWrap.classList.remove("hidden");

  document.getElementById("trueHourlyVal").textContent = `${fmtCurrency(res.trueHourlyRate, cur)}/hr`;
  document.getElementById("billableMeta").textContent = `${Math.round(res.billableHours).toLocaleString()} billable hrs/yr (${res.workingWeeks} wks)`;
  document.getElementById("dayRateVal").textContent = fmtCurrency(res.dayRate, cur);
  document.getElementById("projectRateVal").textContent = fmtCurrency(res.projectRate, cur);
  document.getElementById("projectHoursMeta").textContent = `For ${state.inputs.projectHours} hrs project`;
  document.getElementById("annualGrossVal").textContent = fmtCurrency(res.requiredAnnualGross, cur);

  if (res.showAuGstFlag) {
    gstBanner.textContent =
      `AU GST Threshold Notice: Required annual gross (${fmtCurrency(res.requiredAnnualGross, "AUD")}) exceeds the A$75,000 GST threshold. Quote ${fmtCurrency(res.trueHourlyRate, "AUD")}/hr ex-GST or ${fmtCurrency(res.trueHourlyRateIncGst, "AUD")}/hr inc-GST (+10%).`; // INTERNAL multi-currency option
    gstBanner.classList.remove("hidden");
  } else {
    gstBanner.classList.add("hidden");
  }

  // Naive 2,080h Comparison
  document.getElementById("naiveRateVal").textContent = `${fmtCurrency(res.naiveHourlyRate, cur)}/hr`;
  document.getElementById("trueCompareVal").textContent = `${fmtCurrency(res.trueHourlyRate, cur)}/hr`;
  document.getElementById("gapMeta").textContent =
    res.underchargeGapHr >= 0
      ? `+${fmtCurrency(res.underchargeGapHr, cur)}/hr (+${res.upliftPct.toFixed(0)}% uplift needed)`
      : `-${fmtCurrency(Math.abs(res.underchargeGapHr), cur)}/hr (${res.upliftPct.toFixed(0)}% below naive 2,080h rate)`;

  const maxRate = Math.max(res.trueHourlyRate, res.naiveHourlyRate, 1);
  document.getElementById("naiveBarFill").style.width = `${Math.min(100, (res.naiveHourlyRate / maxRate) * 100)}%`;
  document.getElementById("trueBarFill").style.width = `${Math.min(100, (res.trueHourlyRate / maxRate) * 100)}%`;
  document.getElementById("naiveBarLabel").textContent = `${fmtCurrency(res.naiveHourlyRate, cur)}/hr`;
  document.getElementById("trueBarLabel").textContent = `${fmtCurrency(res.trueHourlyRate, cur)}/hr`;

  document.getElementById("realityBox").textContent =
    res.shortfallAtNaive >= 0
      ? `Reality Check: Charging the naive ${fmtCurrency(res.naiveHourlyRate, cur)}/hr rate across ${Math.round(res.billableHours).toLocaleString()} real billable hours leaves only ${fmtCurrency(res.actualTakeHomeAtNaive, cur)}/yr take-home — a hidden shortfall of ${fmtCurrency(res.shortfallAtNaive, cur)}/yr.`
      : `Reality Check: Charging the naive ${fmtCurrency(res.naiveHourlyRate, cur)}/hr rate across ${Math.round(res.billableHours).toLocaleString()} real billable hours yields ${fmtCurrency(res.actualTakeHomeAtNaive, cur)}/yr take-home — a surplus of ${fmtCurrency(Math.abs(res.shortfallAtNaive), cur)}/yr above your target.`;

  // Annual Breakdown Stacked Bar
  const tot = Math.max(res.requiredAnnualGross, 1);
  const netPct = (state.inputs.desiredTakeHome / tot) * 100;
  const taxPct = (res.taxSetAside / tot) * 100;
  const retPct = (res.retirementSetAside / tot) * 100;
  const ovhPct = (res.annualOverhead / tot) * 100;

  document.getElementById("segNet").style.width = `${netPct}%`;
  document.getElementById("segTax").style.width = `${taxPct}%`;
  document.getElementById("segRet").style.width = `${retPct}%`;
  document.getElementById("segOvh").style.width = `${ovhPct}%`;

  document.getElementById("legNet").textContent = `Take-Home: ${fmtCurrencyRound(state.inputs.desiredTakeHome, cur)}`;
  document.getElementById("legTax").textContent = `Tax: ${fmtCurrencyRound(res.taxSetAside, cur)}`;
  document.getElementById("legRet").textContent = `Retirement / Reserve: ${fmtCurrencyRound(res.retirementSetAside, cur)}`;
  document.getElementById("legOvh").textContent = `Overhead: ${fmtCurrencyRound(res.annualOverhead, cur)}`;

  const proBtn = document.getElementById("openProBtn");
  const bundleBox = document.getElementById("proBundleAssets");
  if (state.proUnlocked) {
    proBtn.textContent = "★ Pro Unlocked ✓";
    bundleBox.classList.remove("hidden");
  } else {
    proBtn.textContent = "★ Pro / Export";
    bundleBox.classList.add("hidden");
  }
}

function syncInputsToDom() {
  const preset = REGION_PRESETS[state.inputs.region] || REGION_PRESETS.GLOBAL;
  document.getElementById("regionSelect").value = state.inputs.region;
  document.getElementById("currencySelect").value = state.inputs.currencyCode || "USD";

  document.getElementById("scenarioName").value = state.inputs.scenarioName || "";
  document.getElementById("desiredTakeHome").value = state.inputs.desiredTakeHome;
  document.getElementById("monthlyOverhead").value = state.inputs.monthlyOverhead;
  document.getElementById("hoursPerWeek").value = state.inputs.hoursPerWeek;
  document.getElementById("leaveWeeks").value = state.inputs.leaveWeeks;
  document.getElementById("nonBillablePct").value = state.inputs.nonBillablePct;
  document.getElementById("nonBillableRange").value = state.inputs.nonBillablePct;
  document.getElementById("taxPct").value = state.inputs.taxPct;
  document.getElementById("retirementPct").value = state.inputs.retirementPct;
  document.getElementById("projectHours").value = state.inputs.projectHours;

  document.getElementById("taxNote").textContent = preset.taxLabelNote;
  document.getElementById("retirementNote").textContent = preset.retirementNote;
}

function openProModal() {
  document.getElementById("proModal").classList.add("open");
}

function closeProModal() {
  document.getElementById("proModal").classList.remove("open");
}

function exportRateCardHtml() {
  const res = calculateFreelancerRates(state.inputs);
  if (res.status !== "ok") {
    showToast("Fix impossible inputs before exporting.");
    return;
  }
  const html = buildRateCardHtml(state.inputs, res);
  const slug = String(state.inputs.scenarioName || state.inputs.region || "rate-card")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "rate-card";
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `freelancer-rate-card-${slug}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported offline Rate Card (.html).");
}

function exportRateCardCsv() {
  if (!state.proUnlocked) {
    openProModal();
    return;
  }
  const res = calculateFreelancerRates(state.inputs);
  if (res.status !== "ok") {
    showToast("Fix impossible inputs before exporting.");
    return;
  }
  const rows = [
    ["Field", "Value"],
    ["Scenario", state.inputs.scenarioName || state.inputs.region],
    ["Region_Preset", state.inputs.region],
    ["Currency", state.inputs.currencyCode],
    ["Desired_Take_Home", state.inputs.desiredTakeHome],
    ["Annual_Overhead", res.annualOverhead.toFixed(2)],
    ["Tax_Set_Aside", res.taxSetAside.toFixed(2)],
    ["Retirement_Reserve_Set_Aside", res.retirementSetAside.toFixed(2)],
    ["Required_Annual_Gross", res.requiredAnnualGross.toFixed(2)],
    ["Billable_Hours_Per_Year", res.billableHours.toFixed(1)],
    ["True_Hourly_Rate", res.trueHourlyRate.toFixed(2)],
    ["Day_Rate_8h", res.dayRate.toFixed(2)],
    ["Project_Rate", res.projectRate.toFixed(2)],
    ["Naive_2080h_Rate", res.naiveHourlyRate.toFixed(2)],
    ["Actual_Take_Home_At_Naive_Rate", res.actualTakeHomeAtNaive.toFixed(2)],
  ];
  const escapeCsv = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `freelancer-rate-card-${state.inputs.currencyCode.toLowerCase()}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Exported rate card CSV.");
}

async function sha256Hex(text) {
  if (!window.crypto || !window.crypto.subtle) return null;
  const data = new TextEncoder().encode(text);
  const digest = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function bindEvents() {
  document.getElementById("regionSelect").addEventListener("change", (e) => {
    const preset = REGION_PRESETS[e.target.value] || REGION_PRESETS.GLOBAL;
    state.activePresetId = null;
    state.inputs = { ...preset, scenarioName: `${preset.label.split(" ")[0]} Baseline` };
    syncInputsToDom();
    renderStarterPresets();
    render();
    showToast(`Loaded ${preset.label} planning baseline.`);
  });

  document.getElementById("currencySelect").addEventListener("change", (e) => {
    const code = e.target.value;
    if (CURRENCIES[code]) {
      state.inputs.currencyCode = code;
      render();
    }
  });

  const bindNum = (id, key, min = 0, max = Infinity) => {
    document.getElementById(id).addEventListener("input", (e) => {
      let val = Number(e.target.value);
      if (Number.isNaN(val) || val < min) val = min;
      if (val > max) val = max;
      state.inputs[key] = val;
      if (key === "nonBillablePct") {
        document.getElementById("nonBillableRange").value = val;
        document.getElementById("nonBillablePct").value = val;
      }
      render();
    });
  };

  bindNum("desiredTakeHome", "desiredTakeHome", 0);
  bindNum("monthlyOverhead", "monthlyOverhead", 0);
  bindNum("hoursPerWeek", "hoursPerWeek", 0, 120);
  bindNum("leaveWeeks", "leaveWeeks", 0, 52);
  bindNum("nonBillablePct", "nonBillablePct", 0, 95);
  bindNum("nonBillableRange", "nonBillablePct", 0, 95);
  bindNum("taxPct", "taxPct", 0, 95);
  bindNum("retirementPct", "retirementPct", 0, 95);
  bindNum("projectHours", "projectHours", 1, 5000);

  document.getElementById("scenarioName").addEventListener("input", (e) => {
    state.inputs.scenarioName = e.target.value;
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    const activePreset = state.activePresetId ? getStarterPresetById(state.activePresetId) : null;
    if (activePreset) {
      applyStarterPreset(activePreset, { silent: true });
      showToast(`Reset to "${activePreset.name}" preset.`);
      return;
    }
    state.activePresetId = null;
    state.inputs = { ...REGION_PRESETS.GLOBAL, scenarioName: "Global Freelancer Target" };
    syncInputsToDom();
    renderStarterPresets();
    render();
    showToast("Reset to Global Baseline defaults.");
  });

  document.getElementById("copySummaryBtn").addEventListener("click", async () => {
    const res = calculateFreelancerRates(state.inputs);
    if (res.status !== "ok") return;
    const cur = state.inputs.currencyCode;
    const txt = `Freelancer Rate Summary (${cur}): True Hourly ${fmtCurrency(res.trueHourlyRate, cur)}/hr | Day ${fmtCurrency(res.dayRate, cur)} | Project (${state.inputs.projectHours}h) ${fmtCurrency(res.projectRate, cur)} | Required Gross ${fmtCurrency(res.requiredAnnualGross, cur)}/yr vs Naive 2,080h ${fmtCurrency(res.naiveHourlyRate, cur)}/hr`;
    try {
      await navigator.clipboard.writeText(txt);
      showToast("Copied rate summary to clipboard.");
    } catch {
      showToast(txt);
    }
  });

  document.getElementById("saveScenarioBtn").addEventListener("click", () => {
    if (!state.proUnlocked && state.savedScenarios.length >= 1) {
      openProModal();
      showToast("Free tier stores 1 scenario. Unlock Pro Bundle for unlimited scenarios.");
      return;
    }
    state.savedScenarios.push({ ...state.inputs });
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(state.savedScenarios));
    } catch {
      // ignore
    }
    renderSavedScenarios();
    showToast("Saved scenario locally.");
  });

  document.getElementById("exportHtmlBtn").addEventListener("click", exportRateCardHtml);
  document.getElementById("exportCsvBtn").addEventListener("click", exportRateCardCsv);
  document.getElementById("openProBtn").addEventListener("click", openProModal);
  document.getElementById("upsellOpenBtn").addEventListener("click", openProModal);
  document.getElementById("closeModalBtn").addEventListener("click", closeProModal);
  document.getElementById("proModal").addEventListener("click", (e) => {
    if (e.target.id === "proModal") closeProModal();
  });

  document.getElementById("checkoutProBtn").addEventListener("click", () => {
    window.open(CHECKOUT_CONFIG.proBundle.stripePaymentLink, "_blank", "noopener,noreferrer");
  });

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
        // ignore
      }
      renderSavedScenarios();
      render();
      closeProModal();
      showToast("Pro Bundle unlocked! Unlimited scenarios, CSV export & templates enabled.");
    } else if (normalized && !enteredHash) {
      showToast("Please open the live HTTPS site to verify your Pro unlock code.");
    } else {
      showToast("Invalid unlock code. Check your post-checkout confirmation message.");
    }
  });
}

// --- Zero-server shareable rate scenario links (#s=...) ---
const SHARE_COPIED_MSG = "Link copied. All numbers stay in the URL; nothing is sent to a server.";
let shareStatusTimer = null;

function setShareStatus(msg, { persist = false } = {}) {
  const el = document.getElementById("shareStatus");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(shareStatusTimer);
  if (!persist) {
    shareStatusTimer = setTimeout(() => el.classList.add("hidden"), 6000);
  }
}

function hideShareFallback() {
  const input = document.getElementById("shareFallbackInput");
  if (!input) return;
  input.value = "";
  input.classList.add("hidden");
}

function showShareFallback(url) {
  const input = document.getElementById("shareFallbackInput");
  if (!input) return;
  input.value = url;
  input.classList.remove("hidden");
  input.focus();
  input.select();
  setShareStatus("Clipboard is blocked. The link is selected below, so copy it manually. Numbers stay in the URL; nothing is sent to a server.", { persist: true });
}

async function copyShareLink() {
  const url = `${location.origin}${location.pathname}${SHARE_HASH_PREFIX}${encodeScenario(state.inputs, state.activePresetId)}`;
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no clipboard");
    await navigator.clipboard.writeText(url);
    hideShareFallback();
    setShareStatus(SHARE_COPIED_MSG);
  } catch {
    showShareFallback(url);
  }
}

function setSharedBanner(visible) {
  const banner = document.getElementById("sharedScenarioBanner");
  if (banner) banner.classList.toggle("hidden", !visible);
}

function hydrateFromHash() {
  const hash = location.hash || "";
  if (!isShareHash(hash)) {
    setSharedBanner(false);
    return false;
  }
  const sc = decodeScenario(hash);
  if (!sc) return false; // invalid or hostile: fail silently, keep current state
  const regionBase = REGION_PRESETS[sc.region] || REGION_PRESETS.GLOBAL;
  state.activePresetId = sc.preset && getStarterPresetById(sc.preset) ? sc.preset : null;
  state.inputs = {
    ...regionBase,
    region: sc.region,
    currencyCode: sc.currency,
    scenarioName: sc.label,
    desiredTakeHome: sc.desiredTakeHome,
    monthlyOverhead: sc.monthlyOverhead,
    hoursPerWeek: sc.hoursPerWeek,
    leaveWeeks: sc.leaveWeeks,
    nonBillablePct: sc.nonBillablePct,
    taxPct: sc.taxPct,
    retirementPct: sc.retirementPct,
    projectHours: sc.projectHours,
  };
  syncInputsToDom();
  renderStarterPresets();
  render();
  setSharedBanner(true);
  return true;
}

function clearShareLink() {
  try {
    history.replaceState(null, "", `${location.pathname}${location.search}`);
  } catch {
    // ignore
  }
  setSharedBanner(false);
  hideShareFallback();
  setShareStatus("Shared link cleared from the address bar. Your numbers are unchanged.");
}

function bindShareEvents() {
  document.getElementById("copyShareLinkBtn").addEventListener("click", copyShareLink);
  document.getElementById("clearShareLinkBtn").addEventListener("click", clearShareLink);
  window.addEventListener("hashchange", hydrateFromHash);
}

function renderCrossLink() {
  const cfg = CHECKOUT_CONFIG.crossLink;
  const bar = document.getElementById("crossLinkBar");
  if (!bar) return;
  if (!cfg || !cfg.enabled || !cfg.url) {
    bar.classList.add("hidden");
    return;
  }
  bar.replaceChildren();
  const text = document.createElement("div");
  const strong = document.createElement("strong");
  strong.textContent = cfg.title;
  const span = document.createElement("span");
  span.textContent = cfg.body;
  text.append(strong, span);
  const link = document.createElement("a");
  link.className = "btn btn-primary";
  link.id = "crossLinkCta";
  link.textContent = cfg.cta;
  link.href = cfg.url;
  if (cfg.newTab) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  bar.append(text, link);
  bar.classList.remove("hidden");
}

loadPersistence();
syncInputsToDom();
renderStarterPresets();
bindEvents();
bindShareEvents();
renderCrossLink();
renderSavedScenarios();
render();
hydrateFromHash();
